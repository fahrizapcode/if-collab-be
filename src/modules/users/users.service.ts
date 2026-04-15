import bcrypt from 'bcryptjs';
import { usersRepository } from './users.repository';
import { AppError } from '../../middleware/errorHandler';
import { UpdateProfileDto } from './users.schema';
import { getIO } from '../../sockets';

export const usersService = {
    async updateProfile(userId: string, dto: UpdateProfileDto) {
        const user = await usersRepository.findById(userId);
        if (!user) throw new AppError('User tidak ditemukan', 404);

        const updateData: { name?: string; passwordHash?: string } = {};

        if (dto.name) updateData.name = dto.name;

        if (dto.new_password) {
            const valid = await bcrypt.compare(dto.old_password!, user.passwordHash);
            if (!valid) throw new AppError('Password lama salah', 400);
            updateData.passwordHash = await bcrypt.hash(dto.new_password, 12);
        }

        const updated = await usersRepository.update(userId, updateData);
        
        const result = {
            id: updated.id,
            name: updated.name,
            nim_nip: updated.nimNip,
            general_role: updated.generalRole,
            has_avatar: !!updated.avatarData,
            last_active: updated.lastActive,
        };

        try {
            const io = getIO();
            io.emit('user:updated', result);
        } catch (_) { /* */ }

        return result;
    },

    async uploadAvatar(userId: string, buffer: Buffer) {
        console.log(`[User] Uploading avatar for user ${userId}, buffer size: ${buffer.length} bytes`);
        const updated = await usersRepository.update(userId, { avatarData: buffer });
        
        const result = {
            id: updated.id,
            name: updated.name,
            nim_nip: updated.nimNip,
            general_role: updated.generalRole,
            has_avatar: !!updated.avatarData,
            last_active: updated.lastActive,
        };

        try {
            const io = getIO();
            io.emit('user:updated', result);
        } catch (_) { /* */ }

        return { message: 'Avatar berhasil diupload', has_avatar: !!updated.avatarData };
    },

    async getAvatar(userId: string): Promise<Buffer | null> {
        const user = await usersRepository.findById(userId);
        return user?.avatarData ? Buffer.from(user.avatarData) : null;
    },

    async search(q?: string) {
        if (!q) {
            const all = await usersRepository.findAll();
            return all.map((u) => ({
                id: u.id,
                name: u.name,
                nim_nip: u.nimNip,
                general_role: u.generalRole,
                has_avatar: !!u.avatarData,
                last_active: u.lastActive,
            }));
        }
        const users = await usersRepository.searchByQuery(q);
        return users.map((u) => ({
            id: u.id,
            name: u.name,
            nim_nip: u.nimNip,
            general_role: u.generalRole,
            has_avatar: !!(u.avatarData && u.avatarData.length > 0),
            last_active: u.lastActive,
        }));
    },
};
