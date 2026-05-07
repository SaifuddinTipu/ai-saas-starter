'use client';
import { useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { createCheckout, createPortal } from '@/lib/api';

const PLANS = [
  { id: 'free', name: 'Free', price: '$0/mo', tokens: '50K tokens/mo', members: '3 members', priceId: null },
  { id: 'pro', name: 'Pro', price: '$49/mo', tokens: '500K tokens/mo', members: '20 members', priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_PRO },
  { id: 'enterprise', name: 'Enterprise', price: '$299/mo', tokens: '5M tokens/mo', members: 'Unlimited', priceId: process.env.NEXT_PUBLIC_STRIPE_PRICE_ENTERPRISE },
];

export default function BillingPage() {
  const { accessToken, organization } = useAuthStore();
  const [loading, setLoading] = useState('');
  const [message, setMessage] = useState('');

  async function upgrade(priceId: string | null | undefined, planId: string) {
    if (!accessToken) return;
    if (!priceId) { setMessage('Stripe not configured — add STRIPE_SECRET_KEY to enable billing.'); return; }
    setLoading(planId);
    const data = await createCheckout(accessToken, priceId);
    if (data.url) window.location.href = data.url;
    else setMessage(data.message ?? 'Billing unavailable');
    setLoading('');
  }

  async function openPortal() {
    if (!accessToken) return;
    setLoading('portal');
    const data = await createPortal(accessToken);
    if (data.url) window.location.href = data.url;
    else setMessage(data.message ?? 'Billing portal unavailable');
    setLoading('');
  }

  const currentPlan = organization?.plan ?? 'free';

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-white">Billing</h1>
        <button onClick={openPortal} disabled={loading === 'portal'}
          className="text-sm border border-gray-700 text-gray-300 hover:border-gray-500 px-4 py-2 rounded-lg transition-colors disabled:opacity-50">
          {loading === 'portal' ? 'Opening…' : 'Manage subscription'}
        </button>
      </div>
      {message && <div className="mb-4 bg-yellow-900/30 text-yellow-400 px-4 py-3 rounded-lg text-sm">{message}</div>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {PLANS.map((plan) => (
          <div key={plan.id} className={`bg-gray-900 rounded-xl border p-6 flex flex-col ${
            currentPlan === plan.id ? 'border-violet-500' : 'border-gray-800'
          }`}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-bold text-white">{plan.name}</h2>
              {currentPlan === plan.id && (
                <span className="text-xs bg-violet-900 text-violet-300 px-2 py-0.5 rounded-full">Current</span>
              )}
            </div>
            <div className="text-2xl font-bold text-white mb-4">{plan.price}</div>
            <ul className="text-sm text-gray-400 space-y-2 flex-1 mb-6">
              <li>{plan.tokens}</li>
              <li>{plan.members}</li>
            </ul>
            {currentPlan !== plan.id && plan.id !== 'free' && (
              <button onClick={() => upgrade(plan.priceId, plan.id)} disabled={loading === plan.id}
                className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-50 text-white text-sm font-medium py-2 rounded-lg transition-colors">
                {loading === plan.id ? 'Redirecting…' : `Upgrade to ${plan.name}`}
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
