import { Request, Response } from 'express';
import { invitationsService } from './invitations.service';

export const invitationsController = {
    async getMyInvitations(req: Request, res: Response) {
        const invitations = await invitationsService.getMyInvitations((req as any).userId);
        res.json(invitations);
    },

    async respond(req: Request, res: Response) {
        const { invitationId } = req.params;
        const { status } = req.body;
        const result = await invitationsService.respondInvitation(invitationId as string, (req as any).userId, status);
        res.json(result);
    },

    async invite(req: Request, res: Response) {
        const { boardId } = req.params;
        const { userId, role } = req.body;
        const invitation = await invitationsService.sendInvitation(boardId as string, userId, role, (req as any).userId);
        res.status(201).json(invitation);
    },

    async getBoardPendingInvitations(req: Request, res: Response) {
        const { boardId } = req.params;
        const inviteeIds = await invitationsService.getBoardPendingInvitations(boardId as string);
        res.json(inviteeIds);
    },
};
