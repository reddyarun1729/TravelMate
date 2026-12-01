import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  listMyInvitations,
  getInvitationByToken,
  acceptInvitation,
  rejectInvitation,
} from '../controllers/invitationController.js';

const router = Router();

router.use(authenticate);

router.get('/mine', listMyInvitations);
router.get('/token/:token', getInvitationByToken);
router.post('/token/:token/accept', acceptInvitation);
router.post('/token/:token/reject', rejectInvitation);
router.post('/:invitationId/accept', acceptInvitation);
router.post('/:invitationId/reject', rejectInvitation);

export default router;
