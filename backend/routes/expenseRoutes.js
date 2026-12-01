import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { listAllMyExpenses } from '../controllers/expenseController.js';

const router = Router();
router.use(authenticate);
router.get('/', listAllMyExpenses);

export default router;
