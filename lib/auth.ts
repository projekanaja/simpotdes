import 'server-only';

import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { Role } from '@prisma/client';

const SESSION_COOKIE_NAME = 'simpotdes_session';
const SESSION_MAX_AGE = 60 * 60 * 24 * 7; // 7 hari

export interface AppSession {
  user: {
    id: string;
    name: string;
    email: string;
    role: Role;
  };
}

/**
 * Session helper ringan berbasis signed cookie.
 * Bisa diganti ke Auth.js / NextAuth tanpa mengubah call site utama.
 */
interface SessionPayload {
  userId: string;
  name: string;
  email: string;
  role: Role;
  expiresAt: number;
}

function getSessionSecret() {
  return process.env.NEXTAUTH_SECRET || 'simpotdes-dev-session-secret-change-me';
}

function encode(value: string) {
  return Buffer.from(value, 'utf-8').toString('base64url');
}

function decode(value: string) {
  return Buffer.from(value, 'base64url').toString('utf-8');
}

function signPayload(encodedPayload: string) {
  return createHmac('sha256', getSessionSecret()).update(encodedPayload).digest('base64url');
}

function serializeSession(payload: SessionPayload) {
  const encodedPayload = encode(JSON.stringify(payload));
  const signature = signPayload(encodedPayload);
  return `${encodedPayload}.${signature}`;
}

function parseSessionCookie(cookieValue: string): SessionPayload | null {
  const [encodedPayload, signature] = cookieValue.split('.');

  if (!encodedPayload || !signature) {
    return null;
  }

  const expectedSignature = signPayload(encodedPayload);
  if (signature.length !== expectedSignature.length) {
    return null;
  }

  const isValidSignature = timingSafeEqual(
    Buffer.from(signature, 'utf-8'),
    Buffer.from(expectedSignature, 'utf-8')
  );

  if (!isValidSignature) {
    return null;
  }

  const payload = JSON.parse(decode(encodedPayload)) as SessionPayload;

  if (!payload.expiresAt || payload.expiresAt < Date.now()) {
    return null;
  }

  return payload;
}

export async function createSession(user: {
  id: string;
  name?: string | null;
  email?: string | null;
  role: Role;
}) {
  const payload: SessionPayload = {
    userId: user.id,
    name: user.name?.trim() || 'Tanpa Nama',
    email: user.email || '',
    role: user.role,
    expiresAt: Date.now() + SESSION_MAX_AGE * 1000,
  };

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, serializeSession(payload), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });
}

export async function clearSession() {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getSession(): Promise<AppSession | null> {
  const cookieStore = await cookies();
  const cookieValue = cookieStore.get(SESSION_COOKIE_NAME)?.value;

  if (!cookieValue) {
    return null;
  }

  try {
    const payload = parseSessionCookie(cookieValue);

    if (!payload) {
      return null;
    }

    return {
      user: {
        id: payload.userId,
        name: payload.name,
        email: payload.email,
        role: payload.role,
      },
    };
  } catch {
    return null;
  }
}
