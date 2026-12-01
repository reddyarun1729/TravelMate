import { Router } from 'express';
import { validateBody } from '../middleware/validate.js';
import { registerSchema } from '../utils/schemas.js';
import { registerUser } from '../controllers/authController.js';

const router = Router();

router.post('/register', validateBody(registerSchema), registerUser);

export default router;
