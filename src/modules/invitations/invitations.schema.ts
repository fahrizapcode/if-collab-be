import { z } from 'zod';

export const inviteMemberSchema = z.object({
    userId: z.string().uuid(),
    role: z.enum(['manager', 'member', 'observer']).default('member'),
});

export type InviteMemberDto = z.infer<typeof inviteMemberSchema>;

export const respondInvitationSchema = z.object({
    status: z.enum(['accepted', 'rejected']),
});

export type RespondInvitationDto = z.infer<typeof respondInvitationSchema>;
