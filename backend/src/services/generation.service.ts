import { PrismaClient } from '@prisma/client';
import { SDWrapperService } from './sd-wrapper.service';
import { PromptService } from './prompt.service';
import { ImageService } from './image.service';
import { wsService } from './websocket.service';

const prisma = new PrismaClient();

export class GenerationService {
  private sdWrapper: SDWrapperService;
  private promptService: PromptService;
  private imageService: ImageService;

  constructor() {
    this.sdWrapper = new SDWrapperService();
    this.promptService = new PromptService();
    this.imageService = new ImageService();
  }

  async processGeneration(generationId: string): Promise<void> {
    const startTime = Date.now();

    try {
      // Update status to processing
      await prisma.generation.update({
        where: { id: generationId },
        data: { status: 'processing' },
      });

      // Get generation details
      const generation = await prisma.generation.findUnique({
        where: { id: generationId },
        include: { user: true },
      });

      if (!generation) {
        throw new Error('Generation not found');
      }

      // Notify: Generation started
      wsService.sendGenerationProgress(
        generation.userId,
        generationId,
        0,
        'processing'
      );

      // Get style config if specified
      let styleConfig: any = null;
      if (generation.style) {
        styleConfig = await prisma.style.findFirst({
          where: { name: generation.style, isActive: true },
        });
      }

      // Notify: Building prompt
      wsService.sendGenerationProgress(
        generation.userId,
        generationId,
        10,
        'building_prompt'
      );

      // Build optimized prompt
      const { prompt, negativePrompt } = await this.promptService.buildPrompt(
        generation.prompt,
        generation.type,
        styleConfig
      );

      // Notify: Starting image generation
      wsService.sendGenerationProgress(
        generation.userId,
        generationId,
        20,
        'generating'
      );

      // Generate image
      const imageResult = await this.sdWrapper.generateImage({
        prompt,
        negativePrompt: negativePrompt || generation.negativePrompt,
        width: generation.type === 'meme' ? 512 : 512,
        height: generation.type === 'meme' ? 512 : 512,
        steps: 20,
        cfgScale: 7,
      });

      // Notify: Processing image
      wsService.sendGenerationProgress(
        generation.userId,
        generationId,
        80,
        'processing'
      );

      // Process and upload image
      const { imageUrl, thumbnailUrl } = await this.imageService.processAndUpload(
        imageResult.image,
        generation.userId,
        generationId
      );

      // Update generation record
      const processingTime = Date.now() - startTime;
      await prisma.generation.update({
        where: { id: generationId },
        data: {
          status: 'completed',
          resultUrl: imageUrl,
          thumbnailUrl,
          processingTime,
          completedAt: new Date(),
          prompt, // Save optimized prompt
          negativePrompt,
        },
      });

      // Notify: Generation complete
      wsService.sendGenerationComplete(
        generation.userId,
        generationId,
        imageUrl
      );

      console.log(`Generation ${generationId} completed in ${processingTime}ms`);
    } catch (error: any) {
      console.error(`Generation ${generationId} failed:`, error);

      // Get user ID for notification
      const generation = await prisma.generation.findUnique({
        where: { id: generationId },
      });

      await prisma.generation.update({
        where: { id: generationId },
        data: {
          status: 'failed',
          errorMessage: error.message || 'Unknown error',
          completedAt: new Date(),
        },
      });

      // Notify: Generation failed
      if (generation) {
        wsService.sendGenerationError(
          generation.userId,
          generationId,
          error.message || 'Unknown error'
        );
      }

      throw error;
    }
  }
}
