'use client';

import { VillageForm } from '../_components/VillageForm';
import { createVillage } from '@/actions/village-actions';
import type { VillageFormData } from '../_components/VillageForm';

export default function NewVillagePage() {
  const handleSubmit = async (data: VillageFormData) => {
    return createVillage({
      id: data.id,
      name: data.name,
      districtName: data.districtName,
      regencyName: data.regencyName,
      provinceName: data.provinceName,
      tipeAdministrasi: data.tipeAdministrasi,
      kodeBpsDesa: data.kodeBpsDesa,
      kodePumDesa: data.kodePumDesa,
      kodeBpsKecamatan: data.kodeBpsKecamatan,
      kodePumKecamatan: data.kodePumKecamatan,
      kodeBpsKabupaten: data.kodeBpsKabupaten,
      kodeKabupaten: data.kodeKabupaten,
      kodeBpsProvinsi: data.kodeBpsProvinsi,
      kodePumProvinsi: data.kodePumProvinsi,
      centerLat: data.centerLat,
      centerLng: data.centerLng,
      population: data.population,
      area: data.area,
      luasHektar: data.luasHektar,
      idmStatus: data.idmStatus,
      idmScore: data.idmScore,
      povertyRate: data.povertyRate,
    });
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Tambah Desa Baru</h1>
        <p className="text-gray-500">Masukkan informasi desa baru ke dalam sistem</p>
      </div>

      {/* Form */}
      <VillageForm mode="create" onSubmit={handleSubmit} />
    </div>
  );
}
