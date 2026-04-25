import { Router } from 'express';
import { register, login, logout, refreshAccessToken, getMe } from '../controllers/authController';
import { protect } from '../middleware/authMiddleware';
import { authLimiter } from '../middleware/rateLimiter';

const router = Router();

router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);
router.post('/logout', logout);
router.post('/refresh-token', refreshAccessToken);
router.get('/me', protect, getMe);

export default router;
