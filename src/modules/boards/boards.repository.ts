import { prisma } from '../../config/database';
import { Priority } from '@prisma/client';

export const boardsRepository = {
    // ============================
    // BOARD
    // ============================
    findAllForUser: (userId: string) =>
        prisma.board.findMany({
            where: {
                OR: [
                    { createdBy: userId },
                    { members: { some: { userId } } },
                ],
            },
            include: {
                creator: { select: { id: true, name: true, nimNip: true } },
                members: {
                    include: {
                        user: { select: { id: true, name: true, nimNip: true, avatarData: true } },
                    },
                },
                columns: { orderBy: { order: 'asc' } },
                tasks: {
                    orderBy: { order: 'asc' },
                    include: {
                        assignees: {
                            include: {
                                user: { select: { id: true, name: true, nimNip: true, avatarData: true } },
                            },
                        },
                    },
                },
                activityLogs: {
                    orderBy: { createdAt: 'desc' },
                    take: 30, // Updated to 30
                    include: {
                        actor: { select: { id: true, name: true, nimNip: true } },
                        task: { select: { id: true, title: true } },
                    },
                },
            },
            orderBy: { lastActive: 'desc' },
        }),

    findById: (id: string) =>
        prisma.board.findUnique({
            where: { id },
            include: {
                creator: { select: { id: true, name: true, nimNip: true } },
                members: {
                    include: {
                        user: { select: { id: true, name: true, nimNip: true, avatarData: true } },
                    },
                },
                columns: { orderBy: { order: 'asc' } },
                tasks: {
                    orderBy: { order: 'asc' },
                    include: {
                        assignees: {
                            include: {
                                user: { select: { id: true, name: true, nimNip: true, avatarData: true } },
                            },
                        },
                    },
                },
                activityLogs: {
                    orderBy: { createdAt: 'desc' },
                    take: 30, // Limit to 30
                    include: {
                        actor: { select: { id: true, name: true, nimNip: true } },
                        task: { select: { id: true, title: true } },
                    },
                },
            },
        }),

    create: (data: { title: string; description?: string; deadline?: string; createdBy: string }) => {
        const deadlineDate = (data.deadline && data.deadline.trim() !== "") ? new Date(data.deadline) : null;
        return prisma.board.create({
            data: {
                title: data.title,
                description: data.description ?? '',
                deadline: (deadlineDate && !isNaN(deadlineDate.getTime())) ? deadlineDate : null,
                createdBy: data.createdBy,
            },
        });
    },

    update: (id: string, data: { title?: string; description?: string; deadline?: string | null; lastActive?: Date }) => {
        let deadline: Date | null | undefined = undefined;
        if (data.deadline === null) {
            deadline = null;
        } else if (data.deadline && data.deadline.trim() !== "") {
            const d = new Date(data.deadline);
            deadline = !isNaN(d.getTime()) ? d : undefined;
        }

        return prisma.board.update({
            where: { id },
            data: {
                ...data,
                deadline,
                lastActive: data.lastActive ?? new Date(),
            },
        });
    },

    delete: (id: string) => prisma.board.delete({ where: { id } }),

    touchLastActive: (id: string) =>
        prisma.board.update({ where: { id }, data: { lastActive: new Date() } }),

    // ============================
    // COLUMNS
    // ============================
    createColumn: (boardId: string, title: string, order: number) =>
        prisma.column.create({ data: { boardId, title, order } }),

    findColumn: (id: string) => prisma.column.findUnique({ where: { id } }),

    updateColumn: (id: string, data: { title?: string; order?: number }) =>
        prisma.column.update({ where: { id }, data }),

    deleteColumn: (id: string) => prisma.column.delete({ where: { id } }),

    getColumnCount: (boardId: string) =>
        prisma.column.count({ where: { boardId } }),

    reorderColumns: async (columnIds: string[]) => {
        await Promise.all(
            columnIds.map((id, index) =>
                prisma.column.update({ where: { id }, data: { order: index } }),
            ),
        );
    },

    // ============================
    // TASKS
    // ============================
    findTask: (id: string) =>
        prisma.task.findUnique({
            where: { id },
            include: {
                assignees: {
                    include: {
                        user: { select: { id: true, name: true, nimNip: true, avatarData: true } },
                    },
                },
            },
        }),

    createTask: async (data: {
        boardId: string;
        columnId: string;
        title: string;
        description?: string;
        priority: Priority;
        tags: string[];
        deadline?: string;
        createdBy: string;
    }) => {
        const count = await prisma.task.count({ where: { columnId: data.columnId } });
        return prisma.task.create({
            data: {
                boardId: data.boardId,
                columnId: data.columnId,
                title: data.title,
                description: data.description,
                priority: data.priority,
                tags: data.tags,
                deadline: data.deadline ? new Date(data.deadline) : undefined,
                createdBy: data.createdBy,
                order: count,
            },
        });
    },

    updateTask: (id: string, data: {
        title?: string;
        description?: string;
        priority?: Priority;
        tags?: string[];
        deadline?: Date | null;
    }) => prisma.task.update({ where: { id }, data }),

    moveTask: async (taskId: string, fromColumnId: string, toColumnId: string, toIndex?: number) => {
        const task = await prisma.task.findUnique({ where: { id: taskId } });
        if (!task) return;

        const oldIndex = task.order;

        if (fromColumnId === toColumnId) {
            let finalToIndex = toIndex;
            const count = await prisma.task.count({ where: { columnId: fromColumnId } });
            
            if (finalToIndex === undefined || finalToIndex < 0) finalToIndex = count - 1;
            if (finalToIndex >= count) finalToIndex = count - 1;
            if (finalToIndex === oldIndex) return;

            // Shift others
            if (finalToIndex > oldIndex) {
                await prisma.task.updateMany({
                    where: { columnId: fromColumnId, order: { gt: oldIndex, lte: toIndex } },
                    data: { order: { decrement: 1 } },
                });
            } else {
                await prisma.task.updateMany({
                    where: { columnId: fromColumnId, order: { gte: finalToIndex, lt: oldIndex } },
                    data: { order: { increment: 1 } },
                });
            }

            await prisma.task.update({ where: { id: taskId }, data: { order: finalToIndex } });
        } else {
            // Different column
            // 1. Decr orders in source column after oldIndex
            await prisma.task.updateMany({
                where: { columnId: fromColumnId, order: { gt: oldIndex } },
                data: { order: { decrement: 1 } },
            });

            const count = await prisma.task.count({ where: { columnId: toColumnId } });
            let finalIndex = toIndex !== undefined ? toIndex : count;
            if (finalIndex < 0) finalIndex = count;
            if (finalIndex > count) finalIndex = count;

            // 2. Incr orders in target column at or after finalIndex
            await prisma.task.updateMany({
                where: { columnId: toColumnId, order: { gte: finalIndex } },
                data: { order: { increment: 1 } },
            });

            // 3. Update task
            await prisma.task.update({
                where: { id: taskId },
                data: { columnId: toColumnId, order: finalIndex },
            });
        }
    },

    deleteTask: (id: string) => prisma.task.delete({ where: { id } }),

    setAssignees: async (taskId: string, userIds: string[]) => {
        await prisma.taskAssignee.deleteMany({ where: { taskId } });
        if (userIds.length > 0) {
            await prisma.taskAssignee.createMany({
                data: userIds.map((userId) => ({ taskId, userId })),
                skipDuplicates: true,
            });
        }
    },

    // ============================
    // MEMBERS
    // ============================
    findMember: (boardId: string, userId: string) =>
        prisma.boardMember.findUnique({ where: { boardId_userId: { boardId, userId } } }),

    addMember: (boardId: string, userId: string, role: string) =>
        prisma.boardMember.create({
            data: { boardId, userId, role: role as 'leader' | 'manager' | 'member' | 'observer' },
        }),

    updateMemberRole: (boardId: string, userId: string, role: string) =>
        prisma.boardMember.update({
            where: { boardId_userId: { boardId, userId } },
            data: { role: role as 'leader' | 'manager' | 'member' | 'observer' },
        }),

    removeMember: (boardId: string, userId: string) =>
        prisma.boardMember.delete({ where: { boardId_userId: { boardId, userId } } }),

    countLeaders: (boardId: string) =>
        prisma.boardMember.count({ where: { boardId, role: 'leader' } }),

    // ============================
    // ACTIVITY LOG
    // ============================
    createActivityLog: async (data: {
        boardId: string;
        taskId?: string;
        taskTitle?: string;
        actorId: string;
        fromColumnId?: string;
        toColumnId?: string;
        action: string;
    }) => {
        const log = await prisma.activityLog.create({ data });
        // Cleanup logs beyond the 30th latest
        await cleanupActivityLogs(data.boardId);
        return log;
    },

    getActivityLogs: (boardId: string) =>
        prisma.activityLog.findMany({
            where: { boardId },
            orderBy: { createdAt: 'desc' },
            take: 30, // Limit to 30
            include: {
                actor: { select: { id: true, name: true, nimNip: true } },
                task: { select: { id: true, title: true } },
            },
        }),
};

// ==============================
// HELPERS
// ==============================

async function cleanupActivityLogs(boardId: string) {
    const logs = await prisma.activityLog.findMany({
        where: { boardId },
        orderBy: { createdAt: 'desc' },
        select: { id: true }
    });

    if (logs.length > 30) {
        const idsToDelete = logs.slice(30).map(l => l.id);
        await prisma.activityLog.deleteMany({
            where: { id: { in: idsToDelete } }
        });
    }
}
