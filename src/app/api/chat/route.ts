import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';

const ChatSchema = z.object({
  message: z.string().trim().min(1).max(4000),
  conversationId: z.string().max(120).optional(),
  locale: z.enum(['en', 'km']).default('en'),
  channel: z.enum(['flutter', 'web']).default('flutter'),
});

/**
 * Customer-support AI proxy. n8n owns the OpenAI call and conversation workflow.
 * Production TODO: add authenticated user identity, rate limiting, moderation,
 * persisted conversation history, and per-user authorization before enabling publicly.
 */
export async function POST(request: NextRequest) {
  const expected = process.env.INTERNAL_WEBHOOK_SECRET;
  const supplied = request.headers.get('x-internal-secret');
  if (!expected || supplied !== expected) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const parsed = ChatSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid chat request', details: parsed.error.flatten() }, { status: 400 });
  }

  const webhook = process.env.N8N_CHAT_WEBHOOK_URL;
  if (!webhook) {
    return NextResponse.json({ error: 'AI chat is not configured' }, { status: 503 });
  }

  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-internal-secret': expected,
      },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
      signal: AbortSignal.timeout(20000),
    });
    const data = await response.json().catch(() => ({ error: 'Invalid response from automation service' }));
    return NextResponse.json(data, { status: response.status });
  } catch {
    return NextResponse.json({ error: 'AI assistant is temporarily unavailable' }, { status: 502 });
  }
}
