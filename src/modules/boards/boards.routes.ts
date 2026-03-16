import { Router } from 'express';
import { boardsController } from './boards.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
    createBoardSchema,
    updateBoardSchema,
    createColumnSchema,
    updateColumnSchema,
    reorderColumnsSchema,
    createTaskSchema,
    updateTaskSchema,
    moveTaskSchema,
    addMemberSchema,
    updateMemberRoleSchema,
} from './boards.schema';

export const boardsRouter = Router();

boardsRouter.use(authenticate);

// BOARDS
boardsRouter.get('/', boardsController.getAll);
boardsRouter.post('/', validate(createBoardSchema), boardsController.create);
boardsRouter.get('/:id', boardsController.getById);
boardsRouter.patch('/:id', validate(updateBoardSchema), boardsController.update);
boardsRouter.delete('/:id', boardsController.delete);

// COLUMNS
boardsRouter.post('/:id/columns', validate(createColumnSchema), boardsController.addColumn);
boardsRouter.patch('/:id/columns/:colId', validate(updateColumnSchema), boardsController.updateColumn);
boardsRouter.delete('/:id/columns/:colId', boardsController.deleteColumn);
boardsRouter.patch('/:id/columns-order', validate(reorderColumnsSchema), boardsController.reorderColumns);

// TASKS
boardsRouter.post('/:id/tasks', validate(createTaskSchema), boardsController.addTask);
boardsRouter.patch('/:id/tasks/:taskId', validate(updateTaskSchema), boardsController.updateTask);
boardsRouter.delete('/:id/tasks/:taskId', boardsController.deleteTask);
boardsRouter.patch('/:id/tasks/:taskId/move', validate(moveTaskSchema), boardsController.moveTask);

// MEMBERS
boardsRouter.post('/:id/members', validate(addMemberSchema), boardsController.addMember);
boardsRouter.patch('/:id/members/:uid', validate(updateMemberRoleSchema), boardsController.updateMemberRole);
boardsRouter.delete('/:id/members/:uid', boardsController.removeMember);

// ACTIVITY
boardsRouter.get('/:id/activity', boardsController.getActivityLogs);
