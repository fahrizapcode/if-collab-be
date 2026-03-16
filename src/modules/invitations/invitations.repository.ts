import { prisma } from '../../config/database';
import { BoardRole } from '@prisma/client';

export const invitationsRepository = {
    create: (data: {
        boardId: string;
        inviterId: string;
        inviteeId: string;
        role: BoardRole;
    }) =>
        (prisma as any).invitation.create({
            data: {
                boardId: data.boardId,
                inviterId: data.inviterId,
                inviteeId: data.inviteeId,
                role: data.role,
                status: 'pending',
            },
            include: {
                board: true,
                inviter: { select: { id: true, name: true } },
                invitee: { select: { id: true, name: true } },
            },
        }),

    findById: (id: string) =>
        (prisma as any).invitation.findUnique({
            where: { id },
            include: {
                board: true,
                inviter: { select: { id: true, name: true } },
                invitee: { select: { id: true, name: true } },
            },
        }),

    findPendingByBoardAndUser: (boardId: string, inviteeId: string) =>
        (prisma as any).invitation.findFirst({
            where: {
                boardId,
                inviteeId,
                status: 'pending',
            },
        }),

    updateStatus: (id: string, status: any) =>
        (prisma as any).invitation.update({
            where: { id },
            data: { status },
        }),

    delete: (id: string) => (prisma as any).invitation.delete({ where: { id } }),

    findAllForUser: (userId: string) =>
        (prisma as any).invitation.findMany({
            where: { inviteeId: userId, status: 'pending' },
            include: {
                board: true,
                inviter: { select: { id: true, name: true } },
            },
            orderBy: { createdAt: 'desc' },
        }),

    findAllPendingForBoard: (boardId: string) =>
        (prisma as any).invitation.findMany({
            where: { boardId, status: 'pending' },
            select: { inviteeId: true },
        }),
};
