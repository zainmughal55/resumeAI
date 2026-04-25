import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import { getProfile, updateProfile, deleteAccount } from '../controllers/userController';

const router = Router();

router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.delete('/account', deleteAccount);

export default router;
