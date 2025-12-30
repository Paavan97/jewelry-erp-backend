import { Router } from 'express';
import { orgUsersController } from './org-users.controller';
import { requireAuth } from '../../middleware/requireAuth';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@prisma/client';

const router = Router();

// All routes require ORG_ADMIN role
router.use(requireAuth);
router.use(requireRole(UserRole.ORG_ADMIN));

router.get('/users', orgUsersController.getAllUsers);
router.post('/users', orgUsersController.createUser);
router.put('/users/:id', orgUsersController.updateUser);
router.patch('/users/:id/status', orgUsersController.toggleUserStatus);
router.patch('/users/:id/password', orgUsersController.resetUserPassword);

export default router;


