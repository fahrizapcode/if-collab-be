import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { authRepository } from './auth.repository';
import { AppError } from '../../middleware/errorHandler';
import { RegisterDto, LoginDto } from './auth.schema';

const SALT_ROUNDS = 12;

function generateToken(userId: string, role: string): string {
    const secret = process.env.JWT_SECRET as string;
    const expiresIn = process.env.JWT_EXPIRES_IN || '7d';
    return jwt.sign({ userId, role }, secret, { expiresIn } as jwt.SignOptions);
}

function userToPublic(user: {
    id: string;
    name: string;
    nimNip: string;
    generalRole: string;
    avatarData: Buffer | null;
    lastActive: Date;
}) {
    const has_avatar = !!(user.avatarData && user.avatarData.length > 0);
    console.log(`[Auth] Mapping user ${user.id} (${user.name}), has_avatar: ${has_avatar} (buffer size: ${user.avatarData?.length ?? 0})`);

    return {
        id: user.id,
        name: user.name,
        nim_nip: user.nimNip,
        general_role: user.generalRole,
        has_avatar,
        last_active: user.lastActive,
    };
}

export const authService = {
    async register(dto: RegisterDto) {
        const existing = await authRepository.findByNimNip(dto.nim_nip);
        if (existing) {
            throw new AppError('NIM/NIP sudah terdaftar', 409);
        }

        const passwordHash = await bcrypt.hash(dto.password, SALT_ROUNDS);
        const user = await authRepository.create({ ...dto, passwordHash });
        const token = generateToken(user.id, user.generalRole);

        return { user: userToPublic(user), token };
    },

    async login(dto: LoginDto) {
        const user = await authRepository.findByNimNip(dto.nim_nip);
        if (!user) {
            throw new AppError('NIM/NIP atau password salah', 401);
        }

        const valid = await bcrypt.compare(dto.password, user.passwordHash);
        if (!valid) {
            throw new AppError('NIM/NIP atau password salah', 401);
        }

        await authRepository.updateLastActive(user.id);
        const token = generateToken(user.id, user.generalRole);

        return { user: userToPublic(user), token };
    },
};
