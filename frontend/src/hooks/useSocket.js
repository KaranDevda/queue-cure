import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';

const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:5001';

export function useSocket(onQueueUpdate) {
  const [connected, setConnected] = useState(false);
  const [reconnecting, setReconnecting] = useState(false);
  const callbackRef = useRef(onQueueUpdate);

  useEffect(() => {
    callbackRef.current = onQueueUpdate;
  }, [onQueueUpdate]);

  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
    });

    socket.on('connect', () => {
      setConnected(true);
      setReconnecting(false);
      socket.emit('request_queue_state');
    });

    socket.on('disconnect', () => {
      setConnected(false);
    });

    socket.io.on('reconnect_attempt', () => {
      setReconnecting(true);
    });

    socket.io.on('reconnect', () => {
      setReconnecting(false);
      setConnected(true);
    });

    socket.on('queue_update', (data) => {
      callbackRef.current?.(data);
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  return { connected, reconnecting };
}
