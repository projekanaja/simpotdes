'use server';

import { redirect } from 'next/navigation';
import { Role } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/db';
import { createSession, clearSession } from '@/lib/auth';
import { hashPassword, verifyPassword } from '@/lib/password';

const DEFAULT_ADMIN = {
  email: 'admin@simpotdes.ntb.prov.go.id',
  name: 'Admin SIMPOTDES',
  password: 'admin123',
  role: Role.ADMIN,
};

const loginSchema = z.object({
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(1, 'Password wajib diisi'),
});

async function ensureBootstrapAdmin() {
  const adminCount = await prisma.user.count({
    where: { role: Role.ADMIN },
  });

  if (adminCount > 0) return;

  await prisma.user.upsert({
    where: { email: DEFAULT_ADMIN.email },
    update: {
      name: DEFAULT_ADMIN.name,
      role: DEFAULT_ADMIN.role,
      password: hashPassword(DEFAULT_ADMIN.password),
    },
    create: {
      email: DEFAULT_ADMIN.email,
      name: DEFAULT_ADMIN.name,
      role: DEFAULT_ADMIN.role,
      password: hashPassword(DEFAULT_ADMIN.password),
    },
  });
}

export async function loginUser(input: unknown) {
  try {
    const parsed = loginSchema.parse(input);
    await ensureBootstrapAdmin();

    const email = parsed.email.toLowerCase();

    const user = await prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        name: true,
        email: true,
        password: true,
        role: true,
      },
    });

    if (!user || !user.password || !verifyPassword(parsed.password, user.password)) {
      return {
        success: false as const,
        error: 'Email atau password salah',
      };
    }

    await createSession(user);

    return {
      success: true as const,
      data: {
        role: user.role,
      },
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false as const,
        error: error.issues[0]?.message ?? 'Input login tidak valid',
      };
    }

    console.error('Error logging in:', error);
    return {
      success: false as const,
      error: 'Terjadi kesalahan saat login',
    };
  }
}

export async function logoutUser() {
  await clearSession();
  redirect('/login');
}
