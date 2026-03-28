/**
 * Admin Layout - Wrapper for all admin pages
 * Server Component with sidebar navigation
 */

import { redirect } from 'next/navigation';
import Link from 'next/link';
import { 
  LayoutDashboard, 
  Map, 
  Database, 
  Upload, 
  Users, 
  Settings,
  LogOut,
  MapPin,
  CloudDownload,
} from 'lucide-react';
import { ToastProvider } from '@/components/shared';

// TODO: Add actual auth check
async function getSession() {
  // Placeholder - replace with NextAuth getServerSession
  return { user: { name: 'Admin', email: 'admin@simpotdes.ntb.prov.go.id', role: 'ADMIN' } };
}

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getSession();

  // Redirect if not authenticated
  if (!session) {
    redirect('/login');
  }

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside className="w-64 bg-slate-800 text-white">
        {/* Logo */}
        <div className="flex items-center gap-3 border-b border-slate-700 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-emerald-500">
            <MapPin className="h-6 w-6 text-white" />
          </div>
          <div>
            <h1 className="font-bold">SIMPOTDES</h1>
            <p className="text-xs text-slate-400">Admin Panel</p>
          </div>
        </div>

        {/* Navigation */}
        <nav className="mt-4 space-y-1 px-2">
          <NavItem href="/admin" icon={<LayoutDashboard size={20} />} label="Dashboard" />
          <NavItem href="/admin/villages" icon={<Map size={20} />} label="Data Desa" />
          <NavItem href="/admin/import" icon={<Upload size={20} />} label="Import Data" />
          <NavItem href="/admin/geojson" icon={<Database size={20} />} label="GeoJSON Manager" />
          <NavItem href="/admin/big-sync" icon={<CloudDownload size={20} />} label="Sinkronisasi BIG" />
          <NavItem href="/admin/users" icon={<Users size={20} />} label="Pengguna" />
          
          <div className="my-4 border-t border-slate-700" />
          
          <NavItem href="/admin/settings" icon={<Settings size={20} />} label="Pengaturan" />
        </nav>

        {/* User Info */}
        <div className="absolute bottom-0 left-0 w-64 border-t border-slate-700 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">{session.user.name}</p>
              <p className="text-xs text-slate-400">{session.user.role}</p>
            </div>
            <button 
              className="rounded p-2 text-slate-400 transition hover:bg-slate-700 hover:text-white"
              title="Logout"
            >
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <ToastProvider>
          {children}
        </ToastProvider>
      </main>
    </div>
  );
}

function NavItem({ 
  href, 
  icon, 
  label 
}: { 
  href: string; 
  icon: React.ReactNode; 
  label: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3 rounded-lg px-3 py-2 text-slate-300 transition hover:bg-slate-700 hover:text-white"
    >
      {icon}
      <span>{label}</span>
    </Link>
  );
}
