import { Router } from 'express';
import { authController } from './auth.controller';
import { authMiddleware } from '../../middleware/authMiddleware';

const router = Router();

router.post('/login', authController.login);
router.get('/me', authMiddleware, authController.getMe);

export default router;

