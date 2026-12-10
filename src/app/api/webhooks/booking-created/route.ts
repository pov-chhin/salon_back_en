import { NextRequest, NextResponse } from 'next/server';
export async function POST(req: NextRequest) {
  if (req.headers.get('x-internal-secret') !== process.env.INTERNAL_WEBHOOK_SECRET) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ received: true, event: 'booking.created' });
}
