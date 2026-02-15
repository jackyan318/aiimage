import axios from 'axios';
import { config } from '../config';

interface GrokResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
}

export class GrokService {
  private apiKey: string;
  private apiUrl: string;

  constructor() {
    this.apiKey = config.grok.apiKey;
    this.apiUrl = config.grok.apiUrl || 'https://api.x.ai/v1';
  }

  private isConfigured(): boolean {
    return !!(this.apiKey && this.apiUrl);
  }

  /**
   * Enhance user prompt for better image generation
   */
  async enhancePrompt(userPrompt: string, type: 'avatar' | 'meme'): Promise<string> {
    if (!this.isConfigured()) {
      return this.fallbackEnhance(userPrompt, type);
    }

    try {
      const systemPrompt = `You are an expert prompt engineer for Stable Diffusion image generation.
Your task is to enhance user prompts to create better, more detailed images.

Rules:
1. Keep the original intent and subject
2. Add relevant details about style, lighting, composition
3. Keep the enhanced prompt concise (max 150 words)
4. For avatars: focus on portrait quality, facial details
5. For memes: focus on expression clarity, meme-friendly composition
6. Output ONLY the enhanced prompt, no explanations`;

      const response = await axios.post<GrokResponse>(
        `${this.apiUrl}/chat/completions`,
        {
          model: 'grok-beta',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: `Enhance this ${type} prompt: ${userPrompt}` },
          ],
          max_tokens: 200,
          temperature: 0.7,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 10000,
        }
      );

      const enhancedPrompt = response.data.choices[0]?.message?.content?.trim();
      return enhancedPrompt || this.fallbackEnhance(userPrompt, type);
    } catch (error: any) {
      console.error('Grok API error:', error.message);
      return this.fallbackEnhance(userPrompt, type);
    }
  }

  /**
   * Check content safety
   */
  async checkContentSafety(prompt: string): Promise<{ safe: boolean; reason?: string }> {
    if (!this.isConfigured()) {
      return { safe: true }; // Allow if Grok not configured
    }

    try {
      const systemPrompt = `You are a content safety moderator.
Analyze the given prompt for potential issues with:
- Violence or gore
- Sexual or explicit content
- Hate speech or discrimination
- Illegal activities
- Harmful content

Respond with ONLY a JSON object:
{ "safe": true/false, "reason": "explanation if unsafe" }`;

      const response = await axios.post<GrokResponse>(
        `${this.apiUrl}/chat/completions`,
        {
          model: 'grok-beta',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: prompt },
          ],
          max_tokens: 100,
          temperature: 0.3,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 5000,
        }
      );

      const content = response.data.choices[0]?.message?.content?.trim();
      const result = JSON.parse(content || '{"safe": true}');
      return result;
    } catch (error: any) {
      console.error('Grok safety check error:', error.message);
      return { safe: true }; // Allow on error
    }
  }

  /**
   * Generate meme text suggestions
   */
  async suggestMemeText(imageDescription: string): Promise<string[]> {
    if (!this.isConfigured()) {
      return [];
    }

    try {
      const systemPrompt = `You are a meme text expert.
Given an image description, suggest 3 funny, relatable Chinese meme texts.
Each text should be short (under 10 characters) and fit common meme formats.
Respond with ONLY a JSON array of strings.`;

      const response = await axios.post<GrokResponse>(
        `${this.apiUrl}/chat/completions`,
        {
          model: 'grok-beta',
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: imageDescription },
          ],
          max_tokens: 150,
          temperature: 0.9,
        },
        {
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
          },
          timeout: 10000,
        }
      );

      const content = response.data.choices[0]?.message?.content?.trim();
      const suggestions = JSON.parse(content || '[]');
      return Array.isArray(suggestions) ? suggestions : [];
    } catch (error: any) {
      console.error('Grok meme suggestion error:', error.message);
      return [];
    }
  }

  /**
   * Fallback prompt enhancement when Grok is not available
   */
  private fallbackEnhance(prompt: string, type: 'avatar' | 'meme'): string {
    const baseEnhancements = [
      'high quality',
      'detailed',
      'sharp focus',
      'professional',
    ];

    const avatarEnhancements = [
      'portrait',
      'face close-up',
      'detailed facial features',
      'studio lighting',
    ];

    const memeEnhancements = [
      'expressive',
      'clear emotions',
      'meme style',
      'funny',
    ];

    const typeEnhancements = type === 'avatar' ? avatarEnhancements : memeEnhancements;
    const selectedEnhancements = [...baseEnhancements, ...typeEnhancements.slice(0, 2)];

    return `${prompt}, ${selectedEnhancements.join(', ')}`;
  }
}
