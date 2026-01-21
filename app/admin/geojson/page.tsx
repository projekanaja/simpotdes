/**
 * GeoJSON Manager Page - Upload and manage village boundaries
 * Client Component with file upload and preview
 */

'use client';

import { useState, useCallback } from 'react';
import { Upload, Map, CheckCircle2, AlertCircle, X, Eye, Trash2 } from 'lucide-react';

export default function GeoJSONPage() {
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [previewData, setPreviewData] = useState<{ featureCount: number; bounds: string } | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile && (droppedFile.name.endsWith('.geojson') || droppedFile.name.endsWith('.json'))) {
      processFile(droppedFile);
    } else {
      setErrorMessage('Format file tidak didukung. Gunakan .geojson atau .json');
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && (selectedFile.name.endsWith('.geojson') || selectedFile.name.endsWith('.json'))) {
      processFile(selectedFile);
    } else {
      setErrorMessage('Format file tidak didukung. Gunakan .geojson atau .json');
    }
  }, []);

  const processFile = async (file: File) => {
    setFile(file);
    setUploadStatus('idle');
    setErrorMessage('');

    try {
      const text = await file.text();
      const geojson = JSON.parse(text);
      
      if (geojson.type !== 'FeatureCollection') {
        throw new Error('File harus berupa GeoJSON FeatureCollection');
      }

      setPreviewData({
        featureCount: geojson.features?.length || 0,
        bounds: 'Lombok, NTB' // Simplified for now
      });
    } catch {
      setErrorMessage('File GeoJSON tidak valid');
      setFile(null);
      setPreviewData(null);
    }
  };

  const handleUpload = async () => {
    if (!file) return;

    setUploadStatus('uploading');
    
    // TODO: Implement actual upload logic
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    setUploadStatus('success');
  };

  const clearFile = () => {
    setFile(null);
    setUploadStatus('idle');
    setErrorMessage('');
    setPreviewData(null);
  };

  // Mock uploaded boundaries
  const uploadedBoundaries = [
    { id: 1, name: 'Batas Desa Lombok Barat', featureCount: 112, uploadedAt: '2026-01-20', size: '2.4 MB' },
    { id: 2, name: 'Batas Desa Lombok Tengah', featureCount: 127, uploadedAt: '2026-01-18', size: '2.8 MB' },
  ];

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">GeoJSON Manager</h1>
        <p className="text-gray-500">Upload dan kelola data batas wilayah desa</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Upload Area */}
        <div className="lg:col-span-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Upload GeoJSON</h2>
            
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
                  <Map className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-4 text-gray-600">
                    Drag & drop file GeoJSON di sini, atau{' '}
                    <label className="cursor-pointer text-blue-600 hover:underline">
                      pilih file
                      <input
                        type="file"
                        accept=".geojson,.json"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                  </p>
                  <p className="mt-2 text-sm text-gray-400">
                    Format: GeoJSON FeatureCollection (Max 50MB)
                  </p>
                </>
              ) : (
                <div className="flex items-center justify-center gap-4">
                  <Map className="h-12 w-12 text-emerald-500" />
                  <div className="text-left">
                    <p className="font-medium text-gray-800">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024 / 1024).toFixed(2)} MB
                      {previewData && ` • ${previewData.featureCount} fitur`}
                    </p>
                  </div>
                  <button
                    onClick={clearFile}
                    className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>

            {/* Preview Info */}
            {previewData && (
              <div className="mt-4 rounded-lg bg-blue-50 p-4">
                <h3 className="font-medium text-blue-800">Preview Data</h3>
                <div className="mt-2 grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-blue-600">Jumlah Fitur:</span>
                    <span className="ml-2 font-medium text-blue-900">{previewData.featureCount}</span>
                  </div>
                  <div>
                    <span className="text-blue-600">Area:</span>
                    <span className="ml-2 font-medium text-blue-900">{previewData.bounds}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Error Message */}
            {errorMessage && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-600">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">{errorMessage}</span>
              </div>
            )}

            {/* Upload Status */}
            {uploadStatus === 'success' && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-emerald-50 p-3 text-emerald-600">
                <CheckCircle2 className="h-5 w-5" />
                <span className="text-sm">GeoJSON berhasil diupload! Batas wilayah telah diperbarui.</span>
              </div>
            )}

            {/* Upload Button */}
            {file && uploadStatus !== 'success' && (
              <button
                onClick={handleUpload}
                disabled={uploadStatus === 'uploading'}
                className="mt-4 w-full rounded-lg bg-blue-600 py-3 font-medium text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-400"
              >
                {uploadStatus === 'uploading' ? (
                  <span className="flex items-center justify-center gap-2">
                    <div className="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    Memproses...
                  </span>
                ) : (
                  'Upload & Proses GeoJSON'
                )}
              </button>
            )}
          </div>

          {/* Uploaded Files List */}
          <div className="mt-6 rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Data Batas Wilayah Terupload</h2>
            
            <div className="space-y-3">
              {uploadedBoundaries.map((boundary) => (
                <div key={boundary.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-4">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-emerald-100 p-2">
                      <Map className="h-5 w-5 text-emerald-600" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-800">{boundary.name}</p>
                      <p className="text-sm text-gray-500">
                        {boundary.featureCount} desa • {boundary.size} • {boundary.uploadedAt}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button className="rounded p-2 text-gray-400 hover:bg-blue-50 hover:text-blue-600" title="Preview">
                      <Eye className="h-4 w-4" />
                    </button>
                    <button className="rounded p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Instructions */}
        <div className="space-y-6">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Format GeoJSON</h2>
            <p className="mb-3 text-sm text-gray-600">
              File GeoJSON harus berupa FeatureCollection dengan properti berikut:
            </p>
            <div className="rounded-lg bg-gray-900 p-4 text-xs text-gray-300">
              <pre>{`{
  "type": "FeatureCollection",
  "features": [{
    "type": "Feature",
    "properties": {
      "KODE_DESA": "5201012001",
      "NAMA_DESA": "Gerung",
      "KECAMATAN": "Gerung"
    },
    "geometry": {
      "type": "Polygon",
      "coordinates": [...]
    }
  }]
}`}</pre>
            </div>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Sumber Data</h2>
            <ul className="space-y-2 text-sm text-gray-600">
              <li className="flex items-start gap-2">
                <span className="text-emerald-500">•</span>
                <a href="https://tanahair.indonesia.go.id" target="_blank" rel="noopener" className="text-blue-600 hover:underline">
                  BIG Tanah Air Indonesia
                </a>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500">•</span>
                <a href="https://gadm.org" target="_blank" rel="noopener" className="text-blue-600 hover:underline">
                  GADM Database
                </a>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-emerald-500">•</span>
                <a href="https://www.openstreetmap.org" target="_blank" rel="noopener" className="text-blue-600 hover:underline">
                  OpenStreetMap
                </a>
              </li>
            </ul>
          </div>

          <div className="rounded-xl bg-amber-50 p-6">
            <h3 className="mb-2 font-semibold text-amber-800">⚠️ Catatan Penting</h3>
            <ul className="space-y-1 text-sm text-amber-700">
              <li>• Gunakan sistem koordinat WGS84 (EPSG:4326)</li>
              <li>• Pastikan kode desa sesuai dengan data di database</li>
              <li>• File besar mungkin memerlukan waktu proses lebih lama</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
