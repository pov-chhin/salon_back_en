import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const rows = await prisma.payment.findMany({ orderBy: { createdAt: 'desc' } });
  return NextResponse.json({ data: rows });
}
