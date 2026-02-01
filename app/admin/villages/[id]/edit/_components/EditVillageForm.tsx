'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Save, Loader2 } from 'lucide-react';
import { updateVillage } from '@/actions/village-actions';
import { saveVillageCustomFields, FormTemplateData } from '@/actions/custom-fields-actions';
import { VillageForm, VillageFormData } from '../../../_components/VillageForm';
import { DynamicFieldsSection, CustomField, FieldTemplate } from '../../../_components/DynamicFieldsSection';
import { useToast } from '@/components/shared';

interface EditVillageFormProps {
  initialData: VillageFormData;
  initialCustomFields: CustomField[];
  fieldTemplates: FieldTemplate[];
  formTemplates: FormTemplateData[];
}

export function EditVillageForm({ initialData, initialCustomFields, fieldTemplates, formTemplates }: EditVillageFormProps) {
  const router = useRouter();
  const toast = useToast();
  const [customFields, setCustomFields] = useState<CustomField[]>(initialCustomFields);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState<VillageFormData>(initialData);

  // Save all data (village + custom fields)
  const handleSaveAll = async () => {
    setIsSubmitting(true);

    try {
      // Save village data
      const villageResult = await updateVillage(initialData.id, {
        name: formData.name,
        districtName: formData.districtName,
        regencyName: formData.regencyName,
        provinceName: formData.provinceName,
        tipeAdministrasi: formData.tipeAdministrasi,
        kodeBpsDesa: formData.kodeBpsDesa,
        kodePumDesa: formData.kodePumDesa,
        kodeBpsKecamatan: formData.kodeBpsKecamatan,
        kodePumKecamatan: formData.kodePumKecamatan,
        kodeBpsKabupaten: formData.kodeBpsKabupaten,
        kodeKabupaten: formData.kodeKabupaten,
        kodeBpsProvinsi: formData.kodeBpsProvinsi,
        kodePumProvinsi: formData.kodePumProvinsi,
        centerLat: formData.centerLat,
        centerLng: formData.centerLng,
        population: formData.population,
        area: formData.area,
        luasHektar: formData.luasHektar,
        idmStatus: formData.idmStatus,
        idmScore: formData.idmScore,
        povertyRate: formData.povertyRate,
        profileImage: formData.profileImage,
      });

      if (!villageResult.success) {
        toast.error('Gagal Menyimpan Data', villageResult.error || 'Terjadi kesalahan');
        return;
      }

      // Save custom fields
      const customFieldsResult = await saveVillageCustomFields(initialData.id, customFields);
      
      if (!customFieldsResult.success) {
        toast.error('Peringatan', 'Data desa tersimpan, tapi informasi tambahan gagal disimpan');
      } else {
        toast.success('Data Berhasil Disimpan', `${formData.name} telah diperbarui`);
      }

      router.push('/admin/villages');
      router.refresh();
    } catch (err) {
      toast.error('Kesalahan Sistem', 'Terjadi kesalahan yang tidak terduga');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <VillageForm 
        mode="edit" 
        initialData={initialData}
        onChange={setFormData}
      />
      
      {/* Dynamic Fields Section */}
      <DynamicFieldsSection
        initialFields={customFields}
        availableTemplates={fieldTemplates}
        formTemplates={formTemplates}
        onFieldsChange={setCustomFields}
      />

      {/* Save Button - After Dynamic Fields */}
      <div className="flex justify-end">
        <button
          type="button"
          onClick={handleSaveAll}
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
              Simpan Perubahan
            </>
          )}
        </button>
      </div>
    </div>
  );
}
