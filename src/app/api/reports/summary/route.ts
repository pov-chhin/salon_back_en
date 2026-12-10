import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const fromParam = req.nextUrl.searchParams.get('from');
  const toParam = req.nextUrl.searchParams.get('to');
  const from = fromParam ? new Date(fromParam) : new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const to = toParam ? new Date(toParam) : new Date();
  if (Number.isNaN(from.getTime()) || Number.isNaN(to.getTime()) || from > to) {
    return NextResponse.json({ error: 'Invalid date range' }, { status: 400 });
  }

  const [bookings, orders, products, services] = await Promise.all([
    prisma.booking.count({ where: { createdAt: { gte: from, lte: to } } }),
    prisma.order.aggregate({ where: { createdAt: { gte: from, lte: to }, status: { in: ['PAID', 'FULFILLED'] } }, _sum: { total: true }, _count: true }),
    prisma.product.count({ where: { active: true } }),
    prisma.service.count({ where: { active: true } }),
  ]);

  return NextResponse.json({
    data: {
      period: { from: from.toISOString(), to: to.toISOString() },
      bookings,
      paidOrders: orders._count,
      productRevenue: Number(orders._sum.total ?? 0),
      activeProducts: products,
      activeServices: services,
    },
  });
}
