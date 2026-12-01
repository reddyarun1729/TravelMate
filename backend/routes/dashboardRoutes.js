import { Router } from 'express';
import { authenticate } from '../middleware/auth.js';
import { getDashboardOverview } from '../controllers/dashboardController.js';

const router = Router();
router.use(authenticate);
router.get('/overview', getDashboardOverview);

export default router;
