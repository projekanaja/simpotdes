'use client';

import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { deleteUser } from '@/actions/user-actions';
import { useConfirm, useToast } from '@/components/shared';

interface DeleteUserButtonProps {
  userId: string;
  userName: string;
  disabled?: boolean;
}

export function DeleteUserButton({
  userId,
  userName,
  disabled = false,
}: DeleteUserButtonProps) {
  const router = useRouter();
  const toast = useToast();
  const { confirm, ConfirmDialog } = useConfirm();

  const handleDelete = () => {
    if (disabled) return;

    confirm({
      title: 'Hapus Pengguna?',
      message: (
        <p>
          Anda yakin ingin menghapus akun <strong>{userName}</strong>?
          <br />
          <span className="text-red-600">Tindakan ini tidak dapat dibatalkan.</span>
        </p>
      ),
      variant: 'danger',
      confirmText: 'Ya, Hapus',
      cancelText: 'Batal',
      onConfirm: async () => {
        const result = await deleteUser({ userId });

        if (result.success) {
          toast.success('Pengguna Berhasil Dihapus', `${userName} telah dihapus dari sistem.`);
          router.refresh();
        } else {
          toast.error('Gagal Menghapus Pengguna', result.error || 'Terjadi kesalahan saat menghapus akun');
        }
      },
    });
  };

  return (
    <>
      <button
        onClick={handleDelete}
        disabled={disabled}
        className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 transition hover:bg-red-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400"
      >
        <span className="flex items-center gap-2">
          <Trash2 className="h-4 w-4" />
          Hapus
        </span>
      </button>
      <ConfirmDialog />
    </>
  );
}
