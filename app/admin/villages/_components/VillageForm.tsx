'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Loader2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import type { IDMStatus, TipeAdministrasi } from '@/types/domain';
import { useToast } from '@/components/shared';
import { ImageUpload } from './ImageUpload';

export interface VillageFormData {
  id: string;
  name: string;
  districtName: string;
  regencyName: string;
  provinceName: string;
  tipeAdministrasi: TipeAdministrasi;
  kodeBpsDesa?: string | null;
  kodePumDesa?: string | null;
  kodeBpsKecamatan?: string | null;
  kodePumKecamatan?: string | null;
  kodeBpsKabupaten?: string | null;
  kodeKabupaten?: string | null;
  kodeBpsProvinsi?: string | null;
  kodePumProvinsi?: string | null;
  centerLat?: number | null;
  centerLng?: number | null;
  population: number;
  area: number;
  luasHektar?: number | null;
  idmStatus: IDMStatus;
  idmScore: number;
  povertyRate?: number | null;
  profileImage?: string | null;
}

interface VillageFormProps {
  initialData?: Partial<VillageFormData>;
  onSubmit?: (data: VillageFormData) => Promise<{ success: boolean; error?: string }>;
  onChange?: (data: VillageFormData) => void;
  mode: 'create' | 'edit';
}

const IDM_STATUS_OPTIONS: { value: IDMStatus; label: string }[] = [
  { value: 'MANDIRI',           label: 'Mandiri' },
  { value: 'MAJU',              label: 'Maju' },
  { value: 'BERKEMBANG',        label: 'Berkembang' },
  { value: 'TERTINGGAL',        label: 'Tertinggal' },
  { value: 'SANGAT_TERTINGGAL', label: 'Sangat Tertinggal' },
];

const TIPE_ADMINISTRASI_OPTIONS: { value: TipeAdministrasi; label: string }[] = [
  { value: 'DESA', label: 'Desa' },
  { value: 'KELURAHAN', label: 'Kelurahan' },
];

const REGENCY_OPTIONS = [
  'Kota Mataram',
  'Lombok Barat',
  'Lombok Tengah',
  'Lombok Timur',
  'Lombok Utara',
  'Sumbawa',
  'Sumbawa Barat',
  'Dompu',
  'Bima',
  'Kota Bima',
];

