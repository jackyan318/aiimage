import { Request, Response, NextFunction } from 'express';
import { PrismaClient } from '@prisma/client';
import Stripe from 'stripe';
import { AuthRequest } from '../middleware/auth.middleware';
import { createError } from '../middleware/error.middleware';
import { config } from '../config';
import { v4 as uuidv4 } from 'uuid';

const prisma = new PrismaClient();

// Initialize Stripe
const stripe = config.payment.stripeSecretKey
  ? new Stripe(config.payment.stripeSecretKey, {
      apiVersion: '2023-10-16',
    })
  : null;

// Pricing plans
const PLANS = {
  single: {
    price: 0.99,
    credits: 1,
    currency: 'usd',
    name: '单次生成',
    description: '1次AI图像生成',
  },
  pack_5: {
    price: 3.99,
    credits: 5,
    currency: 'usd',
    name: '5次套餐',
    description: '5次AI图像生成',
  },
  unlimited_monthly: {
    price: 9.99,
    credits: -1, // -1 means unlimited
    currency: 'usd',
    name: '无限订阅',
    description: '30天内无限次生成',
    expiresInDays: 30,
  },
};

export class PaymentController {
  // Get available plans
  async getPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = Object.entries(PLANS).map(([key, plan]) => ({
        id: key,
        name: plan.name,
        description: plan.description,
        price: plan.price,
        currency: plan.currency,
        credits: plan.credits,
      }));

