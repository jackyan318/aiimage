import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { createServer } from 'http';
import { config } from './config';
import { authMiddleware } from './middleware/auth.middleware';
import { rateLimitMiddleware } from './middleware/rate-limit.middleware';
import { errorHandler } from './middleware/error.middleware';
import { wsService } from './services/websocket.service';

// Routes
import authRoutes from './routes/auth.routes';
import generationRoutes from './routes/generation.routes';
import templateRoutes from './routes/template.routes';
import paymentRoutes from './routes/payment.routes';
import userRoutes from './routes/user.routes';
import styleRoutes from './routes/style.routes';

const app = express();
const server = createServer(app);

// Security middleware
app.use(helmet());
app.use(cors({
  origin: config.server.nodeEnv === 'development'
    ? 'http://localhost:3000'
    : process.env.FRONTEND_URL,
  credentials: true,
}));

// Body parsing (except for webhook route)
app.use('/api/payment/webhook/stripe', express.raw({ type: 'application/json' }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Rate limiting
app.use(rateLimitMiddleware);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Public routes
app.use('/api/auth', authRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/styles', styleRoutes);

// Protected routes
app.use('/api/generate', authMiddleware, generationRoutes);
app.use('/api/payment', authMiddleware, paymentRoutes);
app.use('/api/user', authMiddleware, userRoutes);

// Error handling
app.use(errorHandler);

// Initialize WebSocket
wsService.initialize(server);

// Start server
server.listen(config.server.port, () => {
  console.log(`🚀 Server running on port ${config.server.port}`);
  console.log(`📊 Environment: ${config.server.nodeEnv}`);
  console.log(`🔌 WebSocket ready at /ws`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});

export default app;
