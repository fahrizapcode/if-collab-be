import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';

export interface AuthRequest extends Request {
    userId?: string;
    userRole?: string;
}

export const authenticate = async (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({ success: false, message: 'Token tidak ditemukan' });
        return;
    }

    const token = authHeader.split(' ')[1];

    try {
        const secret = process.env.JWT_SECRET as string;
        const payload = jwt.verify(token, secret) as { userId: string; role: string };

        // Verify user still exists
        const user = await prisma.user.findUnique({ where: { id: payload.userId } });
        if (!user) {
            res.status(401).json({ success: false, message: 'User tidak ditemukan' });
            return;
        }

        req.userId = payload.userId;
        req.userRole = payload.role;
        next();
    } catch {
        res.status(401).json({ success: false, message: 'Token tidak valid atau sudah expired' });
    }
};

export const requireAdmin = (
    req: AuthRequest,
    res: Response,
    next: NextFunction,
): void => {
    if (req.userRole !== 'admin') {
        res.status(403).json({ success: false, message: 'Akses ditolak: hanya admin' });
        return;
    }
    next();
};
