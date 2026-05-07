'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { PLAN_LIMITS } from './plan-limits';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';

export default function DashboardPage() {
  const { accessToken, organization } = useAuthStore();
  const [usage, setUsage] = useState<any>(null);

  useEffect(() => {
    if (!accessToken) return;
    fetch(`${BASE}/usage/me`, { headers: { Authorization: `Bearer ${accessToken}` } })
      .then((r) => r.json()).then(setUsage).catch(() => {});
  }, [accessToken]);

  const plan = (organization?.plan ?? 'free') as keyof typeof PLAN_LIMITS;
  const limit = PLAN_LIMITS[plan]?.aiTokensPerMonth ?? 50000;
  const used = usage?.ai_tokens ?? 0;
  const pct = limit === Infinity ? 0 : Math.min(100, Math.round((used / limit) * 100));

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-white mb-6">Overview</h1>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
        <StatCard label="Plan" value={plan.charAt(0).toUpperCase() + plan.slice(1)} />
        <StatCard label="AI Tokens Used" value={used.toLocaleString()} />
        <StatCard label="Token Limit" value={limit === Infinity ? 'Unlimited' : limit.toLocaleString()} />
      </div>
      <div className="bg-gray-900 rounded-xl border border-gray-800 p-6">
        <div className="flex justify-between text-sm text-gray-400 mb-2">
          <span>Monthly AI token usage</span>
          <span>{pct}%</span>
        </div>
        <div className="h-3 bg-gray-800 rounded-full overflow-hidden">
          <div
            className={`h-full rounded-full transition-all ${pct > 80 ? 'bg-red-500' : 'bg-violet-500'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
        {pct > 80 && <p className="text-xs text-red-400 mt-2">Approaching limit — consider upgrading</p>}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-gray-900 rounded-xl border border-gray-800 p-5">
      <div className="text-sm text-gray-500">{label}</div>
      <div className="text-2xl font-bold text-white mt-1">{value}</div>
    </div>
  );
}
