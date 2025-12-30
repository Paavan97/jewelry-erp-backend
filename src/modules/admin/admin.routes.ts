import { Router } from 'express';
import { adminController } from './admin.controller';
import { authMiddleware } from '../../middleware/authMiddleware';
import { requireAuth } from '../../middleware/requireAuth';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@prisma/client';

const router = Router();

// All admin routes require authentication and SUPER_ADMIN role
router.use(authMiddleware);
router.use(requireAuth);
router.use(requireRole(UserRole.SUPER_ADMIN));

// Organization management
router.get('/organizations', adminController.getAllOrganizations);
router.post('/organizations', adminController.createOrganization);
router.put('/organizations/:id', adminController.updateOrganization);
router.patch('/organizations/:id/status', adminController.toggleOrganizationStatus);

// User management
router.get('/users', adminController.getAllUsers);
router.post('/users', adminController.createUser);
router.put('/users/:id', adminController.updateUser);
router.patch('/users/:id/status', adminController.toggleUserStatus);
router.patch('/users/:id/password', adminController.resetUserPassword);

export default router;


