import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
import { getVillageFullDetails } from '@/actions/village-actions';
import { getVillageCustomFields, getFieldTemplates, getFormTemplates } from '@/actions/custom-fields-actions';
import { EditVillageForm } from './_components/EditVillageForm';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditVillagePage({ params }: PageProps) {
  const { id } = await params;
  
  // Fetch village data, custom fields, and templates in parallel
  const [villageResult, customFieldsResult, templatesResult, formTemplatesResult] = await Promise.all([
    getVillageFullDetails(id),
    getVillageCustomFields(id),
    getFieldTemplates(),
    getFormTemplates(),
  ]);
  
  if (!villageResult.success || !villageResult.data) {
    notFound();
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <Link
          href="/admin/villages"
          className="mb-4 inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
        <h1 className="mt-4 text-2xl font-bold text-gray-800">Edit Desa</h1>
        <p className="text-gray-500">
          Perbarui informasi untuk <span className="font-medium">{villageResult.data.name}</span>
        </p>
      </div>

      {/* Form */}
      <EditVillageForm 
        initialData={villageResult.data}
        initialCustomFields={customFieldsResult.data || []}
        fieldTemplates={templatesResult.data || []}
        formTemplates={formTemplatesResult.data || []}
      />
    </div>
  );
}
