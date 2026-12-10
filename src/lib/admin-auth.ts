import { createHmac, scryptSync, timingSafeEqual } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

const tokenLifetimeSeconds = 60 * 60 * 12;

function secret() {
  const value = process.env.AUTH_SESSION_SECRET;
  if (!value || value.length < 32 || value === 'replace-with-a-long-random-secret') throw new Error('Set AUTH_SESSION_SECRET to a unique random value of at least 32 characters');
  return value;
}

export function verifyPassword(password: string, storedHash: string | null) {
  if (!storedHash) return false;
  const [algorithm, salt, hash] = storedHash.split('$');
  if (algorithm !== 'scrypt' || !salt || !hash) return false;
  try {
    const expected = Buffer.from(hash, 'base64url');
    const actual = scryptSync(password, Buffer.from(salt, 'base64url'), expected.length);
    return expected.length === actual.length && timingSafeEqual(expected, actual);
  } catch { return false; }
}

export function createAdminToken(userId: string, username: string) {
  const payload = Buffer.from(JSON.stringify({ sub: userId, username, role: 'ADMIN', exp: Math.floor(Date.now() / 1000) + tokenLifetimeSeconds })).toString('base64url');
  const signature = createHmac('sha256', secret()).update(payload).digest('base64url');
  return `${payload}.${signature}`;
}

export function isAdminTokenValid(token: string | null) {
  if (!token) return false;
  try {
    const [payload, suppliedSignature, ...rest] = token.split('.');
    if (!payload || !suppliedSignature || rest.length) return false;
    const expected = createHmac('sha256', secret()).update(payload).digest();
    const supplied = Buffer.from(suppliedSignature, 'base64url');
    if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) return false;
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { role?: string; exp?: number };
    return decoded.role === 'ADMIN' && typeof decoded.exp === 'number' && decoded.exp > Math.floor(Date.now() / 1000);
  } catch { return false; }
}

export function requireAdmin(req: NextRequest) {
  const authorization = req.headers.get('authorization') ?? '';
  const token = authorization.match(/^Bearer\s+(.+)$/i)?.[1] ?? null;
  if (isAdminTokenValid(token)) return null;
  return NextResponse.json({ error: 'Admin sign-in required' }, { status: 401 });
}
