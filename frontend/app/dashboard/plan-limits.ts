export const PLAN_LIMITS = {
  free:       { aiTokensPerMonth: 50_000 },
  pro:        { aiTokensPerMonth: 500_000 },
  enterprise: { aiTokensPerMonth: Infinity },
} as const;
