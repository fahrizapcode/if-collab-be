import { prisma } from '../../config/database';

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
            ...u,
            last_active: u.lastActive,
            has_avatar: !!(u.avatarData && u.avatarData.length > 0),
            avatarData: undefined // Don't send large blob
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
                members: true,
                _count: {
                    select: { tasks: true }
                }
            }
        });
    },

    async deleteBoard(boardId: string) {
        return await prisma.board.delete({
            where: { id: boardId }
        });
    }
};
