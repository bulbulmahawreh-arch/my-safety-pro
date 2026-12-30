import { NextResponse } from 'next/server';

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

  return NextResponse.json({ ok: true, id, status: 'Closed' });
}