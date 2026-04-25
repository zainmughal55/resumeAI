export const PLAN_LIMITS = {
  free:  { optimizationsPerMonth: 1  },
  basic: { optimizationsPerMonth: 10 },
  pro:   { optimizationsPerMonth: Infinity },
} as const;

export type PlanId = keyof typeof PLAN_LIMITS;

export const PLAN_DISPLAY = {
  free:  { label: 'Free',  color: 'bg-gray-100 text-gray-700'  },
  basic: { label: 'Basic', color: 'bg-blue-100 text-blue-700'  },
  pro:   { label: 'Pro',   color: 'bg-violet-100 text-violet-700' },
} as const;
