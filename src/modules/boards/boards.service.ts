import { boardsRepository } from './boards.repository';
import { AppError } from '../../middleware/errorHandler';
import {
    CreateBoardDto,
    UpdateBoardDto,
    CreateTaskDto,
    UpdateTaskDto,
    AddMemberDto,
} from './boards.schema';
import { Priority } from '@prisma/client';
import { getIO } from '../../sockets';
import { prisma } from '../../config/database';
import { invitationsService } from '../invitations/invitations.service';

// HELPERS - SERIALIZE
// ==============================
function serializeTask(t: any) {
    if (!t) return null;
    
    // Explicitly map assignees to a simple list of string IDs.
    // This is the CRITICAL fix for the "non-serializable value" Redux error.
    let assigneeIds: string[] = [];
    if (t.assignees && Array.isArray(t.assignees)) {
        assigneeIds = t.assignees.map((a: any) => {
            if (typeof a === 'string') return a;
            // Check for Prisma's join structure (TaskAssignee -> User)
            if (a.user && a.user.id) return String(a.user.id);
            // Check for direct userId field
            if (a.userId) return String(a.userId);
            // Check for direct user object if it was flattened
            if (a.id) return String(a.id);
            return null;
        }).filter((id: string | null): id is string => id !== null);
    }

    return {
        id: t.id,
        title: t.title,
        description: t.description || "",
        priority: t.priority,
        tags: Array.isArray(t.tags) ? t.tags : [],
        deadline: t.deadline,
        columnId: t.columnId,
        createdBy: t.createdBy,
        createdAt: t.createdAt,
        assignees: assigneeIds,
    };
}

function serializeBoard(board: any) {
    if (!board) return null;

    // Map columns to Record and calculate columnOrder
    const columnsRecord: Record<string, any> = {};
    const columnOrder = board.columns.map((c: any) => {
        columnsRecord[c.id] = {
            id: c.id,
            title: c.title,
            order: c.order,
            taskIds: board.tasks
                .filter((t: any) => t.columnId === c.id)
                .map((t: any) => t.id),
        };
        return c.id;
    });

    // Map tasks to Record
    const tasksRecord: Record<string, any> = {};
    board.tasks.forEach((t: any) => {
        tasksRecord[t.id] = serializeTask(t);
    });

    return {
        id: board.id,
        title: board.title,
        description: board.description,
        deadline: board.deadline,
        createdAt: board.createdAt,
        lastActive: board.lastActive,
        createdBy: board.createdBy,
        columns: columnsRecord,
        tasks: tasksRecord,
        columnOrder,
        members: board.members.map((m: any) => ({
            userId: m.userId,
            role: m.role,
            user: {
                id: m.user.id,
                name: m.user.name,
                nim_nip: m.user.nimNip,
                has_avatar: !!m.user.avatarData,
            },
        })),
        activityLogs: board.activityLogs.map((log: any) => ({
            id: log.id,
            actorId: log.actorId,
            actorName: log.actor.name,
            taskId: log.taskId,
            taskTitle: (log as any).taskTitle || log.task?.title,
            fromColumnId: log.fromColumnId,
            toColumnId: log.toColumnId,
            action: log.action,
            createdAt: log.createdAt,
        })),
    };
}

