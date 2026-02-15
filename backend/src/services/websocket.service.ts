import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'http';
import jwt from 'jsonwebtoken';
import { config } from '../config';

interface Client {
  ws: WebSocket;
  userId: string;
  generationId?: string;
}

class WebSocketService {
  private wss: WebSocketServer | null = null;
  private clients: Map<string, Client> = new Map();

  initialize(server: Server) {
    this.wss = new WebSocketServer({ server, path: '/ws' });

    this.wss.on('connection', (ws, req) => {
      const url = new URL(req.url || '', `http://${req.headers.host}`);
      const token = url.searchParams.get('token');

      if (!token) {
        ws.close(4001, 'Token required');
        return;
      }

      try {
        const decoded = jwt.verify(token, config.jwt.secret) as { userId: string };
        const clientId = `${decoded.userId}-${Date.now()}`;

        this.clients.set(clientId, {
          ws,
          userId: decoded.userId,
        });

        console.log(`WebSocket client connected: ${decoded.userId}`);

        ws.on('message', (data) => {
          try {
            const message = JSON.parse(data.toString());
            this.handleMessage(clientId, message);
          } catch (err) {
            console.error('Failed to parse WebSocket message:', err);
          }
        });

        ws.on('close', () => {
          this.clients.delete(clientId);
          console.log(`WebSocket client disconnected: ${decoded.userId}`);
        });

        ws.on('error', (error) => {
          console.error('WebSocket error:', error);
          this.clients.delete(clientId);
        });

        // Send connection confirmation
        this.sendToClient(ws, {
          type: 'connected',
          data: { message: 'WebSocket connected successfully' },
        });
      } catch (error) {
        ws.close(4002, 'Invalid token');
      }
    });

    console.log('WebSocket server initialized on /ws');
  }

  private handleMessage(clientId: string, message: any) {
    const client = this.clients.get(clientId);
    if (!client) return;

    switch (message.type) {
      case 'subscribe':
        // Subscribe to generation updates
        if (message.generationId) {
          client.generationId = message.generationId;
          this.sendToClient(client.ws, {
            type: 'subscribed',
            data: { generationId: message.generationId },
          });
        }
        break;

      case 'unsubscribe':
        client.generationId = undefined;
        break;

      default:
        console.log('Unknown WebSocket message type:', message.type);
    }
  }

  private sendToClient(ws: WebSocket, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(data));
    }
  }

  // Send generation progress to specific user
  sendGenerationProgress(userId: string, generationId: string, progress: number, status: string) {
    for (const [, client] of this.clients) {
      if (client.userId === userId) {
        this.sendToClient(client.ws, {
          type: 'generate:progress',
          data: {
            generationId,
            progress,
            status,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  }

  // Send generation completion
  sendGenerationComplete(userId: string, generationId: string, resultUrl: string) {
    for (const [, client] of this.clients) {
      if (client.userId === userId) {
        this.sendToClient(client.ws, {
          type: 'generate:complete',
          data: {
            generationId,
            resultUrl,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  }

  // Send generation error
  sendGenerationError(userId: string, generationId: string, error: string) {
    for (const [, client] of this.clients) {
      if (client.userId === userId) {
        this.sendToClient(client.ws, {
          type: 'generate:error',
          data: {
            generationId,
            error,
            timestamp: new Date().toISOString(),
          },
        });
      }
    }
  }

  // Broadcast to all connected clients
  broadcast(data: any) {
    const message = JSON.stringify(data);
    for (const [, client] of this.clients) {
      if (client.ws.readyState === WebSocket.OPEN) {
        client.ws.send(message);
      }
    }
  }

  getConnectedClientsCount(): number {
    return this.clients.size;
  }
}

export const wsService = new WebSocketService();
