import { Router } from 'express';
import { protect } from '../middleware/authMiddleware';
import { getPlans, createCheckout, lemonSqueezyWebhook, syncPlan, getSubscription } from '../controllers/paymentController';

const router = Router();

// Public
router.get('/plans', getPlans);

// Lemon Squeezy webhook — raw body, verified by HMAC-SHA256 (no auth middleware)
router.post('/webhook', lemonSqueezyWebhook);

// Protected
router.use(protect);
router.post('/create-checkout', createCheckout);
router.post('/sync-plan', syncPlan);
router.get('/subscription', getSubscription);

export default router;
