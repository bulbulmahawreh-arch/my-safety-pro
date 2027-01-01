import { NextResponse } from 'next/server';
import type { SupportedLocale } from '@/lib/i18n';

const MAX_MESSAGE_LENGTH = 1500;

interface ChatRequestBody {
  message?: string;
  locale?: SupportedLocale;
  contextTab?: string;
  workspaceId?: string;
}

const LANGUAGE_NAMES: Record<SupportedLocale, string> = {
  ar: 'Arabic',
  en: 'English',
  fr: 'French',
  hi: 'Hindi',
  la: 'Latin',
  zh: 'Simplified Chinese',
};

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as ChatRequestBody;
    const message = body.message?.trim() ?? '';
    const locale: SupportedLocale = body.locale && body.locale in LANGUAGE_NAMES ? body.locale : 'ar';
    const contextTab = body.contextTab?.trim() || 'general';
    const workspaceId = body.workspaceId?.trim() || 'default';

    if (!message) {
      return NextResponse.json({ error: 'Message is required.' }, { status: 400 });
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      return NextResponse.json({ error: 'Message is too long.' }, { status: 400 });
    }

    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      return NextResponse.json(
        { error: 'AI provider key is not configured on the server.' },
        { status: 500 }
      );
    }

    const systemPrompt = [
      'You are the Smart Safety Assistant inside My Safety Pro (HSE & Workplace Clinic platform).',
      `Always respond clearly in ${LANGUAGE_NAMES[locale]}.`,
      `Active workspace: ${workspaceId}. Active module: ${contextTab}.`,
      'Focus on occupational health, safety inspections, PTW, fire systems, fleet safety, PPE, emergency drills, and FEFO clinic notes.',
      'Be concise, practical, and audit-ready. Never replace certified medical diagnosis or physical inspection decisions.',
    ].join(' ');

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.3,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: message },
        ],
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Upstream AI request failed.' }, { status: 502 });
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const reply = data.choices?.[0]?.message?.content?.trim() || '';

    return NextResponse.json({ reply, locale, contextTab });
  } catch {
    return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
  }
}