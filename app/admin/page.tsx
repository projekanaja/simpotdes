/**
 * Admin Dashboard - Main overview page
 * Server Component with statistics and quick actions
 */

import { 
  Map, 
  Users, 
  TrendingUp, 
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  Database
} from 'lucide-react';
import Link from 'next/link';
import { getRegencyStats, getIdmStatusDistribution } from '@/actions/village-actions';

export default async function AdminDashboardPage() {
  // Fetch real data
  const [statsResult, idmResult] = await Promise.all([
    getRegencyStats(),
    getIdmStatusDistribution(),
  ]);

  const regencyStats = statsResult.success ? statsResult.data ?? [] : [];
  const idmDistribution = idmResult.success ? idmResult.data ?? [] : [];

  // Calculate totals
  const totalVillages = regencyStats.reduce((sum, r) => sum + r.totalVillages, 0);
  const totalPopulation = regencyStats.reduce((sum, r) => sum + r.totalPopulation, 0);
  const avgIdmScore = regencyStats.length 
    ? regencyStats.reduce((sum, r) => sum + r.avgIdmScore, 0) / regencyStats.length 
    : 0;

  // IDM counts
  const mandiriCount = idmDistribution.find(d => d.status === 'MANDIRI')?.count ?? 0;
  const majuCount = idmDistribution.find(d => d.status === 'MAJU')?.count ?? 0;
  const berkembangCount = idmDistribution.find(d => d.status === 'BERKEMBANG')?.count ?? 0;
  const tertinggalCount = idmDistribution.find(d => d.status === 'TERTINGGAL')?.count ?? 0;
  const sangatTertinggalCount = idmDistribution.find(d => d.status === 'SANGAT_TERTINGGAL')?.count ?? 0;

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Dashboard</h1>
        <p className="text-gray-500">Selamat datang di panel administrasi SIMPOTDES</p>
      </div>

      {/* Stats Cards */}
      <div className="mb-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Desa"
          value={totalVillages.toString()}
          icon={<Map className="h-6 w-6" />}
          trend={{ value: 0, label: 'desa terdaftar' }}
          color="blue"
        />
        <StatCard
          title="Total Populasi"
          value={formatNumber(totalPopulation)}
          icon={<Users className="h-6 w-6" />}
          trend={{ value: 0, label: 'jiwa' }}
          color="emerald"
        />
        <StatCard
          title="Desa Mandiri"
          value={mandiriCount.toString()}
          icon={<TrendingUp className="h-6 w-6" />}
          trend={{ value: ((mandiriCount / totalVillages) * 100) || 0, label: 'dari total', isPercent: true }}
          color="green"
        />
        <StatCard
          title="Desa Tertinggal"
          value={(tertinggalCount + sangatTertinggalCount).toString()}
          icon={<AlertTriangle className="h-6 w-6" />}
          trend={{ value: (((tertinggalCount + sangatTertinggalCount) / totalVillages) * 100) || 0, label: 'dari total', isPercent: true, negative: true }}
          color="red"
        />
      </div>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* IDM Distribution */}
        <div className="rounded-xl bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">Distribusi Status IDM</h2>
          
          <div className="space-y-4">
            <IdmBar label="Mandiri" count={mandiriCount} total={totalVillages} color="bg-emerald-500" />
            <IdmBar label="Maju" count={majuCount} total={totalVillages} color="bg-green-400" />
            <IdmBar label="Berkembang" count={berkembangCount} total={totalVillages} color="bg-yellow-400" />
            <IdmBar label="Tertinggal" count={tertinggalCount} total={totalVillages} color="bg-orange-500" />
            <IdmBar label="Sangat Tertinggal" count={sangatTertinggalCount} total={totalVillages} color="bg-red-500" />
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">Aksi Cepat</h2>
          
          <div className="space-y-3">
            <QuickAction 
              href="/admin/import" 
              icon={<Database className="h-5 w-5" />}
              label="Import Data Excel"
              description="Upload data desa dari file Excel/CSV"
            />
            <QuickAction 
              href="/admin/geojson" 
              icon={<Map className="h-5 w-5" />}
              label="Upload GeoJSON"
              description="Upload batas wilayah desa"
            />
            <QuickAction 
              href="/admin/villages" 
              icon={<Map className="h-5 w-5" />}
              label="Kelola Data Desa"
              description="Edit informasi dan statistik desa"
            />
            <QuickAction 
              href="/" 
              icon={<Map className="h-5 w-5" />}
              label="Lihat Peta"
              description="Buka halaman peta publik"
            />
          </div>
        </div>
      </div>

      {/* Regency Statistics Table */}
      <div className="mt-6 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Statistik per Kabupaten/Kota</h2>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b text-gray-500">
                <th className="pb-3 font-medium">Kabupaten/Kota</th>
                <th className="pb-3 font-medium text-right">Desa</th>
                <th className="pb-3 font-medium text-right">Populasi</th>
                <th className="pb-3 font-medium text-right">Skor IDM</th>
                <th className="pb-3 font-medium text-center">Mandiri</th>
                <th className="pb-3 font-medium text-center">Maju</th>
                <th className="pb-3 font-medium text-center">Berkembang</th>
                <th className="pb-3 font-medium text-center">Tertinggal</th>
              </tr>
            </thead>
            <tbody>
              {regencyStats.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-gray-400">
                    Belum ada data. Silakan import data desa terlebih dahulu.
                  </td>
                </tr>
              ) : (
                regencyStats.map((stat) => (
                  <tr key={stat.regencyName} className="border-b last:border-0">
                    <td className="py-3 font-medium text-gray-800">{stat.regencyName}</td>
                    <td className="py-3 text-right text-gray-600">{stat.totalVillages}</td>
                    <td className="py-3 text-right text-gray-600">{formatNumber(stat.totalPopulation)}</td>
                    <td className="py-3 text-right text-gray-600">{stat.avgIdmScore.toFixed(2)}</td>
                    <td className="py-3 text-center">
                      <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-700">
                        {stat.statusCounts.mandiri}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className="rounded-full bg-green-100 px-2 py-1 text-xs text-green-700">
                        {stat.statusCounts.maju}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className="rounded-full bg-yellow-100 px-2 py-1 text-xs text-yellow-700">
                        {stat.statusCounts.berkembang}
                      </span>
                    </td>
                    <td className="py-3 text-center">
                      <span className="rounded-full bg-red-100 px-2 py-1 text-xs text-red-700">
                        {stat.statusCounts.tertinggal + stat.statusCounts.sangatTertinggal}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// Helper Components

function StatCard({ 
  title, 
  value, 
  icon, 
  trend, 
  color 
}: { 
  title: string;
  value: string;
  icon: React.ReactNode;
  trend: { value: number; label: string; isPercent?: boolean; negative?: boolean };
  color: 'blue' | 'emerald' | 'green' | 'red';
}) {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    emerald: 'bg-emerald-50 text-emerald-600',
    green: 'bg-green-50 text-green-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm text-gray-500">{title}</p>
          <p className="mt-1 text-3xl font-bold text-gray-800">{value}</p>
        </div>
        <div className={`rounded-lg p-3 ${colorClasses[color]}`}>
          {icon}
        </div>
      </div>
      <div className="mt-4 flex items-center gap-1 text-sm">
        {trend.negative ? (
          <ArrowDownRight className="h-4 w-4 text-red-500" />
        ) : (
          <ArrowUpRight className="h-4 w-4 text-emerald-500" />
        )}
        <span className={trend.negative ? 'text-red-500' : 'text-emerald-500'}>
          {trend.isPercent ? `${trend.value.toFixed(1)}%` : trend.value}
        </span>
        <span className="text-gray-400">{trend.label}</span>
      </div>
    </div>
  );
}

function IdmBar({ 
  label, 
  count, 
  total, 
  color 
}: { 
  label: string;
  count: number;
  total: number;
  color: string;
}) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-sm">
        <span className="text-gray-600">{label}</span>
        <span className="font-medium text-gray-800">{count} ({percentage.toFixed(1)}%)</span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-gray-100">
        <div 
          className={`h-full rounded-full ${color}`}
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

function QuickAction({ 
  href, 
  icon, 
  label, 
  description 
}: { 
  href: string;
  icon: React.ReactNode;
  label: string;
  description: string;
}) {
  return (
    <Link 
      href={href}
      className="flex items-start gap-3 rounded-lg border border-gray-100 p-3 transition hover:border-blue-200 hover:bg-blue-50"
    >
      <div className="rounded-lg bg-blue-100 p-2 text-blue-600">
        {icon}
      </div>
      <div>
        <p className="font-medium text-gray-800">{label}</p>
        <p className="text-xs text-gray-500">{description}</p>
      </div>
    </Link>
  );
}

function formatNumber(num: number): string {
  if (num >= 1000000) {
    return (num / 1000000).toFixed(1) + ' Jt';
  }
  if (num >= 1000) {
    return (num / 1000).toFixed(1) + ' Rb';
  }
  return num.toString();
}
