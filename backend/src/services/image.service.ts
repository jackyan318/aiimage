import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import sharp from 'sharp';
import { config } from '../config';

export class ImageService {
  private s3Client: S3Client | null = null;
  private bucket: string = '';
  private endpoint: string = '';

  constructor() {
    if (config.storage.bucket && config.storage.accessKey && config.storage.secretKey) {
      this.s3Client = new S3Client({
        region: config.storage.region,
        endpoint: config.storage.endpoint || undefined,
        credentials: {
          accessKeyId: config.storage.accessKey,
          secretAccessKey: config.storage.secretKey,
        },
        forcePathStyle: !!config.storage.endpoint, // Required for MinIO
      });
      this.bucket = config.storage.bucket;
      this.endpoint = config.storage.endpoint || `https://${config.storage.bucket}.s3.${config.storage.region}.amazonaws.com`;
    }
  }

  async processAndUpload(
    base64Image: string,
    userId: string,
    generationId: string
  ): Promise<{ imageUrl: string; thumbnailUrl: string }> {
    // Convert base64 to buffer
    const buffer = Buffer.from(base64Image, 'base64');

    if (this.s3Client) {
      // Upload to S3
      const key = `generations/${userId}/${generationId}.png`;
      const thumbnailKey = `generations/${userId}/${generationId}_thumb.png`;

      // Upload original image
      await this.uploadToS3(buffer, key, 'image/png');

      // Create and upload thumbnail
      const thumbnailBuffer = await this.createThumbnailBuffer(buffer, 256);
      await this.uploadToS3(thumbnailBuffer, thumbnailKey, 'image/png');

      return {
        imageUrl: `${this.endpoint}/${this.bucket}/${key}`,
        thumbnailUrl: `${this.endpoint}/${this.bucket}/${thumbnailKey}`,
      };
    }

    // Fallback: Return base64 data URL
    const imageUrl = `data:image/png;base64,${base64Image}`;
    const thumbnailUrl = imageUrl;

    return { imageUrl, thumbnailUrl };
  }

  private async uploadToS3(
    buffer: Buffer,
    key: string,
    contentType: string
  ): Promise<void> {
    if (!this.s3Client) {
      throw new Error('S3 client not initialized');
    }

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: key,
      Body: buffer,
      ContentType: contentType,
      CacheControl: 'public, max-age=31536000', // 1 year cache
    });

    await this.s3Client.send(command);
  }

  private async createThumbnailBuffer(buffer: Buffer, size: number): Promise<Buffer> {
    try {
      return await sharp(buffer)
        .resize(size, size, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .png({ quality: 80 })
        .toBuffer();
    } catch (error) {
      console.error('Failed to create thumbnail:', error);
      return buffer; // Return original if thumbnail creation fails
    }
  }

  async createThumbnail(base64Image: string, size: number = 256): Promise<string> {
    const buffer = Buffer.from(base64Image, 'base64');
    const thumbnailBuffer = await this.createThumbnailBuffer(buffer, size);
    return thumbnailBuffer.toString('base64');
  }

  async addWatermark(base64Image: string, text: string): Promise<string> {
    try {
      const buffer = Buffer.from(base64Image, 'base64');
      const image = sharp(buffer);
      const metadata = await image.metadata();

      if (!metadata.width || !metadata.height) {
        return base64Image;
      }

      // Create watermark SVG
      const watermarkSvg = `
        <svg width="${metadata.width}" height="${metadata.height}">
          <style>
            .watermark { font-size: 16px; fill: rgba(255,255,255,0.5); font-family: Arial, sans-serif; }
          </style>
          <text x="${metadata.width - 10}" y="${metadata.height - 10}" text-anchor="end" class="watermark">${text}</text>
        </svg>
      `;

      const watermarkedBuffer = await image
        .composite([
          {
            input: Buffer.from(watermarkSvg),
            top: 0,
            left: 0,
          },
        ])
        .png()
        .toBuffer();

      return watermarkedBuffer.toString('base64');
    } catch (error) {
      console.error('Failed to add watermark:', error);
      return base64Image;
    }
  }

  async addMemeText(
    base64Image: string,
    text: string,
    position: 'top' | 'bottom' = 'bottom',
    options: {
      fontSize?: number;
      fontColor?: string;
      fontFamily?: string;
    } = {}
  ): Promise<string> {
    try {
      const buffer = Buffer.from(base64Image, 'base64');
      const image = sharp(buffer);
      const metadata = await image.metadata();

      if (!metadata.width || !metadata.height) {
        return base64Image;
      }

      const fontSize = options.fontSize || Math.floor(metadata.width / 10);
      const fontColor = options.fontColor || 'white';
      const fontFamily = options.fontFamily || 'Impact, Arial Black, sans-serif';

      const textY = position === 'top' ? fontSize + 20 : metadata.height - 20;

      // Create text overlay SVG with stroke for better visibility
      const textSvg = `
        <svg width="${metadata.width}" height="${metadata.height}">
          <style>
            .meme-text {
              font-size: ${fontSize}px;
              font-family: ${fontFamily};
              fill: ${fontColor};
              stroke: black;
              stroke-width: 2px;
              paint-order: stroke fill;
            }
          </style>
          <text x="50%" y="${textY}" text-anchor="middle" dominant-baseline="middle" class="meme-text">
            ${this.escapeXml(text)}
          </text>
        </svg>
      `;

      const resultBuffer = await image
        .composite([
          {
            input: Buffer.from(textSvg),
            top: 0,
            left: 0,
          },
        ])
        .png()
        .toBuffer();

      return resultBuffer.toString('base64');
    } catch (error) {
      console.error('Failed to add meme text:', error);
      return base64Image;
    }
  }

  private escapeXml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  // Check if storage is properly configured
  isStorageConfigured(): boolean {
    return !!(this.s3Client && this.bucket);
  }
}
