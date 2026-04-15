import { prisma } from '../../config/database';
import bcrypt from 'bcryptjs';
import { AppError } from '../../middleware/errorHandler';
import { getIO } from '../../sockets';

export const adminService = {
    async getStats() {
        const now = new Date();
        const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

        const totalUsers = await prisma.user.count();
        const activeUsers = await prisma.user.count({
            where: {
                lastActive: { gte: sevenDaysAgo }
            }
        });

        const totalBoards = await prisma.board.count();
        const activeBoards = await prisma.board.count({
            where: {
                lastActive: { gte: sevenDaysAgo }
            }
        });

        return {
            totalUsers,
            activeUsers,
            totalBoards,
            activeBoards
        };
    },

    async getMonthlyStats() {
        const now = new Date();
        const months = [];

        for (let i = 5; i >= 0; i--) {
            const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const monthLabel = date.toLocaleString('id-ID', { month: 'short' });

            const startDate = new Date(now.getFullYear(), now.getMonth() - i, 1);
            const endDate = new Date(now.getFullYear(), now.getMonth() - i + 1, 0);

            // This is a simplified active user count for the month
            const count = await prisma.user.count({
                where: {
                    lastActive: {
                        gte: startDate,
                        lte: endDate
                    }
                }
            });

            months.push({ label: monthLabel, value: count });
        }

        return months;
    },

    async getAllUsers(search?: string, limit: number = 5) {
        return await prisma.user.findMany({
            where: search ? {
                OR: [
                    { name: { contains: search, mode: 'insensitive' } },
                    { nimNip: { contains: search, mode: 'insensitive' } }
                ]
            } : {},
            take: limit,
            orderBy: { createdAt: 'desc' },
            select: {
                id: true,
                name: true,
                nimNip: true,
                generalRole: true,
                lastActive: true,
                createdAt: true,
                // Include if user has avatar
                avatarData: true
            }
        }).then(users => users.map(u => ({
            id: u.id,
            name: u.name,
            nim_nip: u.nimNip,
            general_role: u.generalRole,
            last_active: u.lastActive,
            has_avatar: !!(u.avatarData && u.avatarData.length > 0)
        })));
    },

    async getAllBoards(search?: string, limit: number = 5) {
        return await prisma.board.findMany({
            where: search ? {
                title: { contains: search, mode: 'insensitive' }
            } : {},
            take: limit,
            orderBy: { lastActive: 'desc' },
            include: {
                members: {
                    include: {
                        user: {
                            select: { name: true }
                        }
                    }
                },
                _count: {
                    select: { tasks: true }
                }
            }
        });
    },

    async deleteBoard(boardId: string) {
        try {
            const io = getIO();
            io.emit('board:deleted', { boardId });
        } catch (_) { /* */ }

        return await prisma.board.delete({
            where: { id: boardId }
        });
    },

    async createUser(data: any) {
        const { name, nim_nip, password } = data;
        
        const existing = await prisma.user.findUnique({ where: { nimNip: nim_nip } });
        if (existing) throw new AppError('NIM/NIP sudah terdaftar', 400);

        const passwordHash = await bcrypt.hash(password, 10);
        const user = await prisma.user.create({
            data: {
                name,
                nimNip: nim_nip,
                passwordHash
            },
            select: {
                id: true,
                name: true,
                nimNip: true,
                generalRole: true,
                createdAt: true,
            }
        });

        const result = { 
            id: user.id,
            name: user.name,
            nim_nip: user.nimNip,
            general_role: user.generalRole,
            createdAt: user.createdAt,
            has_avatar: false 
        };

        try {
            const io = getIO();
            io.emit('user:updated', result);
        } catch (_) { /* */ }

        return result;
    },

    async updateUser(id: string, data: any) {
        const { name, nim_nip, password } = data;

        if (nim_nip) {
            const existing = await prisma.user.findFirst({
                where: { nimNip: nim_nip, id: { not: id } }
            });
            if (existing) throw new AppError('NIM/NIP sudah terdaftar', 400);
        }

        const updateData: any = {};
        if (name) updateData.name = name;
        if (nim_nip) updateData.nimNip = nim_nip;
        if (password) updateData.passwordHash = await bcrypt.hash(password, 10);

        const user = await prisma.user.update({
            where: { id },
            data: updateData,
            select: {
                id: true,
                name: true,
                nimNip: true,
                generalRole: true,
                avatarData: true,
                lastActive: true,
            }
        });

        const result = {
            id: user.id,
            name: user.name,
            nim_nip: user.nimNip,
            general_role: user.generalRole,
            has_avatar: !!(user.avatarData && user.avatarData.length > 0),
            last_active: user.lastActive
        };

        try {
            const io = getIO();
            io.emit('user:updated', result);
        } catch (_) { /* */ }

        return result;
    },

    async deleteUser(id: string) {
        try {
            const io = getIO();
            io.to(`user:${id}`).emit('user:deleted', { message: 'Akun anda telah dihapus oleh Admin' });
        } catch (_) { /* */ }

        return await prisma.$transaction(async (tx) => {
            // Delete related records that don't cascade automatically
            await tx.activityLog.deleteMany({ where: { actorId: id } });
            await tx.notification.deleteMany({ where: { actorId: id } });
            await tx.invitation.deleteMany({ 
                where: { 
                    OR: [{ inviterId: id }, { inviteeId: id }] 
                } 
            });

            // Handle tasks created by the user
            // We delete them to satisfy the creator relation
            await tx.task.deleteMany({ where: { createdBy: id } });

            // Handle boards created by the user
            // We delete them to satisfy the creator relation
            await tx.board.deleteMany({ where: { createdBy: id } });

            // Finally delete the user
            return await tx.user.delete({
                where: { id }
            });
        });
    }
};
