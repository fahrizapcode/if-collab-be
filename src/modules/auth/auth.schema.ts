import { z } from 'zod';

export const registerSchema = z.object({
    name: z.string().min(2, 'Nama minimal 2 karakter').max(100),
    nim_nip: z.string().min(6, 'NIM/NIP minimal 6 karakter').max(20),
    password: z.string().min(6, 'Password minimal 6 karakter').max(100),
    general_role: z.enum(['student', 'admin']).optional().default('student'),
});

export const loginSchema = z.object({
    nim_nip: z.string().min(1, 'NIM/NIP wajib diisi'),
    password: z.string().min(1, 'Password wajib diisi'),
});

export type RegisterDto = z.infer<typeof registerSchema>;
export type LoginDto = z.infer<typeof loginSchema>;
