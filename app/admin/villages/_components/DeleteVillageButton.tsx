'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useToast, useConfirm } from '@/components/shared';
import { deleteVillage } from '@/actions/village-actions';

interface DeleteVillageButtonProps {
  villageId: string;
  villageName: string;
}

export function DeleteVillageButton({ villageId, villageName }: DeleteVillageButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, ConfirmDialog } = useConfirm();

  const handleDelete = () => {
    confirm({
      title: 'Hapus Data Desa?',
      message: (
        <p>
          Anda yakin ingin menghapus desa <strong>{villageName}</strong>?
          <br />
          <span className="text-red-600">Tindakan ini tidak dapat dibatalkan.</span>
        </p>
      ),
      variant: 'danger',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      onConfirm: async () => {
        const result = await deleteVillage(villageId);
        
        if (result.success) {
          toast.success('Desa Berhasil Dihapus', `${villageName} telah dihapus dari database.`);
          router.refresh();
        } else {
          toast.error('Gagal Menghapus', result.error || 'Terjadi kesalahan saat menghapus data');
        }
      },
    });
  };

  return (
    <>
      <button
        onClick={handleDelete}
        className="rounded p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
        title="Hapus"
      >
        <Trash2 className="h-4 w-4" />
      </button>
      <ConfirmDialog />
    </>
  );
}
