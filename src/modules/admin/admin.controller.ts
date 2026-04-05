import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { adminService } from './admin.service';

export const adminController = {
    async getStats(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const stats = await adminService.getStats();
            res.json({ success: true, data: stats });
        } catch (err) {
            next(err);
        }
    },

    async getMonthlyStats(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const stats = await adminService.getMonthlyStats();
            res.json({ success: true, data: stats });
        } catch (err) {
            next(err);
        }
    },

    async getAllUsers(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const search = req.query.search as string;
            const limit = Number(req.query.limit) || 5;
            const users = await adminService.getAllUsers(search, limit);
            res.json({ success: true, data: users });
        } catch (err) {
            next(err);
        }
    },

    async getAllBoards(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const search = req.query.search as string;
            const limit = Number(req.query.limit) || 5;
            const boards = await adminService.getAllBoards(search, limit);
            res.json({ success: true, data: boards });
        } catch (err) {
            next(err);
        }
    },

    async deleteBoard(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const { id } = req.params;
            await adminService.deleteBoard(id as string);
            res.json({ success: true, message: 'Board berhasil dihapus' });
        } catch (err) {
            next(err);
        }
    },

    async createUser(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const user = await adminService.createUser(req.body);
            res.status(201).json({ success: true, data: user });
        } catch (err) {
            next(err);
        }
    },

    async updateUser(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const { id } = req.params;
            const updatedUser = await adminService.updateUser(id as string, req.body);
            res.json({ success: true, data: updatedUser });
        } catch (err) {
            next(err);
        }
    },

    async deleteUser(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const { id } = req.params;
            await adminService.deleteUser(id as string);
            res.json({ success: true, message: 'User berhasil dihapus' });
        } catch (err) {
            next(err);
        }
    }
};
