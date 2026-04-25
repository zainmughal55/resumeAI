import nodeFetch from 'node-fetch';
import crypto from 'crypto';
import { env } from '../config/env';

const LS_API = 'https://api.lemonsqueezy.com/v1';

function lsHeaders() {
  return {
    Authorization: `Bearer ${env.LEMONSQUEEZY_API_KEY}`,
    Accept: 'application/vnd.api+json',
    'Content-Type': 'application/vnd.api+json',
  };
}

export const PLAN_VARIANT_IDS: Record<'basic' | 'pro', string> = {
  basic: env.LEMONSQUEEZY_BASIC_VARIANT_ID,
  pro:   env.LEMONSQUEEZY_PRO_VARIANT_ID,
};

export async function createCheckoutUrl(
  plan: 'basic' | 'pro',
  userId: string,
  customerEmail: string,
  customerName: string,
  successUrl: string
): Promise<string> {
  const variantId = PLAN_VARIANT_IDS[plan];
  const isTest = env.NODE_ENV !== 'production';

  const body = {
    data: {
      type: 'checkouts',
      attributes: {
        checkout_data: {
          email: customerEmail,
          name:  customerName,
          custom: { user_id: userId, plan },
        },
        product_options: {
          redirect_url: successUrl,
        },
        test_mode: isTest,
        expires_at: null,
      },
      relationships: {
        store:   { data: { type: 'stores',   id: env.LEMONSQUEEZY_STORE_ID } },
        variant: { data: { type: 'variants', id: variantId } },
      },
    },
  };

  const res = await nodeFetch(`${LS_API}/checkouts`, {
    method: 'POST',
    headers: lsHeaders(),
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Lemon Squeezy checkout creation failed (${res.status}): ${errText}`);
  }

  const json = (await res.json()) as { data: { attributes: { url: string } } };
  return json.data.attributes.url;
}

export function verifyWebhookSignature(rawBody: Buffer, signature: string): boolean {
  const hmac   = crypto.createHmac('sha256', env.LEMONSQUEEZY_WEBHOOK_SECRET);
  const digest = hmac.update(rawBody).digest('hex');
  try {
    return crypto.timingSafeEqual(Buffer.from(digest, 'utf8'), Buffer.from(signature, 'utf8'));
  } catch {
    return false;
  }
}

// Lemon Squeezy webhook event type helpers
export interface LSWebhookPayload {
  meta: {
    event_name: string;
    custom_data?: { user_id?: string; plan?: string };
  };
  data: {
    id: string;
    attributes: {
      status: string;
      variant_id: number;
      user_email: string;
      renews_at: string | null;
      ends_at: string | null;
      cancelled: boolean;
      test_mode: boolean;
    };
  };
}
