import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';

import { authRouter } from './modules/auth/auth.routes';
import { usersRouter } from './modules/users/users.routes';
import { boardsRouter } from './modules/boards/boards.routes';
import { notificationsRouter } from './modules/notifications/notifications.routes';
import { invitationsRouter } from './modules/invitations/invitations.routes';
import { adminRouter } from './modules/admin/admin.routes';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './config/logger';

const app = express();
console.log('Backend routes initializing...');

// ==============================
// SECURITY MIDDLEWARE
// ==============================
app.use(helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" }
}));
app.use(
    cors({
        origin: process.env.FRONTEND_URL || 'http://localhost:3000',
        credentials: true,
        methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    }),
);

// ==============================
// BASE MIDDLEWARE
// ==============================
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(
    morgan('combined', {
        stream: { write: (msg) => logger.http(msg.trim()) },
    }),
);

// ==============================
// HEALTH CHECK
// ==============================
app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
});


app.get('/api/admin-test', (_req, res) => {
    res.json({ success: true, message: 'Admin route is working' });
});

// ==============================
// ROUTES
// ==============================
app.use('/api/admin', adminRouter);
app.use('/api/auth', authRouter);
app.use('/api/users', usersRouter);
app.use('/api/boards', boardsRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/invitations', invitationsRouter);

// ==============================
// 404
// ==============================
app.use((_req, res) => {
    res.status(404).json({ success: false, message: 'Route not found' });
});

// ==============================
// CENTRAL ERROR HANDLER
// ==============================
app.use(errorHandler);

export default app;
