'use client';

import { useState } from 'react';
import { useLocale } from "@/lib/i18n/context";
import {
  AI_CHAT_STRINGS,
  SUPPORTED_LOCALES,
  getLocaleDir,
  type SupportedLocale,
} from '@/lib/i18n';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface SafetyAiChatDrawerProps {
  workspaceId: string;
  contextTab?: string;
  initialLocale?: SupportedLocale;
}

export function SafetyAiChatDrawer({
  workspaceId,
  contextTab = 'inspections',
  initialLocale = 'ar',
}: SafetyAiChatDrawerProps) {
  const [locale, setLocale] = useState<SupportedLocale>(initialLocale);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);

  const t = AI_CHAT_STRINGS[locale];
  const dir = getLocaleDir(locale);

  async function handleSend() {
    const trimmed = input.trim();
    if (!trimmed || loading) return;

    setMessages((prev) => [...prev, { role: 'user', content: trimmed }]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          locale,
          contextTab,
          workspaceId,
        }),
      });
      const data = (await res.json()) as { reply?: string; error?: string };
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.reply || data.error || t.error },
      ]);
    } catch {
      setMessages((prev) => [...prev, { role: 'assistant', content: t.error }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div dir={dir} className="rounded-lg border bg-white p-4 shadow-sm space-y-3">
      <div className="flex items-center justify-between gap-2 border-b pb-2">
        <h3 className="font-semibold text-sm">{t.title}</h3>
        <select
          value={locale}
          onChange={(e) => setLocale(e.target.value as SupportedLocale)}
          className="rounded border px-2 py-1 text-xs"
          aria-label="Language"
        >
          {SUPPORTED_LOCALES.map((loc) => (
            <option key={loc.code} value={loc.code}>
              {loc.label}
            </option>
          ))}
        </select>
      </div>

      <div className="max-h-72 overflow-y-auto space-y-2 text-sm">
        {messages.map((m, idx) => (
          <div
            key={idx}
            className={
              m.role === 'user'
                ? 'rounded bg-slate-100 p-2 text-slate-900'
                : 'rounded bg-emerald-50 p-2 text-emerald-950'
            }
          >
            {m.content}
          </div>
        ))}
        {loading && <div className="text-xs text-slate-500">{t.thinking}</div>}
      </div>

      <div className="flex gap-2">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && void handleSend()}
          placeholder={t.placeholder}
          className="flex-1 rounded border px-3 py-1.5 text-sm"
        />
        <button
          type="button"
          onClick={() => void handleSend()}
          disabled={loading}
          className="rounded bg-slate-900 px-3 py-1.5 text-sm text-white disabled:opacity-50"
        >
          {t.send}
        </button>
      </div>

      <p className="text-[11px] text-slate-500">{t.disclaimer}</p>
    </div>
  );
}