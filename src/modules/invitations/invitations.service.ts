import { invitationsRepository } from './invitations.repository';
import { boardsRepository } from '../boards/boards.repository';
import { AppError } from '../../middleware/errorHandler';
import { prisma } from '../../config/database';
import { getIO } from '../../sockets';
import { BoardRole } from '@prisma/client';

export const invitationsService = {
    async sendInvitation(boardId: string, inviteeId: string, role: string, inviterId: string) {
        const board = await boardsRepository.findById(boardId);
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        // Check if inviter has permission
        const members = await prisma.boardMember.findMany({ where: { boardId } });
        const inviterMember = members.find(m => m.userId === inviterId);
        
        if (!inviterMember || !['leader', 'manager'].includes(inviterMember.role)) {
            throw new AppError('Hanya Ketua dan Pengelola yang bisa mengundang', 403);
        }

        // Check if already a member
        const existingMember = members.find(m => m.userId === inviteeId);
        if (existingMember) throw new AppError('User sudah menjadi anggota board ini', 409);

        // Check if pending invitation exists
        const pending = await invitationsRepository.findPendingByBoardAndUser(boardId, inviteeId);
        if (pending) throw new AppError('Undangan masih tertunda untuk user ini', 409);

        const invitation = await invitationsRepository.create({
            boardId,
            inviterId,
            inviteeId,
            role: role as BoardRole,
        });

        // Create notification
        const notification = await prisma.notification.create({
            data: {
                userId: inviteeId,
                actorId: inviterId,
                content: `Kamu diundang ke proyek “${board.title}” sebagai ${role}`,
                boardTitle: board.title,
                invitationId: invitation.id,
            } as any,
        });

        // Limit to 10 notifications
        await cleanupNotifications(inviteeId);

        // Create activity log
        await boardsRepository.createActivityLog({
            boardId,
            actorId: inviterId,
            action: `invitation_sent:${inviteeId}`,
        });

        // Emit socket specifically to the invitee's room
        if (inviteeId) {
            try {
                const io = getIO();
                const notificationWithActor = await (prisma as any).notification.findUnique({
                    where: { id: notification.id },
                    include: { actor: true },
                });
                io.to(`user:${inviteeId}`).emit('notification:new', notificationWithActor);
            } catch (_) { /* */ }
        }

        return invitation;
    },

    async respondInvitation(invitationId: string, userId: string, status: 'accepted' | 'rejected') {
        const invitation = await invitationsRepository.findById(invitationId);
        if (!invitation) throw new AppError('Undangan tidak ditemukan', 404);
        if (invitation.inviteeId !== userId) throw new AppError('Akses ditolak', 403);
        if (invitation.status !== 'pending') throw new AppError('Undangan sudah diproses', 400);

        if (status === 'accepted') {
            // Check if already a member first to provide a clear error message
            const existingMember = await prisma.boardMember.findUnique({
                where: { boardId_userId: { boardId: invitation.boardId, userId: userId } }
            });
            if (existingMember) throw new AppError('Anda sudah memasuki proyek ini', 400);

            await prisma.$transaction(async (tx) => {
                await (tx as any).invitation.update({
                    where: { id: invitationId },
                    data: { status: 'accepted' },
                });
                await tx.boardMember.create({
                    data: {
                        boardId: invitation.boardId,
                        userId: invitation.inviteeId,
                        role: invitation.role,
                    },
                });
                // Update notification text instead of deleting
                await tx.notification.updateMany({
                    where: { invitationId } as any,
                    data: { 
                        content: `Anda sudah menerima undangan proyek “${invitation.board.title}”`,
                        read: true
                    }
                });
            });

            // Activity Log
            const log = await boardsRepository.createActivityLog({
                boardId: invitation.boardId,
                actorId: userId,
                action: 'member_added',
            });

            // Socket
            try {
                const io = getIO();
                const member = await boardsRepository.findMember(invitation.boardId, userId);
                io.to(`board:${invitation.boardId}`).emit('member:added', { member, log });
            } catch (_) { /* */ }
        } else {
            await prisma.$transaction(async (tx) => {
                await (tx as any).invitation.update({
                    where: { id: invitationId },
                    data: { status: 'rejected' },
                });
                // Update notification text instead of deleting
                await tx.notification.updateMany({
                    where: { invitationId } as any,
                    data: { 
                        content: `Anda sudah menolak undangan proyek “${invitation.board.title}”`,
                        read: true
                    }
                });
            });

            // Activity Log
            await boardsRepository.createActivityLog({
                boardId: invitation.boardId,
                actorId: userId,
                action: 'invitation_rejected',
            });
        }

        return { status };
    },

    async getMyInvitations(userId: string) {
        return invitationsRepository.findAllForUser(userId);
    },

    async getBoardPendingInvitations(boardId: string) {
        const invitations = await invitationsRepository.findAllPendingForBoard(boardId);
        return invitations.map((inv: any) => inv.inviteeId);
    },
};

// ==============================
// HELPERS
// ==============================

async function cleanupNotifications(userId: string) {
    const notifications = await prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        select: { id: true }
    });

    if (notifications.length > 10) {
        const idsToDelete = notifications.slice(10).map(n => n.id);
        await prisma.notification.deleteMany({
            where: { id: { in: idsToDelete } }
        });
    }
}