export function VillageForm({ initialData, onSubmit, onChange, mode }: VillageFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState<VillageFormData>({
    id: initialData?.id || '',
    name: initialData?.name || '',
    districtName: initialData?.districtName || '',
    regencyName: initialData?.regencyName || '',
    provinceName: initialData?.provinceName || 'Nusa Tenggara Barat',
    tipeAdministrasi: initialData?.tipeAdministrasi || 'DESA',
    kodeBpsDesa: initialData?.kodeBpsDesa || '',
    kodePumDesa: initialData?.kodePumDesa || '',
    kodeBpsKecamatan: initialData?.kodeBpsKecamatan || '',
    kodePumKecamatan: initialData?.kodePumKecamatan || '',
    kodeBpsKabupaten: initialData?.kodeBpsKabupaten || '',
    kodeKabupaten: initialData?.kodeKabupaten || '',
    kodeBpsProvinsi: initialData?.kodeBpsProvinsi || '52',
    kodePumProvinsi: initialData?.kodePumProvinsi || '',
    centerLat: initialData?.centerLat || null,
    centerLng: initialData?.centerLng || null,
    population: initialData?.population || 0,
    area: initialData?.area || 0,
    luasHektar: initialData?.luasHektar || null,
    idmStatus: initialData?.idmStatus || 'MANDIRI',
    idmScore: initialData?.idmScore || 0,
    povertyRate: initialData?.povertyRate || null,
    profileImage: initialData?.profileImage || null,
  });

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value, type } = e.target;
    
    if (type === 'number') {
      if (value === '') {
        // Non-nullable fields (dengan @default di database) = 0
        // Nullable fields (optional) = null
        const nonNullableFields = ['population', 'area', 'idmScore'];
        setFormData((prev) => {
          const newData = {
            ...prev,
            [name]: nonNullableFields.includes(name) ? 0 : null,
          };
          onChange?.(newData);
          return newData;
        });
      } else {
        setFormData((prev) => {
          const newData = {
            ...prev,
            [name]: parseFloat(value),
          };
          onChange?.(newData);
          return newData;
        });
      }
    } else {
      setFormData((prev) => {
        const newData = {
          ...prev,
          [name]: value,
        };
        onChange?.(newData);
        return newData;
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // In edit mode with onChange, submission is handled by parent
    if (!onSubmit) return;
    
    setIsSubmitting(true);

    try {
      const result = await onSubmit(formData);
      
      if (result.success) {
        toast.success(
          mode === 'create' ? 'Desa Berhasil Ditambahkan' : 'Data Desa Berhasil Diperbarui',
          `${formData.name} telah ${mode === 'create' ? 'ditambahkan ke' : 'diperbarui dalam'} database.`
        );
        router.push('/admin/villages');
        router.refresh();
      } else {
        toast.error(
          'Gagal Menyimpan Data',
          result.error || 'Terjadi kesalahan saat menyimpan data'
        );
      }
    } catch (err) {
      toast.error(
        'Kesalahan Sistem',
        'Terjadi kesalahan yang tidak terduga. Silakan coba lagi.'
      );
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Image Upload - Only in Edit Mode */}
      {mode === 'edit' && (
        <div className="rounded-xl bg-white p-6 shadow-sm">
          <h2 className="mb-4 text-lg font-semibold text-gray-800">Media</h2>
          <ImageUpload
            villageId={formData.id}
            initialImage={formData.profileImage}
            onImageChange={(imageUrl) => {
              setFormData((prev) => {
                const newData = { ...prev, profileImage: imageUrl };
                onChange?.(newData);
                return newData;
              });
            }}
          />
        </div>
      )}

      {/* Basic Information */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Informasi Dasar</h2>
        
        <div className="grid gap-4 md:grid-cols-2">
          {/* Kode Desa (ID) */}
          <div>
            <label htmlFor="id" className="mb-1 block text-sm font-medium text-gray-700">
              Kode Desa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="id"
              name="id"
              value={formData.id}
              onChange={handleChange}
              required
              disabled={mode === 'edit'}
              placeholder="Contoh: 5201010001"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:bg-gray-100"
            />
            <p className="mt-1 text-xs text-gray-500">Kode BPS atau PUM Desa (tidak dapat diubah setelah dibuat)</p>
          </div>

          {/* Nama Desa */}
          <div>
            <label htmlFor="name" className="mb-1 block text-sm font-medium text-gray-700">
              Nama Desa/Kelurahan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              required
              placeholder="Contoh: Senggigi"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Tipe Administrasi */}
          <div>
            <label htmlFor="tipeAdministrasi" className="mb-1 block text-sm font-medium text-gray-700">
              Tipe Administrasi <span className="text-red-500">*</span>
            </label>
            <select
              id="tipeAdministrasi"
              name="tipeAdministrasi"
              value={formData.tipeAdministrasi}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {TIPE_ADMINISTRASI_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {/* Kecamatan */}
          <div>
            <label htmlFor="districtName" className="mb-1 block text-sm font-medium text-gray-700">
              Kecamatan <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              id="districtName"
              name="districtName"
              value={formData.districtName}
              onChange={handleChange}
              required
              placeholder="Contoh: Batulayar"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Kabupaten */}
          <div>
            <label htmlFor="regencyName" className="mb-1 block text-sm font-medium text-gray-700">
              Kabupaten/Kota <span className="text-red-500">*</span>
            </label>
            <select
              id="regencyName"
              name="regencyName"
              value={formData.regencyName}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              <option value="">Pilih Kabupaten/Kota</option>
              {REGENCY_OPTIONS.map((opt) => (
                <option key={opt} value={opt}>
                  {opt}
                </option>
              ))}
            </select>
          </div>

          {/* Provinsi */}
          <div>
            <label htmlFor="provinceName" className="mb-1 block text-sm font-medium text-gray-700">
              Provinsi
            </label>
            <input
              type="text"
              id="provinceName"
              name="provinceName"
              value={formData.provinceName}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Kode BPS/PUM */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Kode BPS & PUM</h2>
        
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label htmlFor="kodeBpsDesa" className="mb-1 block text-sm font-medium text-gray-700">
              Kode BPS Desa
            </label>
            <input
              type="text"
              id="kodeBpsDesa"
              name="kodeBpsDesa"
              value={formData.kodeBpsDesa || ''}
              onChange={handleChange}
              placeholder="KDEBPS"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodePumDesa" className="mb-1 block text-sm font-medium text-gray-700">
              Kode PUM Desa
            </label>
            <input
              type="text"
              id="kodePumDesa"
              name="kodePumDesa"
              value={formData.kodePumDesa || ''}
              onChange={handleChange}
              placeholder="KDEPUM"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodeBpsKecamatan" className="mb-1 block text-sm font-medium text-gray-700">
              Kode BPS Kecamatan
            </label>
            <input
              type="text"
              id="kodeBpsKecamatan"
              name="kodeBpsKecamatan"
              value={formData.kodeBpsKecamatan || ''}
              onChange={handleChange}
              placeholder="KDCBPS"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodePumKecamatan" className="mb-1 block text-sm font-medium text-gray-700">
              Kode PUM Kecamatan
            </label>
            <input
              type="text"
              id="kodePumKecamatan"
              name="kodePumKecamatan"
              value={formData.kodePumKecamatan || ''}
              onChange={handleChange}
              placeholder="KDCPUM"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodeBpsKabupaten" className="mb-1 block text-sm font-medium text-gray-700">
              Kode BPS Kabupaten
            </label>
            <input
              type="text"
              id="kodeBpsKabupaten"
              name="kodeBpsKabupaten"
              value={formData.kodeBpsKabupaten || ''}
              onChange={handleChange}
              placeholder="KDBBPS"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodeKabupaten" className="mb-1 block text-sm font-medium text-gray-700">
              Kode Kabupaten
            </label>
            <input
              type="text"
              id="kodeKabupaten"
              name="kodeKabupaten"
              value={formData.kodeKabupaten || ''}
              onChange={handleChange}
              placeholder="52.71"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodeBpsProvinsi" className="mb-1 block text-sm font-medium text-gray-700">
              Kode BPS Provinsi
            </label>
            <input
              type="text"
              id="kodeBpsProvinsi"
              name="kodeBpsProvinsi"
              value={formData.kodeBpsProvinsi || ''}
              onChange={handleChange}
              placeholder="52"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="kodePumProvinsi" className="mb-1 block text-sm font-medium text-gray-700">
              Kode PUM Provinsi
            </label>
            <input
              type="text"
              id="kodePumProvinsi"
              name="kodePumProvinsi"
              value={formData.kodePumProvinsi || ''}
              onChange={handleChange}
              placeholder="KDPPUM"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Location & Area */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Lokasi & Luas</h2>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="centerLat" className="mb-1 block text-sm font-medium text-gray-700">
              Latitude (Centroid)
            </label>
            <input
              type="number"
              id="centerLat"
              name="centerLat"
              value={formData.centerLat ?? ''}
              onChange={handleChange}
              step="any"
              placeholder="-8.5790"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="centerLng" className="mb-1 block text-sm font-medium text-gray-700">
              Longitude (Centroid)
            </label>
            <input
              type="number"
              id="centerLng"
              name="centerLng"
              value={formData.centerLng ?? ''}
              onChange={handleChange}
              step="any"
              placeholder="116.0952"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="area" className="mb-1 block text-sm font-medium text-gray-700">
              Luas (km²)
            </label>
            <input
              type="number"
              id="area"
              name="area"
              value={formData.area === 0 ? '' : formData.area}
              onChange={handleChange}
              step="any"
              min="0"
              placeholder="0"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="luasHektar" className="mb-1 block text-sm font-medium text-gray-700">
              Luas (Hektar)
            </label>
            <input
              type="number"
              id="luasHektar"
              name="luasHektar"
              value={formData.luasHektar ?? ''}
              onChange={handleChange}
              step="any"
              min="0"
              placeholder="Opsional"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Statistics & IDM */}
      <div className="rounded-xl bg-white p-6 shadow-sm">
        <h2 className="mb-4 text-lg font-semibold text-gray-800">Statistik & IDM</h2>
        
        <div className="grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="population" className="mb-1 block text-sm font-medium text-gray-700">
              Populasi
            </label>
            <input
              type="number"
              id="population"
              name="population"
              value={formData.population === 0 ? '' : formData.population}
              onChange={handleChange}
              min="0"
              placeholder="0"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="povertyRate" className="mb-1 block text-sm font-medium text-gray-700">
              Tingkat Kemiskinan (%)
            </label>
            <input
              type="number"
              id="povertyRate"
              name="povertyRate"
              value={formData.povertyRate ?? ''}
              onChange={handleChange}
              step="any"
              min="0"
              max="100"
              placeholder="0-100"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          <div>
            <label htmlFor="idmStatus" className="mb-1 block text-sm font-medium text-gray-700">
              Status IDM <span className="text-red-500">*</span>
            </label>
            <select
              id="idmStatus"
              name="idmStatus"
              value={formData.idmStatus}
              onChange={handleChange}
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            >
              {IDM_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="idmScore" className="mb-1 block text-sm font-medium text-gray-700">
              Skor IDM
            </label>
            <input
              type="number"
              id="idmScore"
              name="idmScore"
              value={formData.idmScore === 0 ? '' : formData.idmScore}
              onChange={handleChange}
              step="any"
              min="0"
              max="1"
              placeholder="0-1"
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
            <p className="mt-1 text-xs text-gray-500">Nilai antara 0 dan 1</p>
          </div>
        </div>
      </div>

      {/* Form Actions - Only show for create mode */}
      {mode === 'create' && (
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isSubmitting}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Menyimpan...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Tambah Desa
              </>
            )}
          </button>
        </div>
      )}
    </form>
  );
}
