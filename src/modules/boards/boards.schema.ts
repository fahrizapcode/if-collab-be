import { z } from 'zod';

export const createBoardSchema = z.object({
    title: z.string().min(1, 'Judul wajib diisi').max(100),
    description: z.string().max(500).optional(),
    deadline: z.string().datetime().optional(),
    statuses: z
        .array(z.string().min(1))
        .min(2, 'Minimal 2 status')
        .max(10, 'Maksimal 10 status')
        .default(['Backlog', 'Todo', 'Doing', 'Done']),
});

export const updateBoardSchema = z.object({
    title: z.string().min(1).max(100).optional(),
    description: z.string().max(500).optional(),
    deadline: z.string().datetime().nullable().optional(),
});

export const createColumnSchema = z.object({
    title: z.string().min(1, 'Judul kolom wajib diisi').max(50),
});

export const updateColumnSchema = z.object({
    title: z.string().min(1).max(50).optional(),
    order: z.number().int().min(0).optional(),
});

export const reorderColumnsSchema = z.object({
    columnIds: z.array(z.string()).min(1),
});

export const createTaskSchema = z.object({
    title: z.string().min(1, 'Judul task wajib diisi').max(200),
    description: z.string().optional(),
    priority: z.enum(['low', 'medium', 'high']).default('medium'),
    tags: z.array(z.string()).optional().default([]),
    deadline: z.string().datetime().optional(),
    columnId: z.string().min(1, 'Column ID wajib'),
    assigneeIds: z.array(z.string()).optional().default([]),
});

export const updateTaskSchema = z.object({
    title: z.string().min(1).max(200).optional(),
    description: z.string().optional(),
    priority: z.enum(['low', 'medium', 'high']).optional(),
    tags: z.array(z.string()).optional(),
    deadline: z.string().datetime().nullable().optional(),
    assigneeIds: z.array(z.string()).optional(),
});

export const moveTaskSchema = z.object({
    fromColumnId: z.string().min(1),
    toColumnId: z.string().min(1),
    toIndex: z.number().int().min(0).optional(),
});

export const addMemberSchema = z.object({
    userId: z.string().min(1, 'User ID wajib diisi'),
    role: z.enum(['leader', 'manager', 'member', 'observer']).default('member'),
});

export const updateMemberRoleSchema = z.object({
    role: z.enum(['leader', 'manager', 'member', 'observer']),
});

export type CreateBoardDto = z.infer<typeof createBoardSchema>;
export type UpdateBoardDto = z.infer<typeof updateBoardSchema>;
export type CreateTaskDto = z.infer<typeof createTaskSchema>;
export type UpdateTaskDto = z.infer<typeof updateTaskSchema>;
export type AddMemberDto = z.infer<typeof addMemberSchema>;
