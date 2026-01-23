/**
 * GeoJSON Manager Page - Upload and manage village boundaries
 * Client Component with file upload and preview
 */

'use client';

import { useState, useCallback, useEffect } from 'react';
import { Map, Eye, Trash2, RefreshCw, Upload, Database } from 'lucide-react';
import { 
  PageHeader, 
  Card, 
  CardGrid,
  FileDropZone, 
  SuccessAlert, 
  WarningBox,
  UploadButton,
  CodeBlock,
  LinkList,
  ErrorAlert,
} from '@/app/_components';
import { importGeoJSON, importBIGGeoJSON, getGeoJSONUploads, deleteGeoJSONUpload, getGeometryStats } from '@/actions/geojson-actions';

// Import mode: 'update' only updates existing, 'upsert' creates new or updates
type ImportMode = 'update' | 'upsert';

interface GeoJSONUpload {
  id: string;
  name: string;
  fileName: string;
  featureCount: number;
  matchedCount: number;
  unmatchedCount: number;
  fileSize: number;
  status: 'PROCESSING' | 'COMPLETED' | 'FAILED';
  errorMessage: string | null;
  createdAt: Date;
}

interface GeometryStats {
  totalVillages: number;
  withGeometry: number;
  withoutGeometry: number;
}

export default function GeoJSONPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [previewData, setPreviewData] = useState<{ featureCount: number; bounds: string; isBigFormat: boolean } | null>(null);
  const [importResult, setImportResult] = useState<{ matched: number; unmatched: number; imported?: number; errors: string[] } | null>(null);
  const [importMode, setImportMode] = useState<ImportMode>('upsert');
  
  // Data state
  const [uploads, setUploads] = useState<GeoJSONUpload[]>([]);
  const [stats, setStats] = useState<GeometryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load data on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [uploadsResult, statsResult] = await Promise.all([
        getGeoJSONUploads(),
        getGeometryStats(),
      ]);
      
      if (uploadsResult.success && uploadsResult.data) {
        setUploads(uploadsResult.data);
      }
      if (statsResult.success && statsResult.data) {
        setStats(statsResult.data);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const validateGeoJSON = useCallback((file: File): boolean => {
    return file.name.endsWith('.geojson') || file.name.endsWith('.json');
  }, []);

  const handleFileSelect = useCallback(async (selectedFile: File) => {
    setFile(selectedFile);
    setUploadStatus('idle');
    setErrorMessage('');
    setSuccessMessage('');
    setImportResult(null);

    try {
      const text = await selectedFile.text();
      const geojson = JSON.parse(text);
      
      if (geojson.type !== 'FeatureCollection') {
        throw new Error('File harus berupa GeoJSON FeatureCollection');
      }
      
      // Detect if it's BIG format
      const firstFeature = geojson.features?.[0];
      const isBigFormat = !!(firstFeature?.properties?.KDEPUM || firstFeature?.properties?.KDEBPS || firstFeature?.properties?.WADMKD);
      
      // Auto-select mode based on format
      if (isBigFormat) {
        setImportMode('upsert');
      }

      setPreviewData({
        featureCount: geojson.features?.length || 0,
        bounds: 'Akan dideteksi setelah upload',
        isBigFormat,
      });
    } catch {
      setErrorMessage('File GeoJSON tidak valid');
      setFile(null);
      setPreviewData(null);
    }
  }, []);

  const handleUpload = async () => {
    if (!file) return;

    setUploadStatus('uploading');
    setErrorMessage('');
    setSuccessMessage('');
    setImportResult(null);
    
    try {
      const content = await file.text();
      
      // Use different import function based on mode
      const result = importMode === 'upsert' 
        ? await importBIGGeoJSON(content, file.name)
        : await importGeoJSON(content, file.name);
      
      if (result.success) {
        setUploadStatus('success');
        
        if (importMode === 'upsert') {
          setSuccessMessage(`Berhasil memproses ${result.total} fitur: ${result.imported || 0} baru ditambahkan, ${result.matched || 0} diupdate, ${result.unmatched || 0} dilewati`);
          setImportResult({
            matched: result.matched || 0,
            unmatched: result.unmatched || 0,
            imported: result.imported || 0,
            errors: result.errors || [],
          });
        } else {
          setSuccessMessage(`Berhasil memproses ${result.total} fitur: ${result.matched} cocok, ${result.unmatched} tidak cocok`);
          setImportResult({
            matched: result.matched || 0,
            unmatched: result.unmatched || 0,
            errors: result.errors || [],
          });
        }
        
        // Reload data
        await loadData();
      } else {
        setUploadStatus('error');
        setErrorMessage(result.error || 'Gagal import GeoJSON');
      }
    } catch (error) {
      setUploadStatus('error');
      setErrorMessage(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Hapus record upload ini?')) return;
    
    try {
      const result = await deleteGeoJSONUpload(id);
      if (result.success) {
        setUploads(uploads.filter(u => u.id !== id));
      }
    } catch (error) {
      console.error('Error deleting upload:', error);
    }
  };

  const clearFile = () => {
    setFile(null);
    setUploadStatus('idle');
    setErrorMessage('');
    setSuccessMessage('');
    setPreviewData(null);
    setImportResult(null);
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
  };

  const formatDate = (date: Date): string => {
    return new Date(date).toLocaleDateString('id-ID', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const geoJsonExample = `{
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
}`;

  const dataSourceLinks = [
    { label: 'BIG Tanah Air Indonesia', href: 'https://tanahair.indonesia.go.id', external: true },
    { label: 'GADM Database', href: 'https://gadm.org', external: true },
    { label: 'OpenStreetMap', href: 'https://www.openstreetmap.org', external: true },
  ];

  const warningItems = [
    'Gunakan sistem koordinat WGS84 (EPSG:4326)',
    'Pastikan KODE_DESA sesuai dengan data di database',
    'File besar mungkin memerlukan waktu proses lebih lama',
  ];

  return (
    <div className="p-6">
      <PageHeader 
        title="GeoJSON Manager"
        description="Upload dan kelola data batas wilayah desa"
      />

      {/* Stats Cards */}
      {stats && (
        <div className="mb-6 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Total Desa</p>
            <p className="text-2xl font-bold text-gray-800">{stats.totalVillages}</p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Sudah Ada Batas</p>
            <p className="text-2xl font-bold text-emerald-600">{stats.withGeometry}</p>
          </div>
          <div className="rounded-lg bg-white p-4 shadow-sm">
            <p className="text-sm text-gray-500">Belum Ada Batas</p>
            <p className="text-2xl font-bold text-amber-600">{stats.withoutGeometry}</p>
          </div>
        </div>
      )}

      <CardGrid cols={3}>
        {/* Upload Area */}
        <div className="lg:col-span-2 space-y-6">
          <Card title="Upload GeoJSON">
            <FileDropZone
              accept=".geojson,.json"
              acceptText=".geojson, .json"
              maxSizeText="Max 50MB"
              emptyIcon={<Map className="mx-auto h-12 w-12 text-gray-400" />}
              fileIcon={<Map className="h-12 w-12 text-emerald-500" />}
              validateFile={validateGeoJSON}
              invalidFileMessage="Format file tidak didukung. Gunakan .geojson atau .json"
              file={file}
              fileInfo={previewData ? `${previewData.featureCount} fitur` : undefined}
              errorMessage={errorMessage}
              onFileSelect={handleFileSelect}
              onFileClear={clearFile}
              onErrorClear={() => setErrorMessage('')}
            />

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
                    <span className="text-blue-600">Format:</span>
                    <span className="ml-2 font-medium text-blue-900">
                      {previewData.isBigFormat ? 'BIG (Badan Informasi Geospasial)' : 'Standard GeoJSON'}
                    </span>
                  </div>
                </div>
                
                {/* Import Mode Selection */}
                <div className="mt-4 border-t border-blue-200 pt-4">
                  <h4 className="mb-2 text-sm font-medium text-blue-800">Mode Import:</h4>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="importMode"
                        value="upsert"
                        checked={importMode === 'upsert'}
                        onChange={() => setImportMode('upsert')}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div className="flex items-center gap-1">
                        <Database className="h-4 w-4 text-blue-600" />
                        <span className="text-sm text-blue-900">
                          <strong>Import Data Baru</strong>
                          <span className="text-xs text-blue-600 block">Tambah desa baru atau update yang sudah ada</span>
                        </span>
                      </div>
                    </label>
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="importMode"
                        value="update"
                        checked={importMode === 'update'}
                        onChange={() => setImportMode('update')}
                        className="text-emerald-600 focus:ring-emerald-500"
                      />
                      <div className="flex items-center gap-1">
                        <Upload className="h-4 w-4 text-blue-600" />
                        <span className="text-sm text-blue-900">
                          <strong>Update Saja</strong>
                          <span className="text-xs text-blue-600 block">Hanya update geometri desa yang sudah ada</span>
                        </span>
                      </div>
                    </label>
                  </div>
                </div>
              </div>
            )}

            {/* Upload Status */}
            {uploadStatus === 'success' && successMessage && (
              <div className="mt-4">
                <SuccessAlert message={successMessage}>
                  {importResult && (
                    <div className="mt-3 space-y-1 text-sm">
                      {importResult.imported !== undefined && importResult.imported > 0 && (
                        <p>🆕 Desa baru ditambahkan: <strong>{importResult.imported}</strong></p>
                      )}
                      <p>✅ Berhasil diupdate: <strong>{importResult.matched}</strong> desa</p>
                      {importResult.unmatched > 0 && (
                        <p>⚠️ Dilewati: <strong>{importResult.unmatched}</strong> fitur</p>
                      )}
                      {importResult.errors.length > 0 && (
                        <div className="mt-2">
                          <p className="text-amber-600">Detail:</p>
                          <ul className="ml-4 list-disc text-xs text-amber-600 max-h-32 overflow-y-auto">
                            {importResult.errors.slice(0, 10).map((err, i) => (
                              <li key={i}>{err}</li>
                            ))}
                            {importResult.errors.length > 10 && (
                              <li>...dan {importResult.errors.length - 10} lainnya</li>
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </SuccessAlert>
              </div>
            )}

            {uploadStatus === 'error' && errorMessage && (
              <div className="mt-4">
                <ErrorAlert message={errorMessage} />
              </div>
            )}

            {/* Upload Button */}
            {file && uploadStatus !== 'success' && (
              <div className="mt-4">
                <UploadButton
                  label="Upload & Proses GeoJSON"
                  loadingLabel="Memproses..."
                  status={uploadStatus}
                  onClick={handleUpload}
                />
              </div>
            )}
          </Card>

          {/* Uploaded Files List */}
          <Card title="Riwayat Upload">
            <div className="mb-4 flex justify-end">
              <button
                onClick={loadData}
                disabled={isLoading}
                className="flex items-center gap-2 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 disabled:opacity-50"
              >
                <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>

            {isLoading ? (
              <div className="py-8 text-center text-gray-400">Memuat data...</div>
            ) : uploads.length === 0 ? (
              <div className="py-8 text-center text-gray-400">Belum ada riwayat upload</div>
            ) : (
              <div className="space-y-3">
                {uploads.map((upload) => (
                  <div key={upload.id} className="flex items-center justify-between rounded-lg border border-gray-200 p-4">
                    <div className="flex items-center gap-3">
                      <div className={`rounded-lg p-2 ${
                        upload.status === 'COMPLETED' ? 'bg-emerald-100' : 
                        upload.status === 'FAILED' ? 'bg-red-100' : 'bg-yellow-100'
                      }`}>
                        <Map className={`h-5 w-5 ${
                          upload.status === 'COMPLETED' ? 'text-emerald-600' : 
                          upload.status === 'FAILED' ? 'text-red-600' : 'text-yellow-600'
                        }`} />
                      </div>
                      <div>
                        <p className="font-medium text-gray-800">{upload.name}</p>
                        <p className="text-sm text-gray-500">
                          {upload.featureCount} fitur • 
                          {upload.status === 'COMPLETED' && ` ${upload.matchedCount} cocok • `}
                          {formatFileSize(upload.fileSize)} • {formatDate(upload.createdAt)}
                        </p>
                        {upload.status === 'FAILED' && upload.errorMessage && (
                          <p className="text-xs text-red-500 mt-1">{upload.errorMessage}</p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2 py-1 text-xs ${
                        upload.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-700' : 
                        upload.status === 'FAILED' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
                      }`}>
                        {upload.status === 'COMPLETED' ? 'Selesai' : 
                         upload.status === 'FAILED' ? 'Gagal' : 'Proses'}
                      </span>
                      <button 
                        onClick={() => handleDelete(upload.id)}
                        className="rounded p-2 text-gray-400 hover:bg-red-50 hover:text-red-600" 
                        title="Hapus"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Instructions */}
        <div className="space-y-6">
          <CodeBlock 
            title="Format GeoJSON"
            description="File GeoJSON harus berupa FeatureCollection dengan properti berikut:"
          >
            {geoJsonExample}
          </CodeBlock>

          <LinkList 
            title="Sumber Data"
            links={dataSourceLinks}
          />

          <WarningBox 
            title="⚠️ Catatan Penting"
            items={warningItems}
          />
        </div>
      </CardGrid>
    </div>
  );
}
