'use client';

/**
 * Image Upload Component - For village profile image
 */

import { useState, useRef, useEffect, ChangeEvent } from 'react';
import { Upload, X, Image as ImageIcon, Loader2 } from 'lucide-react';
import Image from 'next/image';

interface ImageUploadProps {
  villageId: string;
  initialImage?: string | null;
  onImageChange: (imageUrl: string | null) => void;
}

export function ImageUpload({ villageId, initialImage, onImageChange }: ImageUploadProps) {
  const [image, setImage] = useState<string | null>(initialImage || null);
  const [isUploading, setIsUploading] = useState(false);
  const [preview, setPreview] = useState<string | null>(initialImage || null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Update preview when initialImage changes
  useEffect(() => {
    setImage(initialImage || null);
    setPreview(initialImage || null);
  }, [initialImage]);

  const handleFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      alert('Hanya file gambar yang diperbolehkan');
      return;
    }

    // Validate file size (5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert('Ukuran file maksimal 5MB');
      return;
    }

    // Show preview
    const reader = new FileReader();
    reader.onload = () => {
      setPreview(reader.result as string);
    };
    reader.readAsDataURL(file);

    // Upload to server
    setIsUploading(true);
    try {
      const formData = new FormData();
      formData.append('image', file);
      formData.append('villageId', villageId);

      const response = await fetch('/api/upload/village-image', {
        method: 'POST',
        body: formData,
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || 'Upload failed');
      }

      const data = await response.json();
      setImage(data.url);
      setPreview(data.url);
      onImageChange(data.url);
    } catch (error) {
      console.error('Upload error:', error);
      alert(error instanceof Error ? error.message : 'Gagal upload gambar');
      setPreview(image); // Revert to previous image
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemove = async () => {
    if (!image) return;

    const confirmed = confirm('Hapus foto profil desa?');
    if (!confirmed) return;

    try {
      // Delete from server
      await fetch(`/api/upload/village-image?url=${encodeURIComponent(image)}`, {
        method: 'DELETE',
      });

      setImage(null);
      setPreview(null);
      onImageChange(null);
      
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (error) {
      console.error('Delete error:', error);
      alert('Gagal menghapus gambar');
    }
  };

  return (
    <div className="rounded-lg border border-gray-200 bg-gray-50 p-4">
      <label className="mb-2 block text-sm font-medium text-gray-700">
        Foto Profil Desa
      </label>
      
      {preview ? (
        <div className="space-y-3">
          <div className="relative aspect-4/3 w-full max-w-md overflow-hidden rounded-lg bg-gray-100">
            <Image
              src={preview}
              alt="Village profile"
              fill
              className="object-cover"
              sizes="(max-width: 768px) 100vw, 400px"
            />
            {isUploading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <Loader2 className="h-8 w-8 animate-spin text-white" />
              </div>
            )}
          </div>
          
          {!isUploading && (
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 rounded-lg border border-blue-300 bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700 transition hover:bg-blue-100"
              >
                <Upload className="h-4 w-4" />
                Ganti Gambar
              </button>
              <button
                type="button"
                onClick={handleRemove}
                className="flex items-center gap-2 rounded-lg border border-red-300 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition hover:bg-red-100"
              >
                <X className="h-4 w-4" />
                Hapus Foto
              </button>
            </div>
          )}
        </div>
      ) : (
        <div
          onClick={() => fileInputRef.current?.click()}
          className="flex aspect-4/3 w-full max-w-md cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-white transition hover:border-blue-400 hover:bg-blue-50"
        >
          {isUploading ? (
            <>
              <Loader2 className="mb-2 h-8 w-8 animate-spin text-blue-500" />
              <p className="text-sm text-gray-600">Mengupload...</p>
            </>
          ) : (
            <>
              <ImageIcon className="mb-2 h-8 w-8 text-gray-400" />
              <p className="mb-1 text-sm font-medium text-gray-700">
                Klik untuk upload foto
              </p>
              <p className="text-xs text-gray-500">
                PNG, JPG, WebP (Max. 5MB)
              </p>
            </>
          )}
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileSelect}
        className="hidden"
        disabled={isUploading}
      />

      <p className="mt-2 text-xs text-gray-500">
        Gambar akan ditampilkan di detail desa dan peta
      </p>
    </div>
  );
}
