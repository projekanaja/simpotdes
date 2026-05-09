'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateUserRole } from '@/actions/user-actions';
import { useToast } from '@/components/shared';

type UserRole = 'ADMIN' | 'RESEARCHER' | 'USER';

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'ADMIN', label: 'Admin' },
  { value: 'RESEARCHER', label: 'Researcher' },
  { value: 'USER', label: 'User' },
];

interface RoleSelectProps {
  userId: string;
  currentRole: UserRole;
  userName: string;
  disabled?: boolean;
}

export function RoleSelect({
  userId,
  currentRole,
  userName,
  disabled = false,
}: RoleSelectProps) {
  const router = useRouter();
  const toast = useToast();
  const [value, setValue] = useState<UserRole>(currentRole);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = async (nextRole: UserRole) => {
    if (nextRole === value) return;

    setValue(nextRole);
    setIsSubmitting(true);

    const result = await updateUserRole({
      userId,
      role: nextRole,
    });

    if (result.success) {
      toast.success('Role Berhasil Diperbarui', `Role untuk ${userName} diubah menjadi ${nextRole}.`);
      router.refresh();
    } else {
      setValue(currentRole);
      toast.error('Gagal Mengubah Role', result.error || 'Terjadi kesalahan saat memperbarui role');
    }

    setIsSubmitting(false);
  };

  return (
    <select
      value={value}
      disabled={disabled || isSubmitting}
      onChange={(e) => handleChange(e.target.value as UserRole)}
      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500 disabled:cursor-not-allowed disabled:bg-gray-100 disabled:text-gray-400"
    >
      {ROLE_OPTIONS.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
