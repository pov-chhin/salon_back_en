import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const rows = await prisma.staff.findMany({ include: { _count: { select: { bookings: true } } }, orderBy: { name: 'asc' } });
  return NextResponse.json({ data: rows });
}

export async function POST(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const schema = z.object({ name: z.string().min(2), phone: z.string().optional(), active: z.boolean().default(true) });
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const row = await prisma.staff.create({ data: parsed.data });
  return NextResponse.json({ data: row }, { status: 201 });
}
