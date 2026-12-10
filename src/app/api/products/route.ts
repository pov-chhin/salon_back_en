import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { requireAdmin } from '@/lib/admin-auth';

export async function GET(req: NextRequest) {
  const all = req.nextUrl.searchParams.get('all') === 'true';
  if (all) { const denied = requireAdmin(req); if (denied) return denied; }
  const products = await prisma.product.findMany({ where: all ? undefined : { active: true }, include: { category: true }, orderBy: { name: 'asc' } });
  return NextResponse.json({ data: products });
}

const productSchema = z.object({ name: z.string().min(2), description: z.string().optional(), price: z.number().nonnegative(), stockQty: z.number().int().nonnegative().default(0), lowStockAt: z.number().int().nonnegative().default(5), imageUrl: z.string().url().optional().or(z.literal('')), active: z.boolean().default(true) });
export async function POST(req: NextRequest) {
  const denied = requireAdmin(req); if (denied) return denied;
  const parsed = productSchema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  const row = await prisma.product.create({ data: parsed.data });
  return NextResponse.json({ data: row }, { status: 201 });
}
