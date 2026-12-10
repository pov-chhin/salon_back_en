import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { prisma } from '@/lib/prisma';
import { createAdminToken, verifyPassword } from '@/lib/admin-auth';

const schema = z.object({ username: z.string().min(1).max(254), password: z.string().min(1).max(256) });

export async function POST(req: NextRequest) {
  const parsed = schema.safeParse(await req.json());
  if (!parsed.success) return NextResponse.json({ error: 'Enter your username and password' }, { status: 400 });
  try {
    const username = parsed.data.username.trim().toLowerCase();
    const user = await prisma.user.findFirst({ where: { OR: [{ username }, { email: username }] } });
    if (!user || user.role !== 'ADMIN' || !verifyPassword(parsed.data.password, user.passwordHash)) {
      return NextResponse.json({ error: 'Username or password is incorrect' }, { status: 401 });
    }
    return NextResponse.json({ data: { token: createAdminToken(user.id, user.username ?? user.email ?? username), username: user.username, expiresIn: 43200 } });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Admin login is not configured' }, { status: 503 });
  }
}