// ==============================
// SERVICE
// ==============================
export const boardsService = {
    // ================
    // BOARDS
    // ================
    async getAllForUser(userId: string) {
        const boards = await boardsRepository.findAllForUser(userId);
        return boards.map((b) => serializeBoard(b));
    },

    async getById(boardId: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const isMember =
            board.createdBy === userId ||
            board.members.some((m: any) => m.userId === userId);

        if (!isMember) throw new AppError('Akses ditolak', 403);

        return serializeBoard(board);
    },

    async create(dto: CreateBoardDto, userId: string) {
        const board = await boardsRepository.create({ ...dto, createdBy: userId }) as any;

        // Create columns
        for (let i = 0; i < dto.statuses.length; i++) {
            await boardsRepository.createColumn(board.id, dto.statuses[i], i);
        }

        // Add creator as leader
        await boardsRepository.addMember(board.id, userId, 'leader');

        const newBoard = await boardsRepository.findById(board.id).then(serializeBoard);

        try {
            const io = getIO();
            io.emit('board:added', newBoard);
        } catch (_) { /* */ }

        return newBoard;
    },

    async update(boardId: string, dto: UpdateBoardDto, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Hanya leader/manager yang bisa mengubah board', 403);
        }

        await boardsRepository.update(boardId, dto);

        // Activity log
        const log = await boardsRepository.createActivityLog({
            boardId,
            actorId: userId,
            action: 'board_updated',
        });

        const updatedBoard = await boardsRepository.findById(boardId).then(serializeBoard);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('board:updated', { 
                boardId, 
                updates: dto, 
                log 
            });
            // Also emit global update for admin tables
            io.emit('board:updated_global', { boardId, updates: updatedBoard });
        } catch (_) { /* socket may not be initialized in tests */ }

        return updatedBoard;
    },

    async delete(boardId: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || member.role !== 'leader') {
            throw new AppError('Hanya Ketua (leader) yang bisa menghapus proyek', 403);
        }

        try {
            const io = getIO();
            // Changed to global io.emit to reach dashboards/admin views
            io.emit('board:deleted', { boardId });
        } catch (_) { /* socket may not be initialized in tests */ }

        await boardsRepository.delete(boardId);
    },

    // ================
    // COLUMNS
    // ================
    async addColumn(boardId: string, title: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Hanya leader/manager yang bisa menambah kolom', 403);
        }

        const count = await boardsRepository.getColumnCount(boardId);
        const col = await boardsRepository.createColumn(boardId, title, count);

        // Activity log
        const log = await boardsRepository.createActivityLog({
            boardId,
            actorId: userId,
            action: `column_added:${title}`,
        });

        await boardsRepository.touchLastActive(boardId);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('column:added', { 
                column: { ...col, taskIds: [] }, 
                log 
            });
        } catch (_) { /* socket may not be initialized in tests */ }

        return { column: col, log };
    },

    async updateColumn(boardId: string, columnId: string, data: { title?: string; order?: number }, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Akses ditolak', 403);
        }

        const col = await boardsRepository.updateColumn(columnId, data);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('column:updated', { 
                columnId, 
                title: data.title 
            });
        } catch (_) { /* socket may not be initialized in tests */ }

        return col;
    },

    async deleteColumn(boardId: string, columnId: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Akses ditolak', 403);
        }

        const count = await boardsRepository.getColumnCount(boardId);
        if (count <= 2) throw new AppError('Minimal harus ada 2 kolom', 400);

        // Move tasks to first column
        const col = await boardsRepository.findColumn(columnId);
        if (col) {
            const firstCol = board.columns.find((c: any) => c.id !== columnId);
            if (firstCol && board.tasks.filter((t: any) => t.columnId === columnId).length > 0) {
                await prisma.task.updateMany({
                    where: { columnId },
                    data: { columnId: firstCol.id },
                });
            }
        }

        await boardsRepository.deleteColumn(columnId);

        const firstCol = board.columns.find((c: any) => c.id !== columnId);

        // Activity log
        await boardsRepository.createActivityLog({
            boardId,
            actorId: userId,
            action: 'column_deleted',
        });

        await boardsRepository.touchLastActive(boardId);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('column:deleted', { 
                columnId, 
                targetColumnId: firstCol?.id 
            });
        } catch (_) { /* */ }
    },

    async reorderColumns(boardId: string, columnIds: string[], userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Akses ditolak', 403);
        }

        await boardsRepository.reorderColumns(columnIds);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('column:reordered', { 
                columnOrder: columnIds 
            });
        } catch (_) { /* */ }

        return boardsRepository.findById(boardId).then(serializeBoard);
    },

    // ================
    // TASKS
    // ================
    async addTask(boardId: string, dto: CreateTaskDto, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Hanya Ketua dan Pengelola yang bisa menambah tugas', 403);
        }

        const task = await boardsRepository.createTask({
            boardId,
            columnId: dto.columnId,
            title: dto.title,
            description: dto.description,
            priority: dto.priority as Priority,
            tags: dto.tags,
            deadline: dto.deadline,
            createdBy: userId,
        });

        if (dto.assigneeIds.length > 0) {
            await boardsRepository.setAssignees(task.id, dto.assigneeIds);
        }

        // Activity log
        const log = await boardsRepository.createActivityLog({
            boardId,
            taskId: task.id,
            taskTitle: task.title,
            actorId: userId,
            toColumnId: dto.columnId,
            action: 'added',
        });

        await boardsRepository.touchLastActive(boardId);

        // Socket emit
        try {
            const io = getIO();
            const fullTask = await boardsRepository.findTask(task.id);
            const serializedTask = serializeTask(fullTask);
            io.to(`board:${boardId}`).emit('task:added', { task: serializedTask, log });
        } catch (_) { /* socket may not be initialized in tests */ }

        const finalTask = await boardsRepository.findTask(task.id);
        return { task: serializeTask(finalTask), log };
    },

    async updateTask(boardId: string, taskId: string, dto: UpdateTaskDto, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || !['leader', 'manager'].includes(member.role)) {
            throw new AppError('Hanya Ketua dan Pengelola yang bisa mengedit detail tugas', 403);
        }

        const updateData: Parameters<typeof boardsRepository.updateTask>[1] = {};
        if (dto.title !== undefined) updateData.title = dto.title;
        if (dto.description !== undefined) updateData.description = dto.description;
        if (dto.priority !== undefined) updateData.priority = dto.priority as Priority;
        if (dto.tags !== undefined) updateData.tags = dto.tags;
        if (dto.deadline !== undefined) updateData.deadline = dto.deadline ? new Date(dto.deadline) : null;

        await boardsRepository.updateTask(taskId, updateData);

        if (dto.assigneeIds !== undefined) {
            await boardsRepository.setAssignees(taskId, dto.assigneeIds);
        }

        await boardsRepository.touchLastActive(boardId);

        const updated = await boardsRepository.findTask(taskId);
        const serializedTask = serializeTask(updated);

        const log = await boardsRepository.createActivityLog({
            boardId,
            taskId,
            taskTitle: updated?.title,
            actorId: userId,
            action: 'updated',
        });

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('task:updated', { task: serializedTask, log });
        } catch (_) { /* */ }

        return { task: serializedTask, log };
    },

    async deleteTask(boardId: string, taskId: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member) throw new AppError('Akses ditolak', 403);

        const task = board.tasks.find((t: any) => t.id === taskId);
        if (!task) throw new AppError('Task tidak ditemukan', 404);

        // Only leader or manager can delete
        const canDelete = ['leader', 'manager'].includes(member.role);
        if (!canDelete) throw new AppError('Hanya Ketua dan Pengelola yang bisa menghapus tugas', 403);

        await boardsRepository.deleteTask(taskId);

        const log = await boardsRepository.createActivityLog({
            boardId,
            taskId: null as any, // Task is deleted, but we keep the log
            taskTitle: task.title,
            actorId: userId,
            action: 'deleted', 
        });

        await boardsRepository.touchLastActive(boardId);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('task:deleted', { taskId, columnId: task.columnId, log });
        } catch (_) { /* */ }

        return log;
    },

    async moveTask(boardId: string, taskId: string, fromColumnId: string, toColumnId: string, userId: string, toIndex?: number) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const member = board.members.find((m: any) => m.userId === userId);
        if (!member || member.role === 'observer') {
            throw new AppError('Pengamat tidak bisa memindahkan tugas', 403);
        }

        await boardsRepository.moveTask(taskId, fromColumnId, toColumnId, toIndex);

        const fromCol = board.columns.find((c: any) => c.id === fromColumnId);
        const toCol = board.columns.find((c: any) => c.id === toColumnId);
        const task = board.tasks.find((t: any) => t.id === taskId);

        const log = await boardsRepository.createActivityLog({
            boardId,
            taskId,
            taskTitle: task?.title,
            actorId: userId,
            fromColumnId,
            toColumnId,
            action: 'moved',
        });

        await boardsRepository.touchLastActive(boardId);

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('task:moved', {
                taskId,
                taskTitle: task?.title,
                fromColumnId,
                toColumnId,
                toIndex,
                fromColumnTitle: fromCol?.title,
                toColumnTitle: toCol?.title,
                log: {
                    id: log.id,
                    actorId: log.actorId,
                    taskId: log.taskId,
                    taskTitle: (log as any).taskTitle,
                    fromColumnId: log.fromColumnId,
                    toColumnId: log.toColumnId,
                    action: log.action,
                    createdAt: log.createdAt,
                },
            });
        } catch (_) { /* */ }

        return { log, taskId, fromColumnId, toColumnId };
    },

    // ================
    // MEMBERS
    // ================
    async addMember(boardId: string, dto: AddMemberDto, userId: string) {
        return invitationsService.sendInvitation(boardId, dto.userId, dto.role, userId);
    },

    async updateMemberRole(boardId: string, memberId: string, role: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const actor = board.members.find((m: any) => m.userId === userId);
        if (!actor || !['leader', 'manager'].includes(actor.role)) {
            throw new AppError('Hanya Ketua dan Pengelola yang bisa mengubah role anggota', 403);
        }

        const targetMember = board.members.find((m: any) => m.userId === memberId);
        if (!targetMember) throw new AppError('Anggota tidak ditemukan', 404);

        if (actor.role === 'manager') {
            if (targetMember.role === 'leader') {
                throw new AppError('Pengelola tidak bisa mengubah role Ketua', 403);
            }
            if (role === 'leader') {
                throw new AppError('Pengelola tidak bisa mengangkat anggota menjadi Ketua', 403);
            }
        }

        if (targetMember.role === 'leader' && role !== 'leader') {
            const leaderCount = await boardsRepository.countLeaders(boardId);
            if (leaderCount <= 1) {
                throw new AppError('Minimal harus ada satu Ketua di dalam proyek', 400);
            }
        }

        const updated = await boardsRepository.updateMemberRole(boardId, memberId, role);

        // Bug 14 Fix: If new role is leader and actor is leader, demote actor to manager
        if (role === 'leader' && actor.role === 'leader' && memberId !== userId) {
            await boardsRepository.updateMemberRole(boardId, userId, 'manager');
        }

        // Activity log
        const log = await boardsRepository.createActivityLog({
            boardId,
            actorId: userId,
            action: `role_updated`,
        });

        const io = getIO();
        io.to(`board:${boardId}`).emit('member:updated', { memberId, role, log });

        // If actor was demoted, emit that too
        if (role === 'leader' && actor.role === 'leader' && memberId !== userId) {
            io.to(`board:${boardId}`).emit('member:updated', { memberId: userId, role: 'manager', log });
        }

        return { member: updated, log };
    },

    async removeMember(boardId: string, memberId: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const actor = board.members.find((m: any) => m.userId === userId);
        const target = board.members.find((m: any) => m.userId === memberId);

        if (!target) throw new AppError('Anggota tidak ditemukan', 404);

        const isSelf = userId === memberId;
        const isLeaderOrManager = actor && ['leader', 'manager'].includes(actor.role);

        if (actor?.role === 'manager' && target.role === 'leader') {
            throw new AppError('Pengelola tidak bisa menghapus Ketua', 403);
        }

        if (!isSelf && !isLeaderOrManager) {
            throw new AppError('Akses ditolak', 403);
        }

        if (target.role === 'leader') {
            const leaderCount = await boardsRepository.countLeaders(boardId);
            if (leaderCount <= 1) throw new AppError('Minimal harus ada satu leader', 400);
        }

        await boardsRepository.removeMember(boardId, memberId);

        // Activity log
        const log = await boardsRepository.createActivityLog({
            boardId,
            actorId: userId,
            action: isSelf ? 'left' : 'member_removed',
        });

        try {
            const io = getIO();
            io.to(`board:${boardId}`).emit('member:removed', { boardId, userId: memberId, log });
        } catch (_) { /* */ }
        return { log, userId: memberId };
    },

    // ================
    // ACTIVITY LOG
    // ================
    async getActivityLogs(boardId: string, userId: string) {
        const board = await boardsRepository.findById(boardId) as any;
        if (!board) throw new AppError('Board tidak ditemukan', 404);

        const isMember = board.members.some((m: any) => m.userId === userId);
        if (!isMember) throw new AppError('Akses ditolak', 403);

        const logs = await boardsRepository.getActivityLogs(boardId);
        return logs.map((l) => ({
            id: l.id,
            actorId: l.actorId,
            actorName: l.actor.name,
            taskId: l.taskId,
            taskTitle: l.task?.title,
            fromColumnId: l.fromColumnId,
            toColumnId: l.toColumnId,
            action: l.action,
            createdAt: l.createdAt,
        }));
    },
};
