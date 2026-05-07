export const PLAN_LIMITS = {
  free:       { aiTokensPerMonth: 50_000,    maxMembers: 3,        maxConversations: 10 },
  pro:        { aiTokensPerMonth: 500_000,   maxMembers: 20,       maxConversations: Infinity },
  enterprise: { aiTokensPerMonth: 5_000_000, maxMembers: Infinity, maxConversations: Infinity },
} as const;
