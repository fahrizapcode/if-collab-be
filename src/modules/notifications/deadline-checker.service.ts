import { prisma } from '../../config/database';
import { getIO } from '../../sockets';
import { logger } from '../../config/logger';

export async function checkDeadlines() {
    logger.info('⏰ Checking deadlines for H-1 reminders...');
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    // Normalize tomorrow to start and end of day
    const startOfTomorrow = new Date(tomorrow.setHours(0, 0, 0, 0));
    const endOfTomorrow = new Date(tomorrow.setHours(23, 59, 59, 999));

    try {
        // 1. PROJECT REMINDERS (Boards)
        const boardsWithDeadlines = await prisma.board.findMany({
            where: {
                deadline: {
                    gte: startOfTomorrow,
                    lte: endOfTomorrow,
                }
            },
            include: {
                members: true,
                columns: {
                    orderBy: { order: 'asc' }
                },
                tasks: true
            }
        });

        for (const board of boardsWithDeadlines) {
            // Calculate progress: (Tasks in last column / Total tasks) * 100
            // Since calculation logic might vary, let's use a simple one:
            const lastColumn = board.columns[board.columns.length - 1];
            if (!lastColumn) continue;

            const totalTasks = board.tasks.length;
            const doneTasks = board.tasks.filter(t => t.columnId === lastColumn.id).length;
            const progress = totalTasks > 0 ? (doneTasks / totalTasks) * 100 : 0;

            if (progress < 100) {
                const message = `Proyek "${board.title}" mendekati deadline (besok)! Progress saat ini: ${Math.round(progress)}%.`;
                
                // Notify all members
                for (const member of board.members) {
                    await createAndEmitNotification(member.userId, message, board.title);
                }
            }
        }

        // 2. TASK REMINDERS
        const tasksWithDeadlines = await prisma.task.findMany({
            where: {
                deadline: {
                    gte: startOfTomorrow,
                    lte: endOfTomorrow,
                }
            },
            include: {
                assignees: true,
                board: {
                    select: { title: true }
                }
            }
        });

        for (const task of tasksWithDeadlines) {
            const message = `Tugas "${task.title}" di proyek "${task.board.title}" mendekati deadline (besok)!`;
            
            for (const assignee of task.assignees) {
                await createAndEmitNotification(assignee.userId, message, task.board.title);
            }
        }

    } catch (error) {
        logger.error('❌ Error checking deadlines:', error);
    }
}

async function createAndEmitNotification(userId: string, content: string, boardTitle: string) {
    try {
        const notification = await prisma.notification.create({
            data: {
                userId,
                content,
                boardTitle,
            }
        });

        const io = getIO();
        io.to(`user:${userId}`).emit('notification:new', {
            id: notification.id,
            content: notification.content,
            board_title: notification.boardTitle,
            read: notification.read,
            created_at: notification.createdAt,
        });
        
        logger.debug(`Notification sent to user ${userId}: ${content}`);
    } catch (err) {
        logger.error(`Error sending notification to user ${userId}:`, err);
    }
}

let intervalId: NodeJS.Timeout | null = null;

export function startDeadlineChecker(intervalMs: number = 1000 * 60 * 60 * 1) { // Default 1 hour
    if (intervalId) return;
    
    // Initial check
    checkDeadlines();
    
    intervalId = setInterval(checkDeadlines, intervalMs);
    logger.info('🚀 Deadline checker service started');
}

export function stopDeadlineChecker() {
    if (intervalId) {
        clearInterval(intervalId);
        intervalId = null;
        logger.info('🛑 Deadline checker service stopped');
    }
}
