import { Router } from 'express';
import { activityLogsController } from './activity-logs.controller';
import { authMiddleware } from '../../middleware/authMiddleware';
import { requireAuth } from '../../middleware/requireAuth';

const router = Router();

// All activity log routes require authentication
router.use(authMiddleware);
router.use(requireAuth);

// Get activity logs
router.get('/', activityLogsController.getAllLogs);

export default router;


