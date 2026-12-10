import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { notifyN8n } from '@/lib/automation';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const phone = req.nextUrl.searchParams.get('phone');
  if (!phone) { const denied = requireAdmin(req); if (denied) return denied; }
  const rows = await prisma.booking.findMany({
    where: phone ? { customer: { phone } } : undefined,
    include: { customer: true, service: true, staff: true },
    orderBy: { startAt: 'desc' },
  });
  return NextResponse.json({ data: rows });
}

const schema = z.object({
  customerName: z.string().min(2),
  phone: z.string().min(6),
  serviceId: z.string(),
  startAt: z.string().datetime(),
  staffId: z.string().optional(),
  note: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const service = await prisma.service.findUnique({ where: { id: data.serviceId } });
  if (!service || !service.active) return NextResponse.json({ error: 'Service not found' }, { status: 404 });
  const customer = await prisma.user.upsert({
    where: { phone: data.phone },
    update: { name: data.customerName },
    create: { name: data.customerName, phone: data.phone },
  });
  const startAt = new Date(data.startAt);
  const endAt = new Date(startAt.getTime() + service.durationMin * 60000);
  // Starter overlap check. Use a serializable transaction/slot-locking strategy before production.
  const conflict = await prisma.booking.findFirst({
    where: { staffId: data.staffId ?? null, status: { in: ['PENDING', 'CONFIRMED'] },
      startAt: { lt: endAt }, endAt: { gt: startAt } },
  });
  if (conflict) return NextResponse.json({ error: 'This time is no longer available' }, { status: 409 });
  const booking = await prisma.booking.create({ data: {
    customerId: customer.id, serviceId: service.id, staffId: data.staffId,
    startAt, endAt, note: data.note,
  }, include: { customer: true, service: true, staff: true } });
  await notifyN8n(process.env.N8N_BOOKING_WEBHOOK_URL, { event: 'booking.created', booking });
  return NextResponse.json({ data: booking }, { status: 201 });
}
