import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { votePollSchema } from '../utils/schemas.js';
import { listAllMyPolls, voteOnPoll, closePoll } from '../controllers/pollController.js';

const router = Router();

router.use(authenticate);

router.get('/', listAllMyPolls);
router.post('/:id/vote', validateBody(votePollSchema), voteOnPoll);
router.post('/:id/close', closePoll);

export default router;
