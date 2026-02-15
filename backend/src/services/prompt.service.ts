import { GrokService } from './grok.service';

interface StyleConfig {
  promptPrefix?: string;
  negativePrompt?: string;
}

export class PromptService {
  private grokService: GrokService;

  private defaultNegativePrompts: Record<string, string> = {
    avatar: 'ugly, blurry, low quality, distorted, deformed, disfigured, bad anatomy, watermark, signature, text, logo, nsfw',
    meme: 'blurry, low quality, distorted, nsfw',
  };

  private defaultPrefixes: Record<string, string> = {
    avatar: 'portrait, headshot, detailed face, high quality, professional photo',
    meme: 'funny, expressive, clear emotions, meme style',
  };

  constructor() {
    this.grokService = new GrokService();
  }

  async buildPrompt(
    userPrompt: string,
    type: 'avatar' | 'meme',
    styleConfig?: StyleConfig | null
  ): Promise<{ prompt: string; negativePrompt: string }> {
    // Sanitize user prompt first
    const sanitizedPrompt = this.sanitizePrompt(userPrompt);

    // Check content safety with Grok
    const safetyCheck = await this.grokService.checkContentSafety(sanitizedPrompt);
    if (!safetyCheck.safe) {
      throw new Error(`Content not allowed: ${safetyCheck.reason || 'Inappropriate content detected'}`);
    }

    // Start with style prefix or default
    let prompt = styleConfig?.promptPrefix || this.defaultPrefixes[type] || '';

    // Add user prompt
    prompt = prompt ? `${prompt}, ${sanitizedPrompt}` : sanitizedPrompt;

    // Enhance with Grok
    prompt = await this.grokService.enhancePrompt(prompt, type);

    // Build negative prompt
    const negativePrompt = styleConfig?.negativePrompt || this.defaultNegativePrompts[type] || '';

    return { prompt, negativePrompt };
  }

  buildMemePrompt(template: string, text: string): string {
    const sanitizedText = this.sanitizePrompt(text);
    return `meme template ${template}, text overlay "${sanitizedText}", expressive, funny, high contrast`;
  }

  sanitizePrompt(prompt: string): string {
    // Remove potentially harmful content
    const bannedPatterns = [
      /\bnsfw\b/i,
      /\bnude\b/i,
      /\bporn\b/i,
      /\bexplicit\b/i,
      /\bsexual\b/i,
      /\bviolence\b/i,
      /\bgore\b/i,
    ];

    for (const pattern of bannedPatterns) {
      if (pattern.test(prompt)) {
        throw new Error('Prompt contains inappropriate content');
      }
    }

    // Remove extra whitespace
    return prompt.trim().replace(/\s+/g, ' ');
  }

  /**
   * Get meme text suggestions for an image description
   */
  async getMemeSuggestions(imageDescription: string): Promise<string[]> {
    return this.grokService.suggestMemeText(imageDescription);
  }
}
