import { Router } from 'express';
import { invitationsController } from './invitations.controller';
import { authenticate } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { inviteMemberSchema, respondInvitationSchema } from './invitations.schema';

const router = Router();

// Apply auth to all invitation routes
router.use(authenticate);

// Get my invitations
router.get('/me', invitationsController.getMyInvitations);

// Invite a contributor to a board
router.post('/boards/:boardId', validate(inviteMemberSchema), invitationsController.invite);

// Get board pending invitations (invitee IDs only)
router.get('/boards/:boardId/pending', invitationsController.getBoardPendingInvitations);

// Accept or Reject an invitation
router.post('/:invitationId/respond', validate(respondInvitationSchema), invitationsController.respond);

export const invitationsRouter = router;
