import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
import { GenerationService } from '../services/generation.service';

const prisma = new PrismaClient();

export class GenerationController {
  private generationService: GenerationService;

  constructor() {
    this.generationService = new GenerationService();
  }

  async generateAvatar(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { prompt, style, negativePrompt, params } = req.body;

      if (!prompt) {
        throw createError(400, 'MISSING_PROMPT', 'Prompt is required');
      }

      // Check quota
      const quota = await prisma.quota.findUnique({
        where: { userId },
      });

      if (!quota || (quota.remaining !== -1 && quota.remaining <= 0)) {
        throw createError(403, 'QUOTA_EXCEEDED', 'No generation quota remaining');
      }

      // Create generation record
      const generation = await prisma.generation.create({
        data: {
          userId,
          type: 'avatar',
          style,
          prompt,
          negativePrompt,
          params,
          status: 'pending',
        },
      });

      // Start async generation
      this.generationService.processGeneration(generation.id).catch(console.error);

      // Decrement quota if not unlimited
      if (quota.remaining !== -1) {
        await prisma.quota.update({
          where: { userId },
          data: { remaining: { decrement: 1 } },
        });
      }

      res.status(202).json({
        success: true,
        data: {
          generationId: generation.id,
          status: 'pending',
          message: 'Generation started',
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async generateMeme(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { prompt, templateId, text, style } = req.body;

      if (!prompt && !templateId) {
        throw createError(400, 'MISSING_PARAMS', 'Prompt or templateId is required');
      }

      // Check quota
      const quota = await prisma.quota.findUnique({
        where: { userId },
      });

      if (!quota || (quota.remaining !== -1 && quota.remaining <= 0)) {
        throw createError(403, 'QUOTA_EXCEEDED', 'No generation quota remaining');
      }

      // Create generation record
      const generation = await prisma.generation.create({
        data: {
          userId,
          type: 'meme',
          style,
          prompt: prompt || `Meme template ${templateId}: ${text}`,
          params: { templateId, text },
          status: 'pending',
        },
      });

      // Start async generation
      this.generationService.processGeneration(generation.id).catch(console.error);

      // Decrement quota
      if (quota.remaining !== -1) {
        await prisma.quota.update({
          where: { userId },
          data: { remaining: { decrement: 1 } },
        });
      }

      res.status(202).json({
        success: true,
        data: {
          generationId: generation.id,
          status: 'pending',
          message: 'Meme generation started',
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getHistory(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { page = 1, limit = 20, type } = req.query;

      const where: any = { userId };
      if (type) where.type = type;

      const generations = await prisma.generation.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      });

      const total = await prisma.generation.count({ where });

      res.json({
        success: true,
        data: {
          generations,
          pagination: {
            page: Number(page),
            limit: Number(limit),
            total,
            totalPages: Math.ceil(total / Number(limit)),
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const generation = await prisma.generation.findFirst({
        where: { id, userId },
      });

      if (!generation) {
        throw createError(404, 'NOT_FOUND', 'Generation not found');
      }

      res.json({
        success: true,
        data: generation,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteGeneration(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const userId = req.userId!;

      const generation = await prisma.generation.findFirst({
        where: { id, userId },
      });

      if (!generation) {
        throw createError(404, 'NOT_FOUND', 'Generation not found');
      }

      await prisma.generation.delete({
        where: { id },
      });

      res.json({
        success: true,
        message: 'Generation deleted',
      });
    } catch (error) {
      next(error);
    }
  }
}
