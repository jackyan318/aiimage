import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import { createError } from '../middleware/error.middleware';

const prisma = new PrismaClient();

export class StyleController {
  async getAll(req: Request, res: Response, next: NextFunction) {
    try {
      const styles = await prisma.style.findMany({
        where: { isActive: true },
        orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
      });

      res.json({
        success: true,
        data: styles,
      });
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;

      const style = await prisma.style.findUnique({
        where: { id },
      });

      if (!style || !style.isActive) {
        throw createError(404, 'NOT_FOUND', 'Style not found');
      }

      res.json({
        success: true,
        data: style,
      });
    } catch (error) {
      next(error);
    }
  }
}
