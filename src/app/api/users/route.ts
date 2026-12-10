import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const rows = await prisma.user.findMany({
    select: { id: true, name: true, phone: true, email: true, role: true, createdAt: true, _count: { select: { bookings: true, orders: true } } },
    orderBy: { createdAt: 'desc' },
  });
  return NextResponse.json({ data: rows });
}
