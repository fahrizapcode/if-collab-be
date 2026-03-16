import { Request, Response, NextFunction } from 'express';
import { logger } from '../config/logger';

export class AppError extends Error {
    public statusCode: number;
    public isOperational: boolean;

    constructor(message: string, statusCode = 500) {
        super(message);
        this.statusCode = statusCode;
        this.isOperational = true;
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

export const errorHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction,
): void => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
        });
        return;
    }

    // Prisma unique constraint violation
    if ((err as { code?: string }).code === 'P2002') {
        res.status(409).json({ success: false, message: 'Data sudah ada (duplikat)' });
        return;
    }

    // Prisma not found
    if ((err as { code?: string }).code === 'P2025') {
        res.status(404).json({ success: false, message: 'Data tidak ditemukan' });
        return;
    }

    logger.error('Unhandled error:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
};
