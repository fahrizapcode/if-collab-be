import { Router } from 'express';
import { adminController } from './admin.controller';
import { authenticate, requireAdmin } from '../../middleware/auth';

const router = Router();

// All routes here require admin role
router.use(authenticate, requireAdmin);

router.get('/stats', adminController.getStats);
router.get('/monthly-stats', adminController.getMonthlyStats);
router.get('/users', adminController.getAllUsers);
router.post('/users', adminController.createUser);
router.patch('/users/:id', adminController.updateUser);
router.delete('/users/:id', adminController.deleteUser);

router.get('/boards', adminController.getAllBoards);
router.delete('/boards/:id', adminController.deleteBoard);

export const adminRouter = router;
