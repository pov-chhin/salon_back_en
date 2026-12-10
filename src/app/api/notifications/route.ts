import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const [bookings, products] = await Promise.all([
    prisma.booking.findMany({ where: { status: 'PENDING' }, include: { customer: true, service: true }, orderBy: { createdAt: 'desc' }, take: 20 }),
    prisma.product.findMany({ where: { active: true }, orderBy: { stockQty: 'asc' } }),
  ]);
  const data = [
    ...bookings.map((row) => ({ id: row.id, type: 'BOOKING', title: 'Booking awaiting confirmation', message: `${row.customer.name} · ${row.service.name}`, createdAt: row.createdAt })),
    ...products.filter((row) => row.stockQty <= row.lowStockAt).map((row) => ({ id: row.id, type: 'LOW_STOCK', title: 'Low stock', message: `${row.name} · ${row.stockQty} remaining`, createdAt: row.createdAt })),
  ].sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  return NextResponse.json({ data });
}
