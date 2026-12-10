import { randomBytes, scryptSync } from 'node:crypto';
import nextEnv from '@next/env';
import { PrismaClient } from '@prisma/client';

const { loadEnvConfig } = nextEnv;
loadEnvConfig(process.cwd());

const username = (process.env.ADMIN_USERNAME ?? 'admin').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
if (!password) throw new Error('Set ADMIN_PASSWORD in the process environment before running this script.');
if (!/^[a-z0-9._-]{3,32}$/.test(username)) throw new Error('Username must be 3 to 32 characters: letters, numbers, dot, underscore, or hyphen.');

const salt = randomBytes(16);
const hash = scryptSync(password, salt, 64);
const passwordHash = `scrypt$${salt.toString('base64url')}$${hash.toString('base64url')}`;
const prisma = new PrismaClient();
try {
  const user = await prisma.user.upsert({
    where: { username },
    update: { name: 'Admin', role: 'ADMIN', passwordHash },
    create: { name: 'Admin', username, role: 'ADMIN', passwordHash },
    select: { id: true, username: true, role: true },
  });
  console.log(`Admin account ready: ${user.username} (${user.role})`);
} finally {
  await prisma.$disconnect();
}
