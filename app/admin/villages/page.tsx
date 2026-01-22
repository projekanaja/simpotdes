/**
 * Villages Management Page - Admin CRUD for village data
 * Server Component with pagination
 */

import Link from 'next/link';
import { Plus, Search, Filter, Download, Edit2, Eye, ChevronLeft, ChevronRight } from 'lucide-react';
import { getVillagesPaginated } from '@/actions/village-actions';
import type { IDMStatus } from '@/types/domain';
import { PageSizeSelector } from './_components/PageSizeSelector';
import { DeleteVillageButton } from './_components/DeleteVillageButton';

interface PageProps {
  searchParams: Promise<{
    page?: string;
    limit?: string;
    search?: string;
    regency?: string;
    idmStatus?: string;
  }>;
}

export default async function VillagesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const page = parseInt(params.page || '1', 10);
  const limit = parseInt(params.limit || '20', 10);
  const search = params.search || '';
  const regency = params.regency || '';
  const idmStatus = params.idmStatus as IDMStatus | undefined;

  const result = await getVillagesPaginated({
    page,
    limit,
    search: search || undefined,
    regencyName: regency || undefined,
    idmStatus: idmStatus || undefined,
  });

  const villages = result.success && result.data ? result.data.data : [];
  const pagination = result.success && result.data ? result.data.pagination : {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  };

  // Build query string for pagination links
  const buildQueryString = (newPage: number) => {
    const params = new URLSearchParams();
    params.set('page', newPage.toString());
    params.set('limit', limit.toString());
    if (search) params.set('search', search);
    if (regency) params.set('regency', regency);
    if (idmStatus) params.set('idmStatus', idmStatus);
    return params.toString();
  };

  const startItem = (pagination.page - 1) * pagination.limit + 1;
  const endItem = Math.min(pagination.page * pagination.limit, pagination.total);

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Data Desa</h1>
          <p className="text-gray-500">Kelola informasi dan statistik desa</p>
        </div>
        <div className="flex gap-3">
          <button className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50">
            <Download className="h-4 w-4" />
            Export
          </button>
          <Link 
            href="/admin/villages/new"
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Desa
          </Link>
        </div>
      </div>

      {/* Filters */}
      <form className="mb-6 flex flex-wrap gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            name="search"
            defaultValue={search}
            placeholder="Cari nama desa..."
            className="w-full rounded-lg border border-gray-300 py-2 pl-10 pr-4 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <select 
          name="regency"
          defaultValue={regency}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="" className="text-gray-500">Semua Kabupaten</option>
          <option value="Kota Mataram">Kota Mataram</option>
          <option value="Lombok Barat">Lombok Barat</option>
          <option value="Lombok Tengah">Lombok Tengah</option>
          <option value="Lombok Timur">Lombok Timur</option>
          <option value="Lombok Utara">Lombok Utara</option>
        </select>
        <select 
          name="idmStatus"
          defaultValue={idmStatus}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <option value="" className="text-gray-500">Semua Status IDM</option>
          <option value="MANDIRI">Mandiri</option>
          <option value="MAJU">Maju</option>
          <option value="BERKEMBANG">Berkembang</option>
          <option value="TERTINGGAL">Tertinggal</option>
          <option value="SANGAT_TERTINGGAL">Sangat Tertinggal</option>
        </select>
        <button 
          type="submit"
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Filter className="h-4 w-4" />
          Terapkan Filter
        </button>
      </form>

      {/* Data Table */}
      <div className="rounded-xl bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b bg-gray-50 text-gray-500">
                <th className="px-6 py-4 font-medium">Kode</th>
                <th className="px-6 py-4 font-medium">Nama Desa</th>
                <th className="px-6 py-4 font-medium">Kecamatan</th>
                <th className="px-6 py-4 font-medium">Kabupaten</th>
                <th className="px-6 py-4 font-medium text-center">Status IDM</th>
                <th className="px-6 py-4 font-medium text-right">Populasi</th>
                <th className="px-6 py-4 font-medium text-center">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {villages.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-400">
                    <div className="flex flex-col items-center">
                      <div className="mb-3 rounded-full bg-gray-100 p-4">
                        <Search className="h-8 w-8 text-gray-300" />
                      </div>
                      <p className="mb-1 font-medium text-gray-600">Belum ada data desa</p>
                      <p className="text-sm">Silakan import data atau tambah desa secara manual</p>
                    </div>
                  </td>
                </tr>
              ) : (
                villages.map((village) => (
                  <tr key={village.id} className="border-b last:border-0 hover:bg-gray-50">
                    <td className="px-6 py-4 font-mono text-xs text-gray-500">{village.id}</td>
                    <td className="px-6 py-4">
                      <span className="font-medium text-gray-800">{village.name}</span>
                    </td>
                    <td className="px-6 py-4 text-gray-600">{village.districtName}</td>
                    <td className="px-6 py-4 text-gray-600">{village.regencyName}</td>
                    <td className="px-6 py-4 text-center">
                      <IdmBadge status={village.idmStatus} />
                    </td>
                    <td className="px-6 py-4 text-right text-gray-600">
                      {village.population.toLocaleString('id-ID')}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <Link
                          href={`/admin/villages/${village.id}`}
                          className="rounded p-1.5 text-gray-400 transition hover:bg-blue-50 hover:text-blue-600"
                          title="Lihat Detail"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                          href={`/admin/villages/${village.id}/edit`}
                          className="rounded p-1.5 text-gray-400 transition hover:bg-amber-50 hover:text-amber-600"
                          title="Edit"
                        >
                          <Edit2 className="h-4 w-4" />
                        </Link>
                        <DeleteVillageButton 
                          villageId={village.id} 
                          villageName={village.name} 
                        />
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {pagination.total > 0 && (
          <div className="flex items-center justify-between border-t px-6 py-4">
            <p className="text-sm text-gray-500">
              Menampilkan <span className="font-medium">{startItem}</span> - <span className="font-medium">{endItem}</span> dari{' '}
              <span className="font-medium">{pagination.total.toLocaleString('id-ID')}</span> desa
            </p>
            <div className="flex items-center gap-2">
              {/* Page size selector */}
              <PageSizeSelector limit={limit} />
              
              <span className="text-sm text-gray-500">per halaman</span>
              
              <div className="ml-4 flex gap-1">
                {/* First page */}
                <Link
                  href={`/admin/villages?${buildQueryString(1)}`}
                  className={`rounded-lg border border-gray-300 px-3 py-1.5 text-sm transition ${
                    pagination.page === 1
                      ? 'pointer-events-none bg-gray-100 text-gray-400'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Pertama
                </Link>
                
                {/* Previous page */}
                <Link
                  href={`/admin/villages?${buildQueryString(pagination.page - 1)}`}
                  className={`flex items-center rounded-lg border border-gray-300 px-2 py-1.5 text-sm transition ${
                    pagination.page === 1
                      ? 'pointer-events-none bg-gray-100 text-gray-400'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Link>
                
                {/* Page numbers */}
                {generatePageNumbers(pagination.page, pagination.totalPages).map((pageNum, idx) => (
                  pageNum === '...' ? (
                    <span key={`ellipsis-${idx}`} className="px-2 py-1.5 text-gray-400">...</span>
                  ) : (
                    <Link
                      key={pageNum}
                      href={`/admin/villages?${buildQueryString(pageNum as number)}`}
                      className={`rounded-lg border px-3 py-1.5 text-sm transition ${
                        pagination.page === pageNum
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : 'border-gray-300 text-gray-600 hover:bg-gray-50'
                      }`}
                    >
                      {pageNum}
                    </Link>
                  )
                ))}
                
                {/* Next page */}
                <Link
                  href={`/admin/villages?${buildQueryString(pagination.page + 1)}`}
                  className={`flex items-center rounded-lg border border-gray-300 px-2 py-1.5 text-sm transition ${
                    pagination.page === pagination.totalPages
                      ? 'pointer-events-none bg-gray-100 text-gray-400'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  <ChevronRight className="h-4 w-4" />
                </Link>
                
                {/* Last page */}
                <Link
                  href={`/admin/villages?${buildQueryString(pagination.totalPages)}`}
                  className={`rounded-lg border border-gray-300 px-3 py-1.5 text-sm transition ${
                    pagination.page === pagination.totalPages
                      ? 'pointer-events-none bg-gray-100 text-gray-400'
                      : 'text-gray-600 hover:bg-gray-50'
                  }`}
                >
                  Terakhir
                </Link>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Generate page numbers with ellipsis
 */
function generatePageNumbers(current: number, total: number): (number | string)[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  
  const pages: (number | string)[] = [];
  
  if (current <= 4) {
    // Near the start
    pages.push(1, 2, 3, 4, 5, '...', total);
  } else if (current >= total - 3) {
    // Near the end
    pages.push(1, '...', total - 4, total - 3, total - 2, total - 1, total);
  } else {
    // In the middle
    pages.push(1, '...', current - 1, current, current + 1, '...', total);
  }
  
  return pages;
}

function IdmBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    MANDIRI: 'bg-emerald-100 text-emerald-700',
    MAJU: 'bg-green-100 text-green-700',
    BERKEMBANG: 'bg-yellow-100 text-yellow-700',
    TERTINGGAL: 'bg-orange-100 text-orange-700',
    SANGAT_TERTINGGAL: 'bg-red-100 text-red-700',
  };

  const labels: Record<string, string> = {
    MANDIRI: 'Mandiri',
    MAJU: 'Maju',
    BERKEMBANG: 'Berkembang',
    TERTINGGAL: 'Tertinggal',
    SANGAT_TERTINGGAL: 'Sangat Tertinggal',
  };

  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${styles[status] || 'bg-gray-100 text-gray-600'}`}>
      {labels[status] || status}
    </span>
  );
}
