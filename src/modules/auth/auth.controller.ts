import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { AuthRequest } from '../../middleware/auth';
import { prisma } from '../../config/database';

export const authController = {
    async register(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.register(req.body);
            res.status(201).json({ success: true, data: result });
        } catch (err) {
            next(err);
        }
    },

    async login(req: Request, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await authService.login(req.body);
            res.json({ success: true, data: result });
        } catch (err) {
            next(err);
        }
    },

    async me(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const user = (await prisma.user.findUnique({
                where: { id: req.userId },
                select: {
                    id: true,
                    name: true,
                    nimNip: true,
                    generalRole: true,
                    avatarData: true,
                    lastActive: true,
                    notifications: {
                        orderBy: { createdAt: 'desc' },
                        take: 20,
                        select: {
                            id: true,
                            content: true,
                            boardTitle: true,
                            read: true,
                            createdAt: true,
                            actorId: true,
                            invitationId: true,
                            actor: {
                                select: {
                                    id: true,
                                    name: true,
                                    avatarData: true,
                                },
                            },
                        } as any,
                    },
                },
            })) as any;

            if (!user) {
                res.status(404).json({ success: false, message: 'User tidak ditemukan' });
                return;
            }

            res.json({
                success: true,
                data: {
                    id: user.id,
                    name: user.name,
                    nim_nip: user.nimNip,
                    general_role: user.generalRole,
                    has_avatar: !!user.avatarData,
                    last_active: user.lastActive,
                    notifications: user.notifications.map((n: any) => ({
                        id: n.id,
                        content: n.content,
                        board_title: n.boardTitle,
                        read: n.read,
                        created_at: n.createdAt,
                        actor_id: n.actorId,
                        actor_has_avatar: !!n.actor?.avatarData,
                        invitation_id: n.invitationId,
                    })),
                },
            });
        } catch (err) {
            next(err);
        }
    },
};
