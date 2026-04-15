import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { boardsService } from './boards.service';

export const boardsController = {
    // ==================
    // BOARDS
    // ==================
    async getAll(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const boards = await boardsService.getAllForUser(req.userId!);
            res.json({ success: true, data: boards });
        } catch (err) { next(err); }
    },

    async getById(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const board = await boardsService.getById(req.params['id'] as string, req.userId!);
            res.json({ success: true, data: board });
        } catch (err) { next(err); }
    },

    async create(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const board = await boardsService.create(req.body, req.userId!);
            res.status(201).json({ success: true, data: board });
        } catch (err) { next(err); }
    },

    async update(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const board = await boardsService.update(req.params['id'] as string, req.body, req.userId!);
            res.json({ success: true, data: board });
        } catch (err) { next(err); }
    },

    async delete(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            await boardsService.delete(req.params['id'] as string, req.userId!);
            res.json({ success: true, message: 'Board berhasil dihapus' });
        } catch (err) { next(err); }
    },

    // ==================
    // COLUMNS
    // ==================
    async addColumn(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const col = await boardsService.addColumn(req.params['id'] as string, req.body.title, req.userId!);
            res.status(201).json({ success: true, data: col });
        } catch (err) { next(err); }
    },

    async updateColumn(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const col = await boardsService.updateColumn(req.params['id'] as string, req.params['colId'] as string, req.body, req.userId!);
            res.json({ success: true, data: col });
        } catch (err) { next(err); }
    },

    async deleteColumn(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            await boardsService.deleteColumn(req.params['id'] as string, req.params['colId'] as string, req.userId!);
            res.json({ success: true, message: 'Kolom berhasil dihapus' });
        } catch (err) { next(err); }
    },

    async reorderColumns(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const board = await boardsService.reorderColumns(req.params['id'] as string, req.body.columnIds, req.userId!);
            res.json({ success: true, data: board });
        } catch (err) { next(err); }
    },

    // ==================
    // TASKS
    // ==================
    async addTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const task = await boardsService.addTask(req.params['id'] as string, req.body, req.userId!);
            res.status(201).json({ success: true, data: task });
        } catch (err) { next(err); }
    },

    async updateTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const task = await boardsService.updateTask(req.params['id'] as string, req.params['taskId'] as string, req.body, req.userId!);
            res.json({ success: true, data: task });
        } catch (err) { next(err); }
    },

    async deleteTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            await boardsService.deleteTask(req.params['id'] as string, req.params['taskId'] as string, req.userId!);
            res.json({ success: true, message: 'Task berhasil dihapus' });
        } catch (err) { next(err); }
    },

    async moveTask(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const { fromColumnId, toColumnId, toIndex } = req.body;
            const log = await boardsService.moveTask(req.params['id'] as string, req.params['taskId'] as string, fromColumnId, toColumnId, req.userId!, toIndex);
            res.json({ success: true, data: log });
        } catch (err) { next(err); }
    },

    // ==================
    // MEMBERS
    // ==================
    async addMember(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const member = await boardsService.addMember(req.params['id'] as string, req.body, req.userId!);
            res.status(201).json({ success: true, data: member });
        } catch (err) { next(err); }
    },

    async updateMemberRole(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const m = await boardsService.updateMemberRole(req.params['id'] as string, req.params['uid'] as string, req.body.role, req.userId!);
            res.json({ success: true, data: m });
        } catch (err) { next(err); }
    },

    async removeMember(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await boardsService.removeMember(req.params['id'] as string, req.params['uid'] as string, req.userId!);
            res.json({ success: true, message: 'Anggota berhasil dikeluarkan', data: result });
        } catch (err) { next(err); }
    },

    // ==================
    // ACTIVITY LOG
    // ==================
    async getActivityLogs(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const logs = await boardsService.getActivityLogs(req.params['id'] as string, req.userId!);
            res.json({ success: true, data: logs });
        } catch (err) { next(err); }
    },
};
