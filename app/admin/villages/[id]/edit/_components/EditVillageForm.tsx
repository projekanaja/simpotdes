'use client';

import { updateVillage } from '@/actions/village-actions';
import { VillageForm, VillageFormData } from '../../../_components/VillageForm';

interface EditVillageFormProps {
  initialData: VillageFormData;
}

export function EditVillageForm({ initialData }: EditVillageFormProps) {
  const handleSubmit = async (data: VillageFormData) => {
    return updateVillage(initialData.id, {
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
      profileImage: data.profileImage,
    });
  };

  return (
    <VillageForm 
      mode="edit" 
      initialData={initialData}
      onSubmit={handleSubmit} 
    />
  );
}
