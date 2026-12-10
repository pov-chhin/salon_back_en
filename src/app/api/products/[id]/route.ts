import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/admin-auth';

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const denied = requireAdmin(req); if (denied) return denied;
  const { id } = await params;
  const parsed = z.object({ name: z.string().min(2).optional(), description: z.string().optional(), price: z.number().nonnegative().optional(), stockQty: z.number().int().nonnegative().optional(), lowStockAt: z.number().int().nonnegative().optional(), active: z.boolean().optional() }).safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  try { return NextResponse.json({ data: await prisma.product.update({ where: { id }, data: parsed.data }) }); }
  catch { return NextResponse.json({ error: 'Product not found' }, { status: 404 }); }
}
