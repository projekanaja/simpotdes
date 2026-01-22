/**
 * UploadButton - Reusable upload/submit button with loading state
 */

'use client';

import { type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type UploadStatus = 'idle' | 'uploading' | 'success' | 'error';

export interface UploadButtonProps {
  /** Button label */
  label: string;
  /** Loading label */
  loadingLabel?: string;
  /** Current upload status */
  status: UploadStatus;
  /** Click handler */
  onClick: () => void;
  /** Disable button */
  disabled?: boolean;
  /** Show button only when status is not success */
  hideOnSuccess?: boolean;
  /** Additional class names */
  className?: string;
  /** Button variant */
  variant?: 'primary' | 'secondary' | 'danger';
}

const variantStyles = {
  primary: 'bg-blue-600 text-white hover:bg-blue-700 disabled:bg-blue-400',
  secondary: 'bg-gray-100 text-gray-700 hover:bg-gray-200 disabled:bg-gray-100',
  danger: 'bg-red-600 text-white hover:bg-red-700 disabled:bg-red-400',
};

export function UploadButton({
  label,
  loadingLabel = 'Memproses...',
  status,
  onClick,
  disabled,
  hideOnSuccess = true,
  className,
  variant = 'primary',
}: UploadButtonProps) {
  if (hideOnSuccess && status === 'success') {
    return null;
  }

  const isLoading = status === 'uploading';

  return (
    <button
      onClick={onClick}
      disabled={disabled || isLoading}
      className={cn(
        'w-full rounded-lg py-3 font-medium transition disabled:cursor-not-allowed',
        variantStyles[variant],
        className
      )}
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2">
          <LoadingSpinner />
          {loadingLabel}
        </span>
      ) : (
        label
      )}
    </button>
  );
}

export function LoadingSpinner({ className }: { className?: string }) {
  return (
    <div 
      className={cn(
        'h-5 w-5 animate-spin rounded-full border-2 border-current border-t-transparent',
        className
      )} 
    />
  );
}
