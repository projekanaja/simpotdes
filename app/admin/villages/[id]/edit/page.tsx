import { notFound } from 'next/navigation';
import { getVillageFullDetails } from '@/actions/village-actions';
import { EditVillageForm } from './_components/EditVillageForm';

interface PageProps {
  params: Promise<{
    id: string;
  }>;
}

export default async function EditVillagePage({ params }: PageProps) {
  const { id } = await params;
  
  const result = await getVillageFullDetails(id);
  
  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">Edit Desa</h1>
        <p className="text-gray-500">
          Perbarui informasi untuk <span className="font-medium">{result.data.name}</span>
        </p>
      </div>

      {/* Form */}
      <EditVillageForm initialData={result.data} />
    </div>
  );
}
