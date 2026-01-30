import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';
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
        <h1 className="mt-4 text-2xl font-bold text-gray-800">Edit Desa</h1>
        <p className="text-gray-500">
          Perbarui informasi untuk <span className="font-medium">{result.data.name}</span>
        </p>
      </div>

        <Link
          href="/admin/villages"
          className="mb-4 inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali
        </Link>
      {/* Form */}
      <EditVillageForm initialData={result.data} />
    </div>
  );
}
