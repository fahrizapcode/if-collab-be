import { Router } from 'express';
import { authenticate } from '../../middleware/auth';
import { AuthRequest } from '../../middleware/auth';
import { prisma } from '../../config/database';
import { Response, NextFunction } from 'express';

export const notificationsRouter = Router();
notificationsRouter.use(authenticate);

notificationsRouter.get('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        const notifications = await prisma.notification.findMany({
            where: { userId: req.userId },
            orderBy: { createdAt: 'desc' },
            take: 50,
        });
        res.json({
            success: true,
            data: notifications.map((n) => ({
                id: n.id,
                content: n.content,
                board_title: n.boardTitle,
                read: n.read,
                created_at: n.createdAt,
            })),
        });
    } catch (err) { next(err); }
});

notificationsRouter.patch('/:id/read', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        await prisma.notification.updateMany({
            where: { id: req.params['id'] as string, userId: req.userId },
            data: { read: true },
        });
        res.json({ success: true, message: 'Notifikasi ditandai sudah dibaca' });
    } catch (err) { next(err); }
});

notificationsRouter.patch('/read-all', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        await prisma.notification.updateMany({
            where: { userId: req.userId },
            data: { read: true },
        });
        res.json({ success: true, message: 'Semua notifikasi ditandai sudah dibaca' });
    } catch (err) { next(err); }
});

notificationsRouter.delete('/:id', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        await prisma.notification.deleteMany({
            where: { id: req.params['id'] as string, userId: req.userId },
        });
        res.json({ success: true, message: 'Notifikasi berhasil dihapus' });
    } catch (err) { next(err); }
});

notificationsRouter.delete('/', async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
        await prisma.notification.deleteMany({ where: { userId: req.userId } });
        res.json({ success: true, message: 'Semua notifikasi berhasil dihapus' });
    } catch (err) { next(err); }
});
