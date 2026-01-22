/**
 * Users Management Page - Admin user management
 * Server Component with user list
 */

import { Plus, Search, Shield, User, MoreVertical, Mail } from 'lucide-react';

export default async function UsersPage() {
  // Mock users data - TODO: Fetch from database
  const users = [
    { id: '1', name: 'Admin SIMPOTDES', email: 'admin@simpotdes.ntb.prov.go.id', role: 'ADMIN', createdAt: '2026-01-15' },
    { id: '2', name: 'Peneliti BAPPEDA', email: 'peneliti@bappeda.ntb.prov.go.id', role: 'RESEARCHER', createdAt: '2026-01-18' },
    { id: '3', name: 'User Demo', email: 'demo@example.com', role: 'USER', createdAt: '2026-01-20' },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Pengguna</h1>
          <p className="text-gray-500">Kelola akses pengguna sistem</p>
        </div>
        <button className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700">
          <Plus className="h-4 w-4" />
          Tambah Pengguna
        </button>
      </div>

      {/* Search */}
      <div className="mb-6">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Cari pengguna..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </div>

      {/* Users Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {users.map((user) => (
          <div key={user.id} className="rounded-xl bg-white p-6 shadow-sm">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-linear-to-br from-blue-500 to-purple-500 text-lg font-semibold text-white">
                  {user.name.charAt(0)}
                </div>
                <div>
                  <h3 className="font-semibold text-gray-800">{user.name}</h3>
                  <p className="text-sm text-gray-500">{user.email}</p>
                </div>
              </div>
              <button className="rounded p-1 text-gray-400 hover:bg-gray-100">
                <MoreVertical className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex items-center justify-between">
              <RoleBadge role={user.role} />
              <span className="text-xs text-gray-400">Bergabung {user.createdAt}</span>
            </div>

            <div className="mt-4 flex gap-2">
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 py-2 text-sm text-gray-600 transition hover:bg-gray-50">
                <Mail className="h-4 w-4" />
                Email
              </button>
              <button className="flex flex-1 items-center justify-center gap-1 rounded-lg border border-gray-200 py-2 text-sm text-gray-600 transition hover:bg-gray-50">
                <User className="h-4 w-4" />
                Edit
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Role Legend */}
      <div className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Hak Akses Role</h2>
        <div className="grid gap-4 md:grid-cols-3">
          <div className="rounded-lg border border-gray-200 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Shield className="h-5 w-5 text-purple-600" />
              <span className="font-semibold text-gray-800">Admin</span>
            </div>
            <p className="text-sm text-gray-600">
              Akses penuh ke semua fitur termasuk manajemen pengguna, import data, dan pengaturan sistem.
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Shield className="h-5 w-5 text-blue-600" />
              <span className="font-semibold text-gray-800">Researcher</span>
            </div>
            <p className="text-sm text-gray-600">
              Dapat melihat semua data, export data, dan mengakses fitur analisis lanjutan.
            </p>
          </div>
          <div className="rounded-lg border border-gray-200 p-4">
            <div className="mb-2 flex items-center gap-2">
              <Shield className="h-5 w-5 text-gray-400" />
              <span className="font-semibold text-gray-800">User</span>
            </div>
            <p className="text-sm text-gray-600">
              Akses terbatas untuk melihat peta dan data publik saja.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  const styles: Record<string, string> = {
    ADMIN: 'bg-purple-100 text-purple-700',
    RESEARCHER: 'bg-blue-100 text-blue-700',
    USER: 'bg-gray-100 text-gray-700',
  };

  const labels: Record<string, string> = {
    ADMIN: 'Admin',
    RESEARCHER: 'Researcher',
    USER: 'User',
  };

  return (
    <span className={`flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${styles[role] || 'bg-gray-100 text-gray-600'}`}>
      <Shield className="h-3 w-3" />
      {labels[role] || role}
    </span>
  );
}
