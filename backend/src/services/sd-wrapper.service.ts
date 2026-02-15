import axios from 'axios';
import { config } from '../config';

interface GenerationParams {
  prompt: string;
  negativePrompt?: string;
  width?: number;
  height?: number;
  steps?: number;
  cfgScale?: number;
  seed?: number;
  samplerName?: string;
}

interface GenerationResult {
  image: string; // Base64
  seed: number;
  info: any;
}

export class SDWrapperService {
  private apiUrl: string;
  private timeout: number;

  constructor() {
    this.apiUrl = config.stableDiffusion.apiUrl;
    this.timeout = config.stableDiffusion.timeout;
  }

  async generateImage(params: GenerationParams): Promise<GenerationResult> {
    try {
      const payload = {
        prompt: params.prompt,
        negative_prompt: params.negativePrompt || 'ugly, blurry, low quality, distorted',
        width: params.width || 512,
        height: params.height || 512,
        steps: params.steps || 20,
        cfg_scale: params.cfgScale || 7,
        seed: params.seed || -1,
        sampler_name: params.samplerName || 'Euler a',
        save_images: false,
        send_images: true,
      };

      const response = await axios.post(
        `${this.apiUrl}/sdapi/v1/txt2img`,
        payload,
        { timeout: this.timeout }
      );

      const data = response.data;

      return {
        image: data.images[0], // Base64 encoded
        seed: data.info.seed || 0,
        info: data.info,
      };
    } catch (error: any) {
      console.error('SD Generation error:', error.message);
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }

  async generateImageWithControlNet(
    params: GenerationParams,
    controlNetParams: {
      image: string; // Base64 input image
      module: string;
      model: string;
      weight: number;
    }
  ): Promise<GenerationResult> {
    try {
      const payload = {
        prompt: params.prompt,
        negative_prompt: params.negativePrompt || 'ugly, blurry, low quality, distorted',
        width: params.width || 512,
        height: params.height || 512,
        steps: params.steps || 20,
        cfg_scale: params.cfgScale || 7,
        seed: params.seed || -1,
        sampler_name: params.samplerName || 'Euler a',
        alwayson_scripts: {
          controlnet: {
            args: [
              {
                input_image: controlNetParams.image,
                module: controlNetParams.module,
                model: controlNetParams.model,
                weight: controlNetParams.weight,
              },
            ],
          },
        },
      };

      const response = await axios.post(
        `${this.apiUrl}/sdapi/v1/txt2img`,
        payload,
        { timeout: this.timeout }
      );

      const data = response.data;

      return {
        image: data.images[0],
        seed: data.info.seed || 0,
        info: data.info,
      };
    } catch (error: any) {
      console.error('SD ControlNet Generation error:', error.message);
      throw new Error(`ControlNet generation failed: ${error.message}`);
    }
  }

  async img2Img(params: {
    initImages: string[];
    prompt: string;
    negativePrompt?: string;
    denoisingStrength?: number;
    steps?: number;
    cfgScale?: number;
  }): Promise<GenerationResult> {
    try {
      const payload = {
        init_images: params.initImages,
        prompt: params.prompt,
        negative_prompt: params.negativePrompt || 'ugly, blurry, low quality',
        denoising_strength: params.denoisingStrength || 0.75,
        steps: params.steps || 20,
        cfg_scale: params.cfgScale || 7,
        save_images: false,
        send_images: true,
      };

      const response = await axios.post(
        `${this.apiUrl}/sdapi/v1/img2img`,
        payload,
        { timeout: this.timeout }
      );

      const data = response.data;

      return {
        image: data.images[0],
        seed: data.info.seed || 0,
        info: data.info,
      };
    } catch (error: any) {
      console.error('SD img2img error:', error.message);
      throw new Error(`Image-to-image generation failed: ${error.message}`);
    }
  }

  async checkHealth(): Promise<boolean> {
    try {
      const response = await axios.get(`${this.apiUrl}/sdapi/v1/sd-models`, {
        timeout: 5000,
      });
      return response.status === 200;
    } catch {
      return false;
    }
  }

  async getModels(): Promise<string[]> {
    try {
      const response = await axios.get(`${this.apiUrl}/sdapi/v1/sd-models`);
      return response.data.map((model: any) => model.title);
    } catch (error: any) {
      throw new Error(`Failed to get models: ${error.message}`);
    }
  }

  async loadModel(modelName: string): Promise<void> {
    try {
      await axios.post(
        `${this.apiUrl}/sdapi/v1/options`,
        { sd_model_checkpoint: modelName },
        { timeout: 30000 }
      );
    } catch (error: any) {
      throw new Error(`Failed to load model: ${error.message}`);
    }
  }
}
