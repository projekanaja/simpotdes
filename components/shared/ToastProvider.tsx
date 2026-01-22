'use client';

import {
  createContext,
  useContext,
  useState,
  useCallback,
  ReactNode,
} from 'react';
import { ToastContainer, ToastProps, ToastType } from './Toast';

interface ToastOptions {
  title: string;
  message?: string;
  duration?: number;
  type?: ToastType;
}

interface ToastContextType {
  /**
   * Show a toast notification
   */
  toast: (options: ToastOptions) => string;
  
  /**
   * Shorthand for success toast
   */
  success: (title: string, message?: string) => string;
  
  /**
   * Shorthand for error toast
   */
  error: (title: string, message?: string) => string;
  
  /**
   * Shorthand for warning toast
   */
  warning: (title: string, message?: string) => string;
  
  /**
   * Shorthand for info toast
   */
  info: (title: string, message?: string) => string;
  
  /**
   * Show a loading toast (persistent until dismissed)
   */
  loading: (title: string, message?: string) => string;
  
  /**
   * Dismiss a specific toast by ID
   */
  dismiss: (id: string) => void;
  
  /**
   * Dismiss all toasts
   */
  dismissAll: () => void;
  
  /**
   * Update an existing toast (useful for loading -> success/error flow)
   */
  update: (id: string, options: Partial<ToastOptions>) => void;
  
  /**
   * Promise-based toast: shows loading, then success/error based on result
   */
  promise: <T>(
    promise: Promise<T>,
    options: {
      loading: string;
      success: string | ((data: T) => string);
      error: string | ((err: unknown) => string);
    }
  ) => Promise<T>;
}

const ToastContext = createContext<ToastContextType | null>(null);

let toastIdCounter = 0;
function generateId() {
  return `toast-${++toastIdCounter}-${Date.now()}`;
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastProps[]>([]);

  const addToast = useCallback((options: ToastOptions): string => {
    const id = generateId();
    const newToast: ToastProps = {
      id,
      type: options.type || 'info',
      title: options.title,
      message: options.message,
      duration: options.duration ?? 5000,
    };
    
    setToasts((prev) => [...prev, newToast]);
    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const dismissAll = useCallback(() => {
    setToasts([]);
  }, []);

  const update = useCallback((id: string, options: Partial<ToastOptions>) => {
    setToasts((prev) =>
      prev.map((t) =>
        t.id === id
          ? {
              ...t,
              ...(options.type && { type: options.type }),
              ...(options.title && { title: options.title }),
              ...(options.message !== undefined && { message: options.message }),
              ...(options.duration !== undefined && { duration: options.duration }),
            }
          : t
      )
    );
  }, []);

  const toast = useCallback((options: ToastOptions) => addToast(options), [addToast]);
  
  const success = useCallback(
    (title: string, message?: string) => addToast({ type: 'success', title, message }),
    [addToast]
  );
  
  const error = useCallback(
    (title: string, message?: string) => addToast({ type: 'error', title, message, duration: 7000 }),
    [addToast]
  );
  
  const warning = useCallback(
    (title: string, message?: string) => addToast({ type: 'warning', title, message }),
    [addToast]
  );
  
  const info = useCallback(
    (title: string, message?: string) => addToast({ type: 'info', title, message }),
    [addToast]
  );
  
  const loading = useCallback(
    (title: string, message?: string) => addToast({ type: 'loading', title, message, duration: 0 }),
    [addToast]
  );

  const promiseToast = useCallback(
    async <T,>(
      promise: Promise<T>,
      options: {
        loading: string;
        success: string | ((data: T) => string);
        error: string | ((err: unknown) => string);
      }
    ): Promise<T> => {
      const id = addToast({ type: 'loading', title: options.loading, duration: 0 });
      
      try {
        const result = await promise;
        const successMessage = typeof options.success === 'function' 
          ? options.success(result) 
          : options.success;
        update(id, { type: 'success', title: successMessage, duration: 5000 });
        return result;
      } catch (err) {
        const errorMessage = typeof options.error === 'function' 
          ? options.error(err) 
          : options.error;
        update(id, { type: 'error', title: errorMessage, duration: 7000 });
        throw err;
      }
    },
    [addToast, update]
  );

  const contextValue: ToastContextType = {
    toast,
    success,
    error,
    warning,
    info,
    loading,
    dismiss,
    dismissAll,
    update,
    promise: promiseToast,
  };

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <ToastContainer toasts={toasts} onClose={dismiss} />
    </ToastContext.Provider>
  );
}

/**
 * Hook to use toast notifications
 * @example
 * const toast = useToast();
 * toast.success('Data berhasil disimpan');
 * toast.error('Gagal menyimpan', 'Silakan coba lagi');
 * toast.promise(saveData(), {
 *   loading: 'Menyimpan...',
 *   success: 'Berhasil disimpan!',
 *   error: 'Gagal menyimpan'
 * });
 */
export function useToast(): ToastContextType {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
