import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class UserController {
  async getProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          nickname: true,
          avatarUrl: true,
          createdAt: true,
        },
      });

      if (!user) {
        throw createError(404, 'NOT_FOUND', 'User not found');
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateProfile(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { nickname, avatarUrl } = req.body;

      const user = await prisma.user.update({
        where: { id: userId },
        data: {
          ...(nickname && { nickname }),
          ...(avatarUrl && { avatarUrl }),
        },
        select: {
          id: true,
          email: true,
          nickname: true,
          avatarUrl: true,
        },
      });

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  async getQuota(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;

      const quota = await prisma.quota.findUnique({
        where: { userId },
      });

      if (!quota) {
        // Create default quota
        const newQuota = await prisma.quota.create({
          data: {
            userId,
            remaining: 2,
            planType: 'free',
          },
        });

        return res.json({
          success: true,
          data: newQuota,
        });
      }

      res.json({
        success: true,
        data: quota,
      });
    } catch (error) {
      next(error);
    }
  }
}
