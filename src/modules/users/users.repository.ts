import { prisma } from '../../config/database';

export const usersRepository = {
    findById: (id: string) =>
        prisma.user.findUnique({ where: { id } }),

    searchByQuery: (q: string) =>
        prisma.user.findMany({
            where: {
                OR: [
                    { name: { contains: q, mode: 'insensitive' } },
                    { nimNip: { contains: q, mode: 'insensitive' } },
                ],
            },
            select: {
                id: true,
                name: true,
                nimNip: true,
                generalRole: true,
                avatarData: true,
                lastActive: true,
            },
            take: 20,
        }),

    update: (id: string, data: { name?: string; passwordHash?: string; avatarData?: Buffer; lastActive?: Date }) =>
        prisma.user.update({ where: { id }, data }),

    findAll: () =>
        prisma.user.findMany({
            select: {
                id: true,
                name: true,
                nimNip: true,
                generalRole: true,
                avatarData: true,
                lastActive: true,
            },
            orderBy: { lastActive: 'desc' },
        }),
};
