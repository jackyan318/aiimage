import { Router } from 'express';
import { PaymentController } from '../controllers/payment.controller';

const router = Router();
const paymentController = new PaymentController();

// Public routes
router.get('/plans', paymentController.getPlans);

// Protected routes (require auth)
router.post('/create', paymentController.createPayment);
router.get('/orders', paymentController.getOrders);
router.get('/order/:orderNo', paymentController.getOrderByNo);

// Webhook (public, Stripe will call this)
router.post('/webhook/stripe', paymentController.stripeWebhook);

export default router;
