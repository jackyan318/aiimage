'use client';

import { useEffect, useRef, useCallback } from 'react';
import { useUserStore } from '@/store/userStore';

interface WebSocketMessage {
  type: string;
  data: any;
}

interface UseWebSocketOptions {
  onProgress?: (generationId: string, progress: number, status: string) => void;
  onComplete?: (generationId: string, resultUrl: string) => void;
  onError?: (generationId: string, error: string) => void;
}

export function useWebSocket(options: UseWebSocketOptions = {}) {
  const wsRef = useRef<WebSocket | null>(null);
  const { token } = useUserStore();
  const reconnectTimeoutRef = useRef<NodeJS.Timeout>();

  const connect = useCallback(() => {
    if (!token) return;

    const wsUrl = `${process.env.NEXT_PUBLIC_WS_URL || 'ws://localhost:3001'}/ws?token=${token}`;

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected');
      };

      ws.onmessage = (event) => {
        try {
          const message: WebSocketMessage = JSON.parse(event.data);
          handleMessage(message);
        } catch (err) {
          console.error('Failed to parse WebSocket message:', err);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        // Attempt to reconnect after 3 seconds
        reconnectTimeoutRef.current = setTimeout(() => {
          connect();
        }, 3000);
      };

      ws.onerror = (error) => {
        console.error('WebSocket error:', error);
      };
    } catch (error) {
      console.error('Failed to connect WebSocket:', error);
    }
  }, [token]);

  const handleMessage = useCallback((message: WebSocketMessage) => {
    switch (message.type) {
      case 'generate:progress':
        options.onProgress?.(
          message.data.generationId,
          message.data.progress,
          message.data.status
        );
        break;
      case 'generate:complete':
        options.onComplete?.(
          message.data.generationId,
          message.data.resultUrl
        );
        break;
      case 'generate:error':
        options.onError?.(
          message.data.generationId,
          message.data.error
        );
        break;
      default:
        console.log('Unknown message type:', message.type);
    }
  }, [options]);

  const subscribe = useCallback((generationId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'subscribe',
        generationId,
      }));
    }
  }, []);

  const unsubscribe = useCallback((generationId: string) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({
        type: 'unsubscribe',
        generationId,
      }));
    }
  }, []);

  useEffect(() => {
    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [connect]);

  return {
    subscribe,
    unsubscribe,
    isConnected: wsRef.current?.readyState === WebSocket.OPEN,
  };
}
