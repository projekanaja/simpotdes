'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { 
  LayoutDashboard, 
  Map, 
  Database, 
  Upload, 
  Users, 
  Settings,
  CloudDownload
} from 'lucide-react';

const navItems = [
  { href: '/admin', icon: LayoutDashboard, label: 'Dashboard' },
  { href: '/admin/villages', icon: Map, label: 'Data Desa' },
  { href: '/admin/import', icon: Upload, label: 'Import Data' },
  { href: '/admin/geojson', icon: Database, label: 'GeoJSON Manager' },
  { href: '/admin/big-sync', icon: CloudDownload, label: 'Sinkronisasi BIG' },
  { href: '/admin/users', icon: Users, label: 'Pengguna' },
];

export function SidebarNav() {
  const pathname = usePathname();

  return (
    <nav className="mt-4 flex-1 space-y-1 px-3">
      {navItems.map((item) => {
        const isActive = pathname === item.href || (item.href !== '/admin' && pathname?.startsWith(item.href));
        const Icon = item.icon;
        
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
              isActive 
                ? 'bg-blue-600/10 text-blue-400 font-medium' 
                : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
            }`}
          >
            <Icon size={20} className={isActive ? 'text-blue-400' : 'text-slate-400'} />
            <span>{item.label}</span>
          </Link>
        );
      })}

      <div className="my-4 border-t border-slate-700/50 mx-2" />
      
      <Link
        href="/admin/settings"
        className={`flex items-center gap-3 rounded-lg px-3 py-2.5 transition-colors ${
          pathname === '/admin/settings'
            ? 'bg-blue-600/10 text-blue-400 font-medium' 
            : 'text-slate-400 hover:bg-slate-800/50 hover:text-slate-200'
        }`}
      >
        <Settings size={20} className={pathname === '/admin/settings' ? 'text-blue-400' : 'text-slate-400'} />
        <span>Pengaturan</span>
      </Link>
    </nav>
  );
}
