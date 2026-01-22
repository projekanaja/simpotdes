'use client';

import { useState, useCallback, ReactNode } from 'react';
import { X, AlertTriangle, Trash2, Loader2 } from 'lucide-react';

export interface ConfirmDialogOptions {
  title: string;
  message: string | ReactNode;
  confirmText?: string;
  cancelText?: string;
  variant?: 'danger' | 'warning' | 'info';
  onConfirm: () => Promise<void> | void;
  onCancel?: () => void;
}

interface ConfirmDialogState extends ConfirmDialogOptions {
  isOpen: boolean;
  isLoading: boolean;
}

const VARIANT_STYLES = {
  danger: {
    icon: <Trash2 className="h-6 w-6 text-red-500" />,
    iconBg: 'bg-red-100',
    button: 'bg-red-600 hover:bg-red-700 focus:ring-red-500',
  },
  warning: {
    icon: <AlertTriangle className="h-6 w-6 text-amber-500" />,
    iconBg: 'bg-amber-100',
    button: 'bg-amber-600 hover:bg-amber-700 focus:ring-amber-500',
  },
  info: {
    icon: <AlertTriangle className="h-6 w-6 text-blue-500" />,
    iconBg: 'bg-blue-100',
    button: 'bg-blue-600 hover:bg-blue-700 focus:ring-blue-500',
  },
};

function ConfirmDialogUI({ 
  isOpen, 
  isLoading,
  title, 
  message, 
  confirmText = 'Konfirmasi',
  cancelText = 'Batal',
  variant = 'danger',
  onConfirm, 
  onCancel,
  onClose,
}: ConfirmDialogState & { onClose: () => void }) {
  const styles = VARIANT_STYLES[variant];

  const handleConfirm = async () => {
    await onConfirm();
  };

  const handleCancel = () => {
    onCancel?.();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black/50 transition-opacity"
        onClick={isLoading ? undefined : handleCancel}
      />
      
      {/* Dialog */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative w-full max-w-md transform overflow-hidden rounded-xl bg-white shadow-xl transition-all">
          {/* Close button */}
          {!isLoading && (
            <button
              onClick={handleCancel}
              className="absolute right-4 top-4 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          )}
          
          <div className="p-6">
            {/* Icon */}
            <div className={`mx-auto flex h-12 w-12 items-center justify-center rounded-full ${styles.iconBg}`}>
              {styles.icon}
            </div>
            
            {/* Content */}
            <div className="mt-4 text-center">
              <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
              <div className="mt-2 text-sm text-gray-600">
                {message}
              </div>
            </div>
            
            {/* Actions */}
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isLoading}
                className="flex-1 rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
              >
                {cancelText}
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={isLoading}
                className={`flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white transition focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 ${styles.button}`}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Memproses...
                  </>
                ) : (
                  confirmText
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/**
 * Hook for confirmation dialogs
 * @example
 * const { confirm, ConfirmDialog } = useConfirm();
 * 
 * const handleDelete = () => {
 *   confirm({
 *     title: 'Hapus Data?',
 *     message: 'Data yang dihapus tidak dapat dikembalikan.',
 *     variant: 'danger',
 *     confirmText: 'Hapus',
 *     onConfirm: async () => {
 *       await deleteData();
 *       toast.success('Data berhasil dihapus');
 *     }
 *   });
 * };
 * 
 * return (
 *   <>
 *     <button onClick={handleDelete}>Delete</button>
 *     <ConfirmDialog />
 *   </>
 * );
 */
export function useConfirm() {
  const [state, setState] = useState<ConfirmDialogState>({
    isOpen: false,
    isLoading: false,
    title: '',
    message: '',
    onConfirm: async () => {},
  });

  const confirm = useCallback((options: ConfirmDialogOptions) => {
    setState({
      isOpen: true,
      isLoading: false,
      ...options,
    });
  }, []);

  const close = useCallback(() => {
    setState((prev) => ({ ...prev, isOpen: false, isLoading: false }));
  }, []);

  const handleConfirm = useCallback(async () => {
    setState((prev) => ({ ...prev, isLoading: true }));
    try {
      await state.onConfirm();
      close();
    } catch (error) {
      setState((prev) => ({ ...prev, isLoading: false }));
      throw error;
    }
  }, [state.onConfirm, close]);

  const ConfirmDialog = useCallback(
    () => (
      <ConfirmDialogUI
        {...state}
        onConfirm={handleConfirm}
        onClose={close}
      />
    ),
    [state, handleConfirm, close]
  );

  return { confirm, ConfirmDialog };
}
