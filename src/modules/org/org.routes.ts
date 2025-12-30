import { Router } from 'express';
import { orgController } from './org.controller';
import { authMiddleware } from '../../middleware/authMiddleware';

const router = Router();

// All organization routes require authentication
router.use(authMiddleware);

// Organization configuration routes (must be before /:id route)
router.get('/config', orgController.getOrgConfig);
router.put('/config', orgController.updateOrgConfig);

router.post('/', orgController.create);
router.get('/', orgController.getAll);
router.get('/:id', orgController.getById);
router.put('/:id', orgController.update);
router.delete('/:id', orgController.delete);

export default router;



