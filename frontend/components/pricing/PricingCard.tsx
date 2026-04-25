'use client';
import { Check } from 'lucide-react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn, formatPrice } from '@/lib/utils';
import type { PricingPlan } from '../../../shared/types';

interface PricingCardProps {
  plan: PricingPlan;
  isCurrentPlan?: boolean;
  onUpgrade?: (planId: string) => void;
}

const POPULAR_PLAN = 'basic';

export function PricingCard({ plan, isCurrentPlan, onUpgrade }: PricingCardProps) {
  const isPopular = plan.id === POPULAR_PLAN;

  return (
    <Card className={cn('relative flex flex-col', isPopular && 'border-primary shadow-lg scale-105')}>
      {isPopular && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2">
          <Badge className="bg-primary text-primary-foreground px-4">Most Popular</Badge>
        </div>
      )}
      <CardHeader className="pb-4">
        <CardTitle className="text-xl">{plan.name}</CardTitle>
        <CardDescription>
          <span className="text-3xl font-bold text-foreground">
            {plan.price === 0 ? 'Free' : formatPrice(plan.price)}
          </span>
          {plan.interval && <span className="text-muted-foreground text-sm"> / {plan.interval}</span>}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex-1">
        <ul className="space-y-2.5">
          {plan.features.map((feature) => (
            <li key={feature} className="flex items-start gap-2.5 text-sm">
              <Check className="h-4 w-4 text-green-500 shrink-0 mt-0.5" />
              {feature}
            </li>
          ))}
        </ul>
      </CardContent>
      <CardFooter>
        {isCurrentPlan ? (
          <Button variant="outline" className="w-full" disabled>Current Plan</Button>
        ) : plan.id === 'free' ? (
          <Button asChild variant="outline" className="w-full">
            <Link href="/register?plan=free">Get Started Free</Link>
          </Button>
        ) : onUpgrade ? (
          <Button className="w-full" onClick={() => onUpgrade(plan.id)} variant={isPopular ? 'default' : 'outline'}>
            Upgrade to {plan.name}
          </Button>
        ) : (
          <Button asChild className="w-full" variant={isPopular ? 'default' : 'outline'}>
            <Link href={`/register?plan=${plan.id}`}>Get {plan.name}</Link>
          </Button>
        )}
      </CardFooter>
    </Card>
  );
}
