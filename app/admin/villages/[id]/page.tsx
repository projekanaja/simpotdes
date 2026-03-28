import { notFound } from 'next/navigation';
import Link from 'next/link';
import { 
  ArrowLeft, 
  Edit2, 
  MapPin, 
  Users, 
  Building2,
  Hash,
  BarChart3,
  Calendar,
  Ruler
} from 'lucide-react';
import { getVillageFullDetails } from '@/actions/village-actions';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

const IDM_STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  MANDIRI:           { bg: 'bg-green-100',  text: 'text-green-700',  label: 'Mandiri' },
  MAJU:              { bg: 'bg-blue-100',   text: 'text-blue-700',   label: 'Maju' },
  BERKEMBANG:        { bg: 'bg-yellow-100', text: 'text-yellow-700', label: 'Berkembang' },
  TERTINGGAL:        { bg: 'bg-orange-100', text: 'text-orange-700', label: 'Tertinggal' },
  SANGAT_TERTINGGAL: { bg: 'bg-red-100',   text: 'text-red-700',    label: 'Sangat Tertinggal' },
};

export default async function VillageDetailPage({ params }: PageProps) {
  const { id } = await params;
  
  const result = await getVillageFullDetails(id);
  
  if (!result.success || !result.data) {
    notFound();
  }

  const village = result.data;
  const idmStyle = IDM_STATUS_STYLES[village.idmStatus] || {
    bg: 'bg-gray-100',
    text: 'text-gray-700',
    label: village.idmStatus,
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex items-start justify-between">
        <div className="flex items-center gap-4">
          <Link
            href="/admin/villages"
            className="rounded-lg border border-gray-300 bg-white p-2 text-gray-500 transition hover:bg-gray-50 hover:text-gray-700"
          >
            <ArrowLeft className="h-5 w-5" />
          </Link>
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-2xl font-bold text-gray-800">{village.name}</h1>
              <span className={`rounded-full px-3 py-1 text-xs font-medium ${idmStyle.bg} ${idmStyle.text}`}>
                {idmStyle.label}
              </span>
            </div>
            <p className="text-gray-500">
              {village.tipeAdministrasi === 'KELURAHAN' ? 'Kelurahan' : 'Desa'} • {village.districtName}, {village.regencyName}
            </p>
          </div>
        </div>
        
        <Link
          href={`/admin/villages/${village.id}/edit`}
          className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          <Edit2 className="h-4 w-4" />
          Edit
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
              <Building2 className="h-5 w-5 text-blue-600" />
              Informasi Dasar
            </h2>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoItem label="Kode Desa" value={village.id} mono />
              <InfoItem label="Nama" value={village.name} />
              <InfoItem 
                label="Tipe Administrasi" 
                value={village.tipeAdministrasi === 'KELURAHAN' ? 'Kelurahan' : 'Desa'} 
              />
              <InfoItem label="Kecamatan" value={village.districtName} />
              <InfoItem label="Kabupaten/Kota" value={village.regencyName} />
              <InfoItem label="Provinsi" value={village.provinceName} />
            </div>
          </div>

          {/* BPS/PUM Codes */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
              <Hash className="h-5 w-5 text-blue-600" />
              Kode BPS & PUM
            </h2>
            
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <InfoItem label="Kode BPS Desa" value={village.kodeBpsDesa} mono />
              <InfoItem label="Kode PUM Desa" value={village.kodePumDesa} mono />
              <InfoItem label="Kode BPS Kecamatan" value={village.kodeBpsKecamatan} mono />
              <InfoItem label="Kode PUM Kecamatan" value={village.kodePumKecamatan} mono />
              <InfoItem label="Kode BPS Kabupaten" value={village.kodeBpsKabupaten} mono />
              <InfoItem label="Kode Kabupaten" value={village.kodeKabupaten} mono />
              <InfoItem label="Kode BPS Provinsi" value={village.kodeBpsProvinsi} mono />
              <InfoItem label="Kode PUM Provinsi" value={village.kodePumProvinsi} mono />
            </div>
          </div>

          {/* Location & Area */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
              <MapPin className="h-5 w-5 text-blue-600" />
              Lokasi & Luas
            </h2>
            
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoItem 
                label="Latitude" 
                value={village.centerLat?.toString()} 
                mono 
              />
              <InfoItem 
                label="Longitude" 
                value={village.centerLng?.toString()} 
                mono 
              />
              <InfoItem 
                label="Luas (km²)" 
                value={village.area ? `${village.area.toLocaleString('id-ID')} km²` : null} 
              />
              <InfoItem 
                label="Luas (Hektar)" 
                value={village.luasHektar ? `${village.luasHektar.toLocaleString('id-ID')} Ha` : null} 
              />
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Statistics */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
              <BarChart3 className="h-5 w-5 text-blue-600" />
              Statistik
            </h2>
            
            <div className="space-y-4">
              <StatCard 
                icon={<Users className="h-5 w-5 text-blue-600" />}
                label="Populasi"
                value={village.population.toLocaleString('id-ID')}
                suffix="jiwa"
              />
              
              <StatCard 
                icon={<Ruler className="h-5 w-5 text-green-600" />}
                label="Luas Wilayah"
                value={village.area.toLocaleString('id-ID', { maximumFractionDigits: 2 })}
                suffix="km²"
              />
            </div>
          </div>

          {/* IDM Status */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Status IDM</h2>
            
            <div className={`mb-4 rounded-lg p-4 text-center ${idmStyle.bg}`}>
              <p className={`text-2xl font-bold ${idmStyle.text}`}>
                {idmStyle.label}
              </p>
              <p className="mt-1 text-sm text-gray-600">
                Skor: <span className="font-semibold">{village.idmScore.toFixed(4)}</span>
              </p>
            </div>

            {village.povertyRate !== null && (
              <div className="rounded-lg border border-orange-200 bg-orange-50 p-4 text-center">
                <p className="text-sm text-orange-600">Tingkat Kemiskinan</p>
                <p className="text-xl font-bold text-orange-700">
                  {village.povertyRate.toFixed(2)}%
                </p>
              </div>
            )}
          </div>

          {/* Timestamps */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-800">
              <Calendar className="h-5 w-5 text-blue-600" />
              Riwayat
            </h2>
            
            <div className="space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-gray-500">Dibuat</span>
                <span className="text-gray-700">
                  {new Date(village.createdAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-500">Diperbarui</span>
                <span className="text-gray-700">
                  {new Date(village.updatedAt).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'long',
                    year: 'numeric',
                  })}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function InfoItem({ 
  label, 
  value, 
  mono = false 
}: { 
  label: string; 
  value: string | null | undefined; 
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className={`mt-1 font-medium ${mono ? 'font-mono text-sm' : ''} ${value ? 'text-gray-800' : 'text-gray-400'}`}>
        {value || '-'}
      </dd>
    </div>
  );
}

function StatCard({ 
  icon, 
  label, 
  value, 
  suffix 
}: { 
  icon: React.ReactNode; 
  label: string; 
  value: string; 
  suffix?: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg border border-gray-100 bg-gray-50 p-3">
      <div className="rounded-lg bg-white p-2 shadow-sm">
        {icon}
      </div>
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="font-semibold text-gray-800">
          {value} {suffix && <span className="text-sm font-normal text-gray-500">{suffix}</span>}
        </p>
      </div>
    </div>
  );
}
