import { NextResponse } from 'next/server';

const ALLOWED_TABLES = new Set([
  'safety_records',
  'clinic_logs',
  'workspace_tasks',
  'evacuation_plans',
  'drill_logs',
  'org_units',
  'records',
]);

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  const id = String(context?.params?.id ?? '').trim();
  if (!id || id.startsWith('demo-')) {
    return NextResponse.json({ error: 'Invalid or demo record id' }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  if (body?.status !== 'Closed') {
    return NextResponse.json({ error: 'Status must be Closed' }, { status: 400 });
  }

  const requestedTable = String(body?.table ?? '').trim();
  const envTable = String(process.env.SUPABASE_RECORDS_TABLE ?? '').trim();
  const table = ALLOWED_TABLES.has(requestedTable)
    ? requestedTable
    : ALLOWED_TABLES.has(envTable)
      ? envTable
      : 'safety_records';

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.NEXT_PUBLIC_SUPABASE_URL ||
    ''
  ).trim();
  const apiKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !apiKey) {
    return NextResponse.json(
      { error: 'Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY' },
      { status: 500 }
    );
  }

  const endpoint = `${supabaseUrl.replace(/\/+$/, '')}/rest/v1/${encodeURIComponent(table)}?id=eq.${encodeURIComponent(id)}`;
  const headers = {
    'Content-Type': 'application/json',
    apikey: apiKey,
    Authorization: `Bearer ${apiKey}`,
    Prefer: 'return=representation',
  };

  let res = await fetch(endpoint, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({
      status: 'Closed',
      closed_at: new Date().toISOString(),
    }),
  });

  let text = await res.text().catch(() => '');

  if (!res.ok && /closed_at/i.test(text)) {
    res = await fetch(endpoint, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ status: 'Closed' }),
    });
    text = await res.text().catch(() => '');
  }

  if (!res.ok) {
    return NextResponse.json(
      { error: text || `Supabase HTTP ${res.status}` },
      { status: res.status }
    );
  }

  let rows: unknown[] = [];
  try {
    const parsed = text ? JSON.parse(text) : [];
    rows = Array.isArray(parsed) ? parsed : [];
  } catch {
    rows = [];
  }

  if (rows.length === 0) {
    return NextResponse.json(
      { error: `Record not found in table "${table}"` },
      { status: 404 }
    );
  }

  return NextResponse.json({ ok: true, id, table, status: 'Closed', record: rows[0] });
}