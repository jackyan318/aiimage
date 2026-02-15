import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { PrismaClient } from '@prisma/client';
import { config } from '../config';
import { createError } from '../middleware/error.middleware';
import { AuthRequest } from '../middleware/auth.middleware';

const prisma = new PrismaClient();

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password, nickname } = req.body;

      if (!email || !password) {
        throw createError(400, 'MISSING_FIELDS', 'Email and password are required');
      }

      const existingUser = await prisma.user.findUnique({
        where: { email },
      });

      if (existingUser) {
        throw createError(409, 'EMAIL_EXISTS', 'Email already registered');
      }

      const passwordHash = await bcrypt.hash(password, 10);

      const user = await prisma.user.create({
        data: {
          email,
          passwordHash,
          nickname: nickname || email.split('@')[0],
        },
      });

      // Create default quota
      await prisma.quota.create({
        data: {
          userId: user.id,
          remaining: 2, // 2 free generations
          planType: 'free',
        },
      });

      const token = this.generateToken(user.id);

      res.status(201).json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
          },
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        throw createError(400, 'MISSING_FIELDS', 'Email and password are required');
      }

      const user = await prisma.user.findUnique({
        where: { email },
        include: { quota: true },
      });

      if (!user) {
        throw createError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      }

      const isValidPassword = await bcrypt.compare(password, user.passwordHash);

      if (!isValidPassword) {
        throw createError(401, 'INVALID_CREDENTIALS', 'Invalid email or password');
      }

      const token = this.generateToken(user.id);

      res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            email: user.email,
            nickname: user.nickname,
            avatarUrl: user.avatarUrl,
            quota: user.quota,
          },
          token,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  async logout(_req: Request, res: Response) {
    res.json({
      success: true,
      message: 'Logged out successfully',
    });
  }

  async refreshToken(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.userId) {
        throw createError(401, 'UNAUTHORIZED', 'User not authenticated');
      }

      const user = await prisma.user.findUnique({
        where: { id: req.userId },
      });

      if (!user) {
        throw createError(404, 'USER_NOT_FOUND', 'User not found');
      }

      const token = this.generateToken(user.id);

      res.json({
        success: true,
        data: { token },
      });
    } catch (error) {
      next(error);
    }
  }

  async getCurrentUser(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      if (!req.userId) {
        throw createError(401, 'UNAUTHORIZED', 'User not authenticated');
      }

      const user = await prisma.user.findUnique({
        where: { id: req.userId },
        include: { quota: true },
        select: {
          id: true,
          email: true,
          nickname: true,
          avatarUrl: true,
          createdAt: true,
          quota: true,
        },
      });

      if (!user) {
        throw createError(404, 'USER_NOT_FOUND', 'User not found');
      }

      res.json({
        success: true,
        data: user,
      });
    } catch (error) {
      next(error);
    }
  }

  private generateToken(userId: string): string {
    return jwt.sign({ userId }, config.jwt.secret, {
      expiresIn: config.jwt.expiresIn,
    });
  }
}
