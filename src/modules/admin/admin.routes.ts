import { Router } from 'express';
import { adminController } from './admin.controller';
import { requireAuth } from '../../middleware/requireAuth';
import { requireRole } from '../../middleware/requireRole';
import { UserRole } from '@prisma/client';

const router = Router();

// All admin routes require SUPER_ADMIN role
router.use(requireAuth);
router.use(requireRole(UserRole.SUPER_ADMIN));

// Organization management
router.get('/organizations', adminController.getAllOrganizations);
router.post('/organizations', adminController.createOrganization);

// User management
router.get('/users', adminController.getAllUsers);
router.post('/users', adminController.createUser);

export default router;


