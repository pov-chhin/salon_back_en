import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { notifyN8n } from '@/lib/automation';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const phone = req.nextUrl.searchParams.get('phone');
  if (!phone) { const denied = requireAdmin(req); if (denied) return denied; }
  const rows = await prisma.order.findMany({
    where: phone ? { customer: { phone } } : undefined,
    include: { customer: true, items: { include: { product: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ data: rows });
}

const schema = z.object({
  customerName: z.string().min(2),
  phone: z.string().min(6),
  items: z.array(z.object({ productId: z.string(), quantity: z.number().int().min(1).max(100) })).min(1),
  note: z.string().max(1000).optional(),
});

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const data = parsed.data;
  const customer = await prisma.user.upsert({
    where: { phone: data.phone }, update: { name: data.customerName },
    create: { name: data.customerName, phone: data.phone },
  });
  const ids = data.items.map(i => i.productId);
  const products = await prisma.product.findMany({ where: { id: { in: ids }, active: true } });
  if (products.length !== new Set(ids).size) return NextResponse.json({ error: 'One or more products are unavailable' }, { status: 400 });
  for (const item of data.items) {
    const p = products.find(x => x.id === item.productId)!;
    if (p.stockQty < item.quantity) return NextResponse.json({ error: `Insufficient stock for ${p.name}` }, { status: 409 });
  }
  const subtotal = data.items.reduce((sum, item) => {
    const p = products.find(x => x.id === item.productId)!;
    return sum + Number(p.price) * item.quantity;
  }, 0);
  const order = await prisma.$transaction(async tx => {
    const created = await tx.order.create({ data: {
      customerId: customer.id, subtotal, total: subtotal, note: data.note,
      items: { create: data.items.map(item => {
        const p = products.find(x => x.id === item.productId)!;
        return { productId: p.id, quantity: item.quantity, unitPrice: p.price };
      }) },
    }, include: { customer: true, items: { include: { product: true } } } });
    for (const item of data.items) {
      await tx.product.update({ where: { id: item.productId }, data: { stockQty: { decrement: item.quantity } } });
    }
    return created;
  });
  await notifyN8n(process.env.N8N_ORDER_WEBHOOK_URL, { event: 'order.created', order });
  return NextResponse.json({ data: order }, { status: 201 });
}
