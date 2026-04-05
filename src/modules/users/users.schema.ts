import { z } from 'zod';

export const updateProfileSchema = z.object({
    name: z.string().min(2).max(100).optional(),
    old_password: z.string().optional(),
    new_password: z.string().min(8).max(100).optional(),
}).refine(
    (data) => {
        if (data.new_password && !data.old_password) return false;
        return true;
    },
    { message: 'Password lama wajib diisi jika ingin mengubah password', path: ['old_password'] },
);

export const searchUsersSchema = z.object({
    q: z.string().min(1, 'Query pencarian wajib diisi').optional(),
});

export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
