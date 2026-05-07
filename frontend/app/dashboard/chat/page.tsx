'use client';
import { useEffect, useRef, useState } from 'react';
import { useAuthStore } from '@/lib/store';
import { getConversations, deleteConversation } from '@/lib/api';

const BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3003';

interface Message { role: 'user' | 'assistant'; content: string }
interface Conversation { id: string; title: string; updatedAt: string }

export default function ChatPage() {
  const { accessToken } = useAuthStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConv, setActiveConv] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (accessToken) getConversations(accessToken).then(setConversations);
  }, [accessToken]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  async function loadMessages(convId: string) {
    setActiveConv(convId);
    const res = await fetch(`${BASE}/ai/conversations/${convId}/messages`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    const data = await res.json();
    setMessages(data.map((m: any) => ({ role: m.role, content: m.content })));
  }

  async function sendMessage() {
    if (!input.trim() || streaming) return;
    const text = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: text }]);
    setStreaming(true);

    const res = await fetch(`${BASE}/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${accessToken}` },
      body: JSON.stringify({ message: text, conversationId: activeConv }),
    });

    const reader = res.body!.getReader();
    const decoder = new TextDecoder();
    let assistantText = '';
    let newConvId = activeConv;

    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      const lines = decoder.decode(value).split('\n').filter((l) => l.startsWith('data: '));
      for (const line of lines) {
        try {
          const json = JSON.parse(line.slice(6));
          if (json.conversationId && !newConvId) {
            newConvId = json.conversationId;
            setActiveConv(json.conversationId);
          }
          if (json.text) {
            assistantText += json.text;
            setMessages((prev) => {
              const updated = [...prev];
              updated[updated.length - 1] = { role: 'assistant', content: assistantText };
              return updated;
            });
          }
        } catch {}
      }
    }
    setStreaming(false);
    if (accessToken) getConversations(accessToken).then(setConversations);
  }

  async function handleDelete(convId: string) {
    await deleteConversation(accessToken!, convId);
    setConversations((prev) => prev.filter((c) => c.id !== convId));
    if (activeConv === convId) { setActiveConv(null); setMessages([]); }
  }

  return (
    <div className="flex h-screen">
      <aside className="w-56 bg-gray-900 border-r border-gray-800 flex flex-col">
        <div className="p-3 border-b border-gray-800">
          <button onClick={() => { setActiveConv(null); setMessages([]); }}
            className="w-full bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium py-2 rounded-lg transition-colors">
            New chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {conversations.map((c) => (
            <div key={c.id}
              className={`group flex items-center justify-between px-2 py-1.5 rounded-lg cursor-pointer ${activeConv === c.id ? 'bg-gray-700' : 'hover:bg-gray-800'}`}
              onClick={() => loadMessages(c.id)}>
              <span className="text-xs text-gray-300 truncate flex-1">{c.title || 'Conversation'}</span>
              <button onClick={(e) => { e.stopPropagation(); handleDelete(c.id); }}
                className="hidden group-hover:block text-gray-600 hover:text-red-400 ml-1 text-xs">✕</button>
            </div>
          ))}
        </div>
      </aside>

      <div className="flex-1 flex flex-col">
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {messages.length === 0 && (
            <div className="text-center text-gray-600 mt-20">
              <p className="text-xl font-semibold text-gray-400">AI Assistant</p>
              <p className="text-sm mt-2">Powered by Claude. Ask anything.</p>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-2xl px-4 py-3 rounded-2xl text-sm whitespace-pre-wrap ${
                m.role === 'user' ? 'bg-violet-600 text-white' : 'bg-gray-800 text-gray-100'
              }`}>
                {m.content || (streaming && m.role === 'assistant' ? <span className="animate-pulse">▊</span> : '')}
              </div>
            </div>
          ))}
          <div ref={bottomRef} />
        </div>

        <div className="p-4 border-t border-gray-800">
          <div className="flex gap-2">
            <textarea
              className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-3 text-white text-sm resize-none focus:outline-none focus:border-violet-500"
              rows={2}
              placeholder="Message AI…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
            />
            <button onClick={sendMessage} disabled={streaming || !input.trim()}
              className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white px-5 rounded-xl font-medium transition-colors">
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
