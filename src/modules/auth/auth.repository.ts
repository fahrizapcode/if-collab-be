import { prisma } from '../../config/database';
import { RegisterDto } from './auth.schema';
import { GeneralRole } from '@prisma/client';

export const authRepository = {
    findByNimNip: (nimNip: string) =>
        prisma.user.findUnique({ where: { nimNip } }),

    create: (data: RegisterDto & { passwordHash: string }) =>
        prisma.user.create({
            data: {
                name: data.name,
                nimNip: data.nim_nip,
                passwordHash: data.passwordHash,
                generalRole: (data.general_role as GeneralRole) ?? GeneralRole.student,
            },
        }),

    updateLastActive: (id: string) =>
        prisma.user.update({
            where: { id },
            data: { lastActive: new Date() },
        }),
};
