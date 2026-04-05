import { Response, NextFunction } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { invitationsService } from './invitations.service';

export const invitationsController = {
    async getMyInvitations(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const invitations = await invitationsService.getMyInvitations(req.userId!);
            res.json({ success: true, data: invitations });
        } catch (err) { next(err); }
    },

    async respond(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const { invitationId } = req.params;
            const { status } = req.body;
            const result = await invitationsService.respondInvitation(invitationId as string, req.userId!, status);
            res.json({ success: true, data: result });
        } catch (err) { next(err); }
    },

    async invite(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const { boardId } = req.params;
            const { userId, role } = req.body;
            const invitation = await invitationsService.sendInvitation(boardId as string, userId, role, req.userId!);
            res.status(201).json({ success: true, data: invitation });
        } catch (err) { next(err); }
    },

    async getBoardPendingInvitations(req: AuthRequest, res: Response, next: NextFunction) {
        try {
            const { boardId } = req.params;
            const inviteeIds = await invitationsService.getBoardPendingInvitations(boardId as string);
            res.json({ success: true, data: inviteeIds });
        } catch (err) { next(err); }
    },
};
