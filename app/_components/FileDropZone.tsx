/**
 * FileDropZone - Reusable drag & drop file upload component
 */

'use client';

import { useState, useCallback, type ReactNode } from 'react';
import { Upload, X, type LucideIcon } from 'lucide-react';

export interface FileDropZoneProps {
  /** Accepted file types (e.g., ".xlsx,.csv") */
  accept: string;
  /** Text shown for accepted formats */
  acceptText: string;
  /** Max file size text (e.g., "Max 10MB") */
  maxSizeText?: string;
  /** Icon to display when no file is selected */
  emptyIcon?: ReactNode;
  /** Icon to display when file is selected */
  fileIcon?: ReactNode;
  /** Callback when a valid file is selected */
  onFileSelect: (file: File) => void;
  /** Callback when file is cleared */
  onFileClear?: () => void;
  /** Custom file validator */
  validateFile?: (file: File) => boolean;
  /** Error message when validation fails */
  invalidFileMessage?: string;
  /** Currently selected file */
  file: File | null;
  /** Additional info to display below file name */
  fileInfo?: string;
  /** Error message from parent */
  errorMessage?: string;
  /** Clear error message */
  onErrorClear?: () => void;
}

export function FileDropZone({
  accept,
  acceptText,
  maxSizeText = 'Max 10MB',
  emptyIcon,
  fileIcon,
  onFileSelect,
  onFileClear,
  validateFile,
  invalidFileMessage = 'Format file tidak didukung',
  file,
  fileInfo,
  errorMessage,
  onErrorClear,
}: FileDropZoneProps) {
  const [isDragging, setIsDragging] = useState(false);
  const [internalError, setInternalError] = useState('');

  const displayError = errorMessage || internalError;

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const processFile = useCallback((selectedFile: File) => {
    setInternalError('');
    onErrorClear?.();

    if (validateFile && !validateFile(selectedFile)) {
      setInternalError(invalidFileMessage);
      return;
    }

    onFileSelect(selectedFile);
  }, [validateFile, invalidFileMessage, onFileSelect, onErrorClear]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) {
      processFile(droppedFile);
    }
  }, [processFile]);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      processFile(selectedFile);
    }
    // Reset input value to allow selecting the same file again
    e.target.value = '';
  }, [processFile]);

  const handleClear = useCallback(() => {
    setInternalError('');
    onErrorClear?.();
    onFileClear?.();
  }, [onFileClear, onErrorClear]);

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-4">
      {/* Drop Zone */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`relative rounded-lg border-2 border-dashed p-8 text-center transition ${
          isDragging 
            ? 'border-blue-500 bg-blue-50' 
            : 'border-gray-300 hover:border-gray-400'
        }`}
      >
        {!file ? (
          <>
            {emptyIcon || <Upload className="mx-auto h-12 w-12 text-gray-400" />}
            <p className="mt-4 text-gray-600">
              Drag & drop file di sini, atau{' '}
              <label className="cursor-pointer text-blue-600 hover:underline">
                pilih file
                <input
                  type="file"
                  accept={accept}
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
            </p>
            <p className="mt-2 text-sm text-gray-400">
              Format: {acceptText} ({maxSizeText})
            </p>
          </>
        ) : (
          <div className="flex items-center justify-center gap-4">
            {fileIcon || <Upload className="h-12 w-12 text-emerald-500" />}
            <div className="text-left">
              <p className="font-medium text-gray-800">{file.name}</p>
              <p className="text-sm text-gray-500">
                {formatFileSize(file.size)}
                {fileInfo && ` • ${fileInfo}`}
              </p>
            </div>
            <button
              onClick={handleClear}
              className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              type="button"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        )}
      </div>

      {/* Error Message */}
      {displayError && (
        <ErrorAlert message={displayError} />
      )}
    </div>
  );
}

// Sub-components for status messages
export function ErrorAlert({ message }: { message: string }) {
  return (
    <div className="flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-600">
      <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span className="text-sm">{message}</span>
    </div>
  );
}

export function SuccessAlert({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <div className="rounded-lg bg-emerald-50 p-4 text-emerald-700">
      <div className="flex items-center gap-2">
        <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
          <polyline points="22 4 12 14.01 9 11.01" />
        </svg>
        <span className="font-medium">{message}</span>
      </div>
      {children}
    </div>
  );
}

export function WarningBox({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="rounded-xl bg-amber-50 p-6">
      <h3 className="mb-2 font-semibold text-amber-800">{title}</h3>
      <ul className="space-y-1 text-sm text-amber-700">
        {items.map((item, index) => (
          <li key={index}>• {item}</li>
        ))}
      </ul>
    </div>
  );
}
