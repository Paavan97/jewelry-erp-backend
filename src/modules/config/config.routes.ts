import { Router } from 'express';
import { configController } from './config.controller';
import { authMiddleware } from '../../middleware/authMiddleware';
import { requireAuth } from '../../middleware/requireAuth';

const router = Router();

// All config routes require authentication
router.use(authMiddleware);
router.use(requireAuth);

// General configuration routes
router.get('/general', configController.getGeneralConfig);
router.put('/general', configController.updateGeneralConfig);

// Tax configuration routes
router.get('/tax', configController.getTaxConfig);
router.put('/tax', configController.updateTaxConfig);

// Invoice configuration routes
router.get('/invoice', configController.getInvoiceConfig);
router.put('/invoice', configController.updateInvoiceConfig);

// Numbering configuration routes
router.get('/numbering', configController.getNumberingConfig);
router.put('/numbering', configController.updateNumberingConfig);

// Finance configuration routes
router.get('/finance', configController.getFinanceConfig);
router.put('/finance', configController.updateFinanceConfig);

// Feature configuration routes
router.get('/feature', configController.getFeatureConfig);
router.put('/feature', configController.updateFeatureConfig);

export default router;