      res.json({
        success: true,
        data: plans,
      });
    } catch (error) {
      next(error);
    }
  }

  // Create Stripe checkout session
  async createPayment(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { planType } = req.body;

      const plan = PLANS[planType as keyof typeof PLANS];
      if (!plan) {
        throw createError(400, 'INVALID_PLAN', 'Invalid plan type');
      }

      if (!stripe) {
        // Development mode - simulate payment
        return this.createMockPayment(userId, planType, plan, res);
      }

      const orderNo = `ORD${Date.now()}${uuidv4().slice(0, 8).toUpperCase()}`;

      // Create payment record
      const payment = await prisma.payment.create({
        data: {
          userId,
          orderNo,
          amount: plan.price,
          currency: plan.currency,
          status: 'pending',
          paymentMethod: 'stripe',
          planType,
        },
      });

      // Create Stripe checkout session
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: [
          {
            price_data: {
              currency: plan.currency,
              product_data: {
                name: plan.name,
                description: plan.description,
              },
              unit_amount: Math.round(plan.price * 100), // Stripe uses cents
            },
            quantity: 1,
          },
        ],
        mode: 'payment',
        success_url: `${config.server.nodeEnv === 'development' ? 'http://localhost:3000' : process.env.FRONTEND_URL}/payment/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${config.server.nodeEnv === 'development' ? 'http://localhost:3000' : process.env.FRONTEND_URL}/payment/cancel`,
        client_reference_id: orderNo,
        metadata: {
          userId,
          planType,
          paymentId: payment.id,
        },
      });

      res.json({
        success: true,
        data: {
          orderId: payment.id,
          orderNo: payment.orderNo,
          checkoutUrl: session.url,
          sessionId: session.id,
        },
      });
    } catch (error) {
      next(error);
    }
  }

  // Mock payment for development
  private async createMockPayment(
    userId: string,
    planType: string,
    plan: typeof PLANS.single,
    res: Response
  ) {
    const orderNo = `ORD${Date.now()}${uuidv4().slice(0, 8).toUpperCase()}`;

    const payment = await prisma.payment.create({
      data: {
        userId,
        orderNo,
        amount: plan.price,
        currency: plan.currency,
        status: 'pending',
        paymentMethod: 'mock',
        planType,
      },
    });

    // Auto-complete mock payment
    const expiresAt = plan.expiresInDays
      ? new Date(Date.now() + plan.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    await prisma.payment.update({
      where: { id: payment.id },
      data: {
        status: 'paid',
        paidAt: new Date(),
      },
    });

    await prisma.quota.upsert({
      where: { userId },
      create: {
        userId,
        remaining: plan.credits,
        planType,
        expiresAt,
      },
      update: {
        remaining: plan.credits === -1 ? -1 : { increment: plan.credits },
        planType,
        expiresAt,
      },
    });

    res.json({
      success: true,
      data: {
        orderId: payment.id,
        orderNo: payment.orderNo,
        message: 'Mock payment completed (development mode)',
        credits: plan.credits,
      },
    });
  }

  // Stripe webhook handler
  async stripeWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      if (!stripe) {
        return res.json({ received: true });
      }

      const sig = req.headers['stripe-signature'] as string;
      let event: Stripe.Event;

      try {
        event = stripe.webhooks.constructEvent(
          req.body,
          sig,
          config.payment.stripeWebhookSecret
        );
      } catch (err: any) {
        console.error('Webhook signature verification failed:', err.message);
        return res.status(400).send(`Webhook Error: ${err.message}`);
      }

      // Handle the event
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object as Stripe.Checkout.Session;
          await this.handleSuccessfulPayment(session);
          break;
        }
        case 'checkout.session.expired': {
          const session = event.data.object as Stripe.Checkout.Session;
          await this.handleExpiredSession(session);
          break;
        }
        default:
          console.log(`Unhandled event type: ${event.type}`);
      }

      res.json({ received: true });
    } catch (error) {
      next(error);
    }
  }

  // Handle successful payment
  private async handleSuccessfulPayment(session: Stripe.Checkout.Session) {
    const orderNo = session.client_reference_id;
    if (!orderNo) return;

    const payment = await prisma.payment.findUnique({
      where: { orderNo },
    });

    if (!payment || payment.status === 'paid') {
      return; // Already processed or not found
    }

    const plan = PLANS[payment.planType as keyof typeof PLANS];
    if (!plan) return;

    // Update payment status
    await prisma.payment.update({
      where: { orderNo },
      data: {
        status: 'paid',
        paymentId: session.payment_intent as string,
        paidAt: new Date(),
      },
    });

    // Update user quota
    const expiresAt = plan.expiresInDays
      ? new Date(Date.now() + plan.expiresInDays * 24 * 60 * 60 * 1000)
      : null;

    await prisma.quota.upsert({
      where: { userId: payment.userId },
      create: {
        userId: payment.userId,
        remaining: plan.credits,
        planType: payment.planType,
        expiresAt,
      },
      update: {
        remaining: plan.credits === -1 ? -1 : { increment: plan.credits },
        planType: payment.planType,
        expiresAt,
      },
    });

    console.log(`Payment completed: ${orderNo}`);
  }

  // Handle expired checkout session
  private async handleExpiredSession(session: Stripe.Checkout.Session) {
    const orderNo = session.client_reference_id;
    if (!orderNo) return;

    await prisma.payment.updateMany({
      where: { orderNo, status: 'pending' },
      data: { status: 'failed' },
    });

    console.log(`Payment session expired: ${orderNo}`);
  }

  // Get user's orders
  async getOrders(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const userId = req.userId!;
      const { page = 1, limit = 20 } = req.query;

      const orders = await prisma.payment.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        skip: (Number(page) - 1) * Number(limit),
        take: Number(limit),
      });

      const total = await prisma.payment.count({ where: { userId } });

      res.json({
        success: true,
        data: {
          orders,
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

  // Get order by order number
  async getOrderByNo(req: AuthRequest, res: Response, next: NextFunction) {
    try {
      const { orderNo } = req.params;
      const userId = req.userId!;

      const order = await prisma.payment.findFirst({
        where: { orderNo, userId },
      });

      if (!order) {
        throw createError(404, 'NOT_FOUND', 'Order not found');
      }

      res.json({
        success: true,
        data: order,
      });
    } catch (error) {
      next(error);
    }
  }
}
