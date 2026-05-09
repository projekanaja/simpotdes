/**
 * Users Management Page - Admin user management
 * Server Component with RBAC guard and Prisma data
 */

import { redirect } from 'next/navigation';
import { Search, Shield, Users } from 'lucide-react';
import { getUsers } from '@/actions/user-actions';
import { getSession } from '@/lib/auth';
import { AddUserModal } from './_components/AddUserModal';
import { UserCard } from './_components/UserCard';

interface UsersPageProps {
  searchParams: Promise<{
    search?: string;
  }>;
}

export default async function UsersPage({ searchParams }: UsersPageProps) {
  const session = await getSession();

  if (!session || session.user.role !== 'ADMIN') {
    redirect('/admin');
  }

  const params = await searchParams;
  const search = params.search?.trim() || '';
  const result = await getUsers(search);
  const users = result.success ? result.data ?? [] : [];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Pengguna</h1>
          <p className="text-gray-500">Kelola akun dan hak akses pengguna sistem</p>
        </div>
        <AddUserModal />
      </div>

      {/* Search */}
      <form className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Cari nama atau email pengguna..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </form>

      {!result.success && (
        <div className="mb-6 rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {result.error || 'Gagal memuat data pengguna'}
        </div>
      )}

      {/* Users Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {users.length === 0 ? (
          <div className="col-span-full rounded-xl bg-white p-10 text-center shadow-sm">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-gray-100">
              <Users className="h-8 w-8 text-gray-300" />
            </div>
            <p className="font-medium text-gray-600">Belum ada pengguna yang cocok</p>
            <p className="mt-1 text-sm text-gray-400">
              Coba ubah kata kunci pencarian atau tambahkan pengguna baru.
            </p>
          </div>
        ) : (
          users.map((user) => (
            <UserCard
              key={user.id}
              user={user}
              isCurrentUser={user.id === session.user.id}
            />
          ))
        )}
      </div>

      {/* Role Legend */}
      <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Hak Akses Role</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <RoleInfoCard
            title="Admin"
            color="text-purple-600"
            description="Akses penuh ke semua fitur termasuk manajemen pengguna, import data, sinkronisasi BIG, dan pengaturan sistem."
          />
          <RoleInfoCard
            title="Researcher"
            color="text-blue-600"
            description="Dapat melihat data, melakukan analisis, dan memanfaatkan fitur yang bersifat riset tanpa mengelola pengguna."
          />
          <RoleInfoCard
            title="User"
            color="text-gray-500"
            description="Akses terbatas untuk melihat data publik dan fitur dasar yang tidak memerlukan hak administrasi."
          />
        </div>
      </div>
    </div>
  );
}

function RoleInfoCard({
  title,
  color,
  description,
}: {
  title: string;
  color: string;
  description: string;
}) {
  return (
    <div className="rounded-lg border border-gray-200 p-4">
      <div className="mb-2 flex items-center gap-2">
        <Shield className={`h-5 w-5 ${color}`} />
        <span className="font-semibold text-gray-800">{title}</span>
      </div>
      <p className="text-sm text-gray-600">{description}</p>
    </div>
  );
}
