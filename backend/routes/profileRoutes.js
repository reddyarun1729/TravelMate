import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { validateBody } from '../middleware/validate.js';
import { updateProfileSchema } from '../utils/schemas.js';
import { getMyProfile, updateMyProfile } from '../controllers/profileController.js';

const router = Router();
router.use(authenticate);

router.get('/', getMyProfile);
router.put('/', validateBody(updateProfileSchema), updateMyProfile);

export default router;
