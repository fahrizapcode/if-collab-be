import { Server as HttpServer } from 'http';
import { Server as SocketIOServer, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';
import { logger } from '../config/logger';

let io: SocketIOServer;

export function setupSocket(httpServer: HttpServer): SocketIOServer {
    io = new SocketIOServer(httpServer, {
        cors: {
            origin: process.env.FRONTEND_URL || 'http://localhost:3000',
            credentials: true,
        },
        transports: ['websocket', 'polling'],
    });

    // ==============================
    // JWT AUTH MIDDLEWARE
    // ==============================
    io.use((socket, next) => {
        const token = socket.handshake.auth['token'] as string | undefined;
        if (!token) {
            return next(new Error('Authentication token missing'));
        }

        try {
            const payload = jwt.verify(token, process.env.JWT_SECRET as string) as {
                userId: string;
                role: string;
            };
            (socket as Socket & { userId?: string }).userId = payload.userId;
            next();
        } catch {
            next(new Error('Invalid token'));
        }
    });

    // ==============================
    // CONNECTION HANDLER
    // ==============================
    io.on('connection', (socket) => {
        const userId = (socket as Socket & { userId?: string }).userId || 'unknown';
        logger.info(`🔌 Socket connected: ${socket.id} (user: ${userId})`);

        // Join personal user room for notifications
        socket.join(`user:${userId}`);

        // Join board room
        socket.on('board:join', (boardId: string) => {
            socket.join(`board:${boardId}`);
            logger.debug(`User ${userId} joined board room: ${boardId}`);
        });

        // Leave board room
        socket.on('board:leave', (boardId: string) => {
            socket.leave(`board:${boardId}`);
            logger.debug(`User ${userId} left board room: ${boardId}`);
        });

        socket.on('disconnect', (reason) => {
            logger.info(`🔌 Socket disconnected: ${socket.id} — ${reason}`);
        });
    });

    logger.info('🔗 Socket.IO initialized');
    return io;
}

export function getIO(): SocketIOServer {
    if (!io) throw new Error('Socket.IO not initialized');
    return io;
}
