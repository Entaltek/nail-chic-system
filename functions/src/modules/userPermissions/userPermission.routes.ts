import { Router } from 'express';
import * as controller from './userPermission.controller';
import { requireSuperAdmin, requireSelfOrSuperAdmin } from '../../middlewares/auth';

const router = Router();

router.get('/', requireSuperAdmin, controller.getAll);
router.get('/:userId', requireSelfOrSuperAdmin, controller.getByUser);
router.put('/:userId', requireSuperAdmin, controller.update);

export default router;
