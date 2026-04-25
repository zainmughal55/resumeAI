import { Request, Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/authMiddleware';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiError } from '../utils/ApiError';
import { createCheckoutUrl, verifyWebhookSignature, getActiveSubscriptionByEmail, LSWebhookPayload } from '../services/paymentService';
import { User } from '../models/User';
import { Subscription } from '../models/Subscription';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export const PRICING_PLANS = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    currency: 'usd',
    interval: null,
    features: [
      '1 resume optimization / month',
      'ATS-optimized resume (PDF)',
      'Polished Google Docs-style resume (PDF)',
      'AI skill gap analysis',
      'ATS compatibility score',
    ],
  },
  {
    id: 'basic',
    name: 'Basic',
    price: 999,
    currency: 'usd',
    interval: 'month',
    features: [
      '10 resume optimizations / month',
      'ATS-optimized resume (PDF)',
      'Polished Google Docs-style resume (PDF)',
      'Advanced AI skill gap analysis',
      'ATS compatibility score',
      'Email support',
    ],
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 2499,
    currency: 'usd',
    interval: 'month',
    features: [
      'Unlimited resume optimizations',
      'ATS-optimized resume (PDF)',
      'Polished Google Docs-style resume (PDF)',
      'Priority AI processing',
      'Advanced skill gap analysis',
      'Priority support',
    ],
  },
];

export const getPlans = asyncHandler(async (_req: Request, res: Response) => {
  res.json({ success: true, data: { plans: PRICING_PLANS } });
});

const checkoutSchema = z.object({ plan: z.enum(['basic', 'pro']) });

export const createCheckout = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const { plan } = checkoutSchema.parse(req.body);

  const url = await createCheckoutUrl(
    plan,
    user._id.toString(),
    user.email,
    user.name,
    `${env.FRONTEND_URL}/dashboard?payment=success`
  );

  res.json({ success: true, data: { url } });
});

export const lemonSqueezyWebhook = asyncHandler(async (req: Request, res: Response) => {
  const signature = req.headers['x-signature'] as string | undefined;

  if (!signature) throw new ApiError(400, 'Missing X-Signature header.');

  const rawBody = req.body as Buffer;
  if (!verifyWebhookSignature(rawBody, signature)) {
    throw new ApiError(400, 'Webhook signature verification failed.');
  }

  const payload = JSON.parse(rawBody.toString()) as LSWebhookPayload;
  const { event_name, custom_data } = payload.meta;
  const { data } = payload;

  logger.info(`Lemon Squeezy webhook: ${event_name}`);

  if (event_name === 'subscription_created' || event_name === 'subscription_updated') {
    const userId = custom_data?.user_id;
    const plan   = custom_data?.plan as 'basic' | 'pro' | undefined;

    if (userId && plan && data.attributes.status === 'active') {
      await User.findByIdAndUpdate(userId, { plan, usageThisMonth: 0 });

      const renewsAt = data.attributes.renews_at ? new Date(data.attributes.renews_at) : undefined;

      await Subscription.findOneAndUpdate(
        { lsSubscriptionId: data.id },
        {
          userId,
          lsSubscriptionId: data.id,
          plan,
          status: 'active',
          currentPeriodEnd: renewsAt,
        },
        { upsert: true, new: true }
      );
    }
  }

  if (event_name === 'subscription_cancelled' || event_name === 'subscription_expired') {
    const userId = custom_data?.user_id;
    if (userId) {
      await User.findByIdAndUpdate(userId, { plan: 'free' });
      await Subscription.findOneAndUpdate(
        { lsSubscriptionId: data.id },
        { status: 'canceled' }
      );
    }
  }

  res.json({ received: true });
});

export const syncPlan = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = req.user!;
  const result = await getActiveSubscriptionByEmail(user.email);

  if (!result) {
    res.json({ success: true, data: { plan: user.plan, changed: false } });
    return;
  }

  if (result.plan !== user.plan) {
    await User.findByIdAndUpdate(user._id, { plan: result.plan, usageThisMonth: 0 });
    await Subscription.findOneAndUpdate(
      { lsSubscriptionId: result.lsSubscriptionId },
      {
        userId: user._id,
        lsSubscriptionId: result.lsSubscriptionId,
        plan: result.plan,
        status: 'active',
        currentPeriodEnd: result.renewsAt ?? undefined,
      },
      { upsert: true, new: true }
    );
    logger.info(`Plan synced for user ${user._id}: ${user.plan} → ${result.plan}`);
  }

  res.json({ success: true, data: { plan: result.plan, changed: result.plan !== user.plan } });
});

export const getSubscription = asyncHandler(async (req: AuthRequest, res: Response) => {
  const subscription = await Subscription.findOne({ userId: req.user!._id })
    .sort({ createdAt: -1 });
  res.json({ success: true, data: { subscription, currentPlan: req.user!.plan } });
});
