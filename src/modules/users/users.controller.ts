import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { usersService } from './users.service';

export const usersController = {
    async updateProfile(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const result = await usersService.updateProfile(req.userId!, req.body);
            res.json({ success: true, data: result });
        } catch (err) {
            next(err);
        }
    },

    async uploadAvatar(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            if (!req.file) {
                res.status(400).json({ success: false, message: 'File gambar wajib diupload' });
                return;
            }
            const result = await usersService.uploadAvatar(req.userId!, req.file.buffer);
            res.json({ success: true, data: result });
        } catch (err) {
            next(err);
        }
    },

    async getAvatar(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const { id } = req.params;
            const buffer = await usersService.getAvatar(id as string);

            if (!buffer || buffer.length === 0) {
                console.log(`[Avatar] NOT FOUND or EMPTY for user ID: ${id}`);
                res.status(404).json({ success: false, message: 'Avatar tidak ditemukan' });
                return;
            }

            // Simple format detection
            let contentType = 'image/jpeg';
            const header = buffer.toString('hex', 0, 4).toUpperCase();

            if (header.startsWith('89504E47')) contentType = 'image/png';
            else if (header.startsWith('47494638')) contentType = 'image/gif';
            else if (header.startsWith('52494646')) contentType = 'image/webp';

            console.log(`[Avatar] Serving for user ID: ${id}, size: ${buffer.length} bytes, detected: ${contentType}, signature: ${header}`);

            res.set('Access-Control-Allow-Origin', process.env.FRONTEND_URL || 'http://localhost:3000');
            res.set('Cross-Origin-Resource-Policy', 'cross-origin');
            res.set('Content-Type', contentType);
            res.set('Cache-Control', 'no-store, no-cache, must-revalidate');
            res.send(buffer);
        } catch (err) {
            console.error(`[Avatar] Error serving for user ID: ${req.params.id}`, err);
            next(err);
        }
    },

    async search(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
        try {
            const q = req.query['q'] as string | undefined;
            const users = await usersService.search(q);
            res.json({ success: true, data: users });
        } catch (err) {
            next(err);
        }
    },
};
