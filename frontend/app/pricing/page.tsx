'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { FileText, ArrowLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { PricingCard } from '@/components/pricing/PricingCard';
import { useAuthStore } from '@/stores/authStore';
import { useToast } from '@/hooks/use-toast';
import api from '@/lib/api';
import type { PricingPlan } from '../../../shared/types';

const STATIC_PLANS: PricingPlan[] = [
  {
    id: 'free', name: 'Free', price: 0, currency: 'usd', interval: null,
    features: ['1 resume optimization / month', 'ATS-optimized resume (PDF)', 'Polished Google Docs-style resume (PDF)', 'AI skill gap analysis', 'ATS compatibility score'],
  },
  {
    id: 'basic', name: 'Basic', price: 999, currency: 'usd', interval: 'month',
    features: ['10 resume optimizations / month', 'ATS-optimized resume (PDF)', 'Polished Google Docs-style resume (PDF)', 'Advanced AI skill gap analysis', 'ATS compatibility score', 'Email support'],
  },
  {
    id: 'pro', name: 'Pro', price: 2499, currency: 'usd', interval: 'month',
    features: ['Unlimited resume optimizations', 'ATS-optimized resume (PDF)', 'Polished Google Docs-style resume (PDF)', 'Priority AI processing', 'Advanced skill gap analysis', 'Priority support'],
  },
];

export default function PricingPage() {
  const { user } = useAuthStore();
  const { toast } = useToast();
  const [plans] = useState<PricingPlan[]>(STATIC_PLANS);

  const handleUpgrade = async (planId: string) => {
    if (!user) {
      window.location.href = `/register?plan=${planId}`;
      return;
    }
    try {
      const res = await api.post<{ data: { url: string } }>('/payment/create-checkout', { plan: planId });
      window.location.href = res.data.data.url;
    } catch (err: any) {
      toast({
        variant: 'destructive',
        title: 'Could not start checkout',
        description: err?.response?.data?.message ?? 'Please try again.',
      });
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <Link href="/" className="flex items-center gap-2 font-bold text-lg text-primary">
            <FileText className="h-5 w-5" />
            ResumeAI
          </Link>
          <div className="flex items-center gap-2">
            {user ? (
              <Link href="/dashboard"><Button size="sm">Dashboard</Button></Link>
            ) : (
              <>
                <Link href="/login"><Button variant="ghost" size="sm">Sign In</Button></Link>
                <Link href="/register"><Button size="sm">Get Started</Button></Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 container px-4 py-16 md:px-6">
        <div className="text-center space-y-4 mb-14">
          <h1 className="text-4xl font-extrabold tracking-tight">Simple, transparent pricing</h1>
          <p className="text-xl text-muted-foreground max-w-xl mx-auto">
            Start free. Upgrade when you need more optimizations. Cancel anytime.
          </p>
        </div>

        <div className="grid gap-8 md:grid-cols-3 max-w-5xl mx-auto items-center">
          {plans.map((plan) => (
            <PricingCard
              key={plan.id}
              plan={plan}
              isCurrentPlan={user?.plan === plan.id}
              onUpgrade={plan.id !== 'free' ? handleUpgrade : undefined}
            />
          ))}
        </div>

        <p className="text-center text-sm text-muted-foreground mt-10">
          All plans include both PDF types. Billing is monthly. Cancel anytime from your account settings.
        </p>
      </main>
    </div>
  );
}
