'use server';

import { revalidatePath } from 'next/cache';
import { Role } from '@prisma/client';
import { z } from 'zod';
import prisma from '@/lib/db';
import { getSession } from '@/lib/auth';
import { hashPassword } from '@/lib/password';

const createUserSchema = z.object({
  name: z.string().trim().min(2, 'Nama minimal 2 karakter'),
  email: z.string().trim().email('Format email tidak valid'),
  password: z.string().min(8, 'Password minimal 8 karakter'),
  role: z.nativeEnum(Role),
});

const updateRoleSchema = z.object({
  userId: z.string().min(1),
  role: z.nativeEnum(Role),
});

const deleteUserSchema = z.object({
  userId: z.string().min(1),
});

async function requireAdminAccess() {
  const session = await getSession();

  if (!session || session.user.role !== Role.ADMIN) {
    return {
      success: false as const,
      error: 'Anda tidak memiliki akses untuk mengelola pengguna',
    };
  }

  return {
    success: true as const,
    session,
  };
}

async function countAdmins() {
  return prisma.user.count({
    where: { role: Role.ADMIN },
  });
}

export async function getUsers(search?: string) {
  const access = await requireAdminAccess();
  if (!access.success) return access;

  try {
    const keyword = search?.trim();

    const users = await prisma.user.findMany({
      where: keyword
        ? {
            OR: [
              { name: { contains: keyword, mode: 'insensitive' } },
              { email: { contains: keyword, mode: 'insensitive' } },
            ],
          }
        : undefined,
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
      orderBy: [
        { role: 'asc' },
        { createdAt: 'desc' },
      ],
    });

    return {
      success: true as const,
      data: users,
    };
  } catch (error) {
    console.error('Error fetching users:', error);
    return {
      success: false as const,
      error: 'Gagal mengambil data pengguna',
    };
  }
}

export async function createUser(input: unknown) {
  const access = await requireAdminAccess();
  if (!access.success) return access;

  try {
    const parsed = createUserSchema.parse(input);
    const email = parsed.email.trim().toLowerCase();

    const existingUser = await prisma.user.findUnique({
      where: { email },
      select: { id: true },
    });

    if (existingUser) {
      return {
        success: false as const,
        error: 'Email pengguna sudah terdaftar',
      };
    }

    const user = await prisma.user.create({
      data: {
        name: parsed.name.trim(),
        email,
        password: hashPassword(parsed.password),
        role: parsed.role,
      },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    revalidatePath('/admin/users');

    return {
      success: true as const,
      data: user,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false as const,
        error: error.issues[0]?.message ?? 'Input pengguna tidak valid',
      };
    }

    console.error('Error creating user:', error);
    return {
      success: false as const,
      error: 'Gagal menambahkan pengguna',
    };
  }
}

export async function updateUserRole(input: unknown) {
  const access = await requireAdminAccess();
  if (!access.success) return access;

  try {
    const parsed = updateRoleSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { id: parsed.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      return {
        success: false as const,
        error: 'Pengguna tidak ditemukan',
      };
    }

    if (user.id === access.session.user.id && parsed.role !== Role.ADMIN) {
      return {
        success: false as const,
        error: 'Anda tidak dapat menurunkan role akun yang sedang digunakan',
      };
    }

    if (user.role === Role.ADMIN && parsed.role !== Role.ADMIN) {
      const adminCount = await countAdmins();

      if (adminCount <= 1) {
        return {
          success: false as const,
          error: 'Minimal harus ada satu admin aktif di sistem',
        };
      }
    }

    const updatedUser = await prisma.user.update({
      where: { id: parsed.userId },
      data: { role: parsed.role },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
      },
    });

    revalidatePath('/admin/users');

    return {
      success: true as const,
      data: updatedUser,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false as const,
        error: error.issues[0]?.message ?? 'Perubahan role tidak valid',
      };
    }

    console.error('Error updating user role:', error);
    return {
      success: false as const,
      error: 'Gagal memperbarui role pengguna',
    };
  }
}

export async function deleteUser(input: unknown) {
  const access = await requireAdminAccess();
  if (!access.success) return access;

  try {
    const parsed = deleteUserSchema.parse(input);

    const user = await prisma.user.findUnique({
      where: { id: parsed.userId },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
      },
    });

    if (!user) {
      return {
        success: false as const,
        error: 'Pengguna tidak ditemukan',
      };
    }

    if (user.id === access.session.user.id) {
      return {
        success: false as const,
        error: 'Anda tidak dapat menghapus akun yang sedang digunakan',
      };
    }

    if (user.role === Role.ADMIN) {
      const adminCount = await countAdmins();

      if (adminCount <= 1) {
        return {
          success: false as const,
          error: 'Minimal harus ada satu admin aktif di sistem',
        };
      }
    }

    await prisma.user.delete({
      where: { id: parsed.userId },
    });

    revalidatePath('/admin/users');

    return {
      success: true as const,
    };
  } catch (error) {
    if (error instanceof z.ZodError) {
      return {
        success: false as const,
        error: error.issues[0]?.message ?? 'Permintaan hapus tidak valid',
      };
    }

    console.error('Error deleting user:', error);
    return {
      success: false as const,
      error: 'Gagal menghapus pengguna',
    };
  }
}
