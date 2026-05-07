const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';

export function apiFetch(path: string, opts: RequestInit = {}, token?: string | null) {
  return fetch(`${BASE}${path}`, {
    ...opts,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(opts.headers ?? {}),
    },
  });
}

export async function register(data: { name: string; email: string; password: string; organizationName: string }) {
  const res = await apiFetch('/auth/register', { method: 'POST', body: JSON.stringify(data) });
  if (!res.ok) throw new Error((await res.json()).message ?? 'Registration failed');
  return res.json();
}

export async function login(data: { email: string; password: string }) {
  const res = await apiFetch('/auth/login', { method: 'POST', body: JSON.stringify(data) });
  if (!res.ok) throw new Error((await res.json()).message ?? 'Login failed');
  return res.json();
}

export async function getUsage(token: string) {
  const res = await apiFetch('/usage/me', {}, token);
  if (!res.ok) return null;
  return res.json();
}

export async function getConversations(token: string) {
  const res = await apiFetch('/ai/conversations', {}, token);
  if (!res.ok) return [];
  return res.json();
}

export async function getMessages(token: string, convId: string) {
  const res = await apiFetch(`/ai/conversations/${convId}/messages`, {}, token);
  if (!res.ok) return [];
  return res.json();
}

export async function deleteConversation(token: string, convId: string) {
  return apiFetch(`/ai/conversations/${convId}`, { method: 'DELETE' }, token);
}

export async function getMembers(token: string) {
  const res = await apiFetch('/organizations/me/members', {}, token);
  if (!res.ok) return [];
  return res.json();
}

export async function removeMember(token: string, userId: string) {
  return apiFetch(`/organizations/me/members/${userId}`, { method: 'DELETE' }, token);
}

export async function createCheckout(token: string, priceId: string) {
  const res = await apiFetch('/billing/checkout', { method: 'POST', body: JSON.stringify({ priceId }) }, token);
  return res.json();
}

export async function createPortal(token: string) {
  const res = await apiFetch('/billing/portal', { method: 'POST', body: JSON.stringify({}) }, token);
  return res.json();
}
