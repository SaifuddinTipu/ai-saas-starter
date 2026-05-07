'use client';
import { useEffect, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { getMembers, removeMember } from '@/lib/api';

interface Member { userId: string; role: string; user: { name: string; email: string } }

export default function TeamPage() {
  const { accessToken } = useAuthStore();
  const [members, setMembers] = useState<Member[]>([]);

  useEffect(() => {
    if (accessToken) getMembers(accessToken).then(setMembers);
  }, [accessToken]);

  async function handleRemove(userId: string) {
    if (!accessToken) return;
    await removeMember(accessToken, userId);
    setMembers((prev) => prev.filter((m) => m.userId !== userId));
  }

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold text-white mb-6">Team</h1>
      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800">
              <th className="text-left px-6 py-3 text-gray-500 font-medium">Name</th>
              <th className="text-left px-6 py-3 text-gray-500 font-medium">Email</th>
              <th className="text-left px-6 py-3 text-gray-500 font-medium">Role</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.userId} className="border-b border-gray-800 last:border-0">
                <td className="px-6 py-3 text-white">{m.user?.name ?? '—'}</td>
                <td className="px-6 py-3 text-gray-400">{m.user?.email ?? '—'}</td>
                <td className="px-6 py-3">
                  <span className={`text-xs px-2 py-0.5 rounded-full ${
                    m.role === 'owner' ? 'bg-violet-900 text-violet-300' :
                    m.role === 'admin' ? 'bg-blue-900 text-blue-300' :
                    'bg-gray-800 text-gray-400'
                  }`}>{m.role}</span>
                </td>
                <td className="px-6 py-3 text-right">
                  {m.role !== 'owner' && (
                    <button onClick={() => handleRemove(m.userId)}
                      className="text-xs text-gray-600 hover:text-red-400 transition-colors">Remove</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {members.length === 0 && (
          <div className="text-center py-12 text-gray-600">No members found</div>
        )}
      </div>
    </div>
  );
}
