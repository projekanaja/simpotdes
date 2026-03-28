/**
 * Import Data Page - Upload Excel/CSV files for IDM and other data
 * Client Component with file upload functionality
 */

'use client';

import { useState, useCallback } from 'react';
import { Upload, FileSpreadsheet, CheckCircle2, AlertCircle, X, Download, Database, TrendingUp, AlertTriangle, Users } from 'lucide-react';
import { importIdmData, importPovertyData } from '@/actions/import-actions';

type ImportType = 'idm' | 'poverty_extreme' | 'poverty_absolute' | 'population' | 'potentials';

interface ImportTypeOption {
  id: ImportType;
  name: string;
  description: string;
  icon: React.ReactNode;
  color: string;
  templateUrl?: string;
}

const IMPORT_TYPES: ImportTypeOption[] = [
  {
    id: 'idm',
    name: 'Data IDM (Kemendesa)',
    description: 'Import skor dan status IDM dari data Kemendesa',
    icon: <TrendingUp className="h-5 w-5" />,
    color: 'blue',
  },
  {
    id: 'poverty_extreme',
    name: 'Kemiskinan Extreme',
    description: 'Import data desa miskin extreme (update status & populasi)',
    icon: <AlertTriangle className="h-5 w-5" />,
    color: 'orange',
  },
  {
    id: 'poverty_absolute',
    name: 'Kemiskinan Absolut',
    description: 'Import data desa miskin absolut (update status & populasi)',
    icon: <Users className="h-5 w-5" />,
    color: 'yellow',
  },
  {
    id: 'population',
    name: 'Data Populasi (BPS)',
    description: 'Import data jumlah penduduk dari BPS',
    icon: <Database className="h-5 w-5" />,
    color: 'green',
  },
];

export default function ImportPage() {
  const [selectedType, setSelectedType] = useState<ImportType>('idm');
  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [importResult, setImportResult] = useState<{ 
    updated: number; 
    notFound: number; 
    notFoundList?: string[];
    errors: string[] 
  } | null>(null);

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
    if (droppedFile && isValidFileType(droppedFile)) {
      setFile(droppedFile);
      setUploadStatus('idle');
      setErrorMessage('');
    } else {
      setErrorMessage('Format file tidak didukung. Gunakan .xlsx, .xls, atau .csv');
    }
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile && isValidFileType(selectedFile)) {
      setFile(selectedFile);
      setUploadStatus('idle');
      setErrorMessage('');
    } else {
      setErrorMessage('Format file tidak didukung. Gunakan .xlsx, .xls, atau .csv');
    }
  }, []);

  const handleUpload = async () => {
    if (!file) return;

    setUploadStatus('uploading');
    setErrorMessage('');
    setSuccessMessage('');
    setImportResult(null);
    
    try {
      const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
      const content = isExcel ? await file.arrayBuffer() : await file.text();
      
      if (selectedType === 'idm') {
        const result = await importIdmData(content, file.name);
        
        if (result.success) {
          setUploadStatus('success');
          setSuccessMessage(`Berhasil update ${result.updated} desa`);
          setImportResult({
            updated: result.updated || 0,
            notFound: result.notFound || 0,
            errors: result.errors || [],
          });
        } else {
          setUploadStatus('error');
          setErrorMessage(result.error || 'Gagal import data');
        }
      } else if (selectedType === 'poverty_extreme' || selectedType === 'poverty_absolute') {
        const povertyType = selectedType === 'poverty_extreme' ? 'extreme' : 'absolute';
        const csvText = typeof content === 'string' ? content : new TextDecoder().decode(content);
        const result = await importPovertyData(csvText, povertyType);
        
        if (result.success) {
          setUploadStatus('success');
          const statusLabel = povertyType === 'extreme' ? 'Miskin Extreme' : 'Miskin Absolut';
          setSuccessMessage(`Berhasil update ${result.updated} desa dengan status ${statusLabel}`);
          setImportResult({
            updated: result.updated || 0,
            notFound: result.notFound || 0,
            notFoundList: result.notFoundList,
            errors: result.errors || [],
          });
        } else {
          setUploadStatus('error');
          setErrorMessage(result.error || 'Gagal import data');
        }
      } else {
        // TODO: Implement other import types
        await new Promise(resolve => setTimeout(resolve, 2000));
        setUploadStatus('success');
        setSuccessMessage('File berhasil diupload!');
      }
    } catch (error) {
      setUploadStatus('error');
      setErrorMessage(`Error: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const clearFile = () => {
    setFile(null);
    setUploadStatus('idle');
    setErrorMessage('');
    setSuccessMessage('');
    setImportResult(null);
  };

  const handleDownloadTemplate = () => {
    let headers: string[] = [];
    let exampleRow: string[] = [];
    let fileName = '';

    switch (selectedType) {
      case 'idm':
        headers = ['KODE_DESA', 'SKOR_IDM', 'STATUS_IDM', 'IKS', 'IKE', 'IKL', 'TAHUN'];
        exampleRow = ['5201012001', '0.7523', 'MAJU', '0.8012', '0.7234', '0.7324', '2024'];
        fileName = 'template_data_idm.csv';
        break;
      case 'poverty_extreme':
        headers = ['NO', 'KABUPATEN/KOTA', 'KECAMATAN', 'DESA', 'TOTAL_INDIVIDU', 'TOTAL_KK'];
        exampleRow = ['1', 'LOMBOK BARAT', 'SEKOTONG', 'BUWUN MAS', '3040', '1018'];
        fileName = 'template_kemiskinan_extreme.csv';
        break;
      case 'poverty_absolute':
        headers = ['NO', 'KABUPATEN/KOTA', 'KECAMATAN', 'DESA', 'TOTAL_INDIVIDU', 'TOTAL_KK'];
        exampleRow = ['1', 'LOMBOK BARAT', 'SEKOTONG', 'BUWUN MAS', '6023', '2059'];
        fileName = 'template_kemiskinan_absolut.csv';
        break;
      case 'population':
        headers = ['KODE_DESA', 'JUMLAH_PENDUDUK', 'TAHUN'];
        exampleRow = ['5201012001', '1500', '2024'];
        fileName = 'template_data_populasi.csv';
        break;
      default:
        headers = ['KODE_DESA', 'DATA'];
        exampleRow = ['5201012001', 'contoh'];
        fileName = 'template_data.csv';
    }

    const csvContent = [
      headers.join(','),
      exampleRow.join(',')
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Import Data</h1>
        <p className="text-gray-500">Upload data desa dari file Excel atau CSV</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column - Import Type Selection & Upload */}
        <div className="lg:col-span-2 space-y-6">
          {/* Import Type Selection */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Pilih Jenis Data</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {IMPORT_TYPES.map((type) => {
                const isSelected = selectedType === type.id;
                const colorClasses = {
                  blue: isSelected ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-blue-300',
                  orange: isSelected ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-orange-300',
                  yellow: isSelected ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200 hover:border-yellow-300',
                  green: isSelected ? 'border-green-500 bg-green-50' : 'border-gray-200 hover:border-green-300',
                };
                const iconColorClasses = {
                  blue: isSelected ? 'bg-blue-100 text-blue-600' : 'bg-gray-100 text-gray-500',
                  orange: isSelected ? 'bg-orange-100 text-orange-600' : 'bg-gray-100 text-gray-500',
                  yellow: isSelected ? 'bg-yellow-100 text-yellow-600' : 'bg-gray-100 text-gray-500',
                  green: isSelected ? 'bg-green-100 text-green-600' : 'bg-gray-100 text-gray-500',
                };
                const textColorClasses = {
                  blue: isSelected ? 'text-blue-700' : 'text-gray-700',
                  orange: isSelected ? 'text-orange-700' : 'text-gray-700',
                  yellow: isSelected ? 'text-yellow-700' : 'text-gray-700',
                  green: isSelected ? 'text-green-700' : 'text-gray-700',
                };
                
                return (
                  <button
                    key={type.id}
                    onClick={() => {
                      setSelectedType(type.id);
                      clearFile();
                    }}
                    className={`flex flex-col items-center rounded-lg border-2 p-4 text-center transition ${colorClasses[type.color as keyof typeof colorClasses]}`}
                  >
                    <div className={`mb-2 rounded-full p-2 ${iconColorClasses[type.color as keyof typeof iconColorClasses]}`}>
                      {type.icon}
                    </div>
                    <span className={`text-sm font-medium ${textColorClasses[type.color as keyof typeof textColorClasses]}`}>
                      {type.name}
                    </span>
                    <span className="mt-1 text-xs text-gray-500">{type.description}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Upload Area */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Upload File</h2>
            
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
                  <Upload className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-4 text-gray-600">
                    Drag & drop file di sini, atau{' '}
                    <label className="cursor-pointer text-blue-600 hover:underline">
                      pilih file
                      <input
                        type="file"
                        accept=".xlsx,.xls,.csv"
                        onChange={handleFileSelect}
                        className="hidden"
                      />
                    </label>
                  </p>
                  <p className="mt-2 text-sm text-gray-400">
                    Format yang didukung: .xlsx, .xls, .csv (Max 10MB)
                  </p>
                </>
              ) : (
                <div className="flex items-center justify-center gap-4">
                  <FileSpreadsheet className="h-12 w-12 text-emerald-500" />
                  <div className="text-left">
                    <p className="font-medium text-gray-800">{file.name}</p>
                    <p className="text-sm text-gray-500">
                      {(file.size / 1024).toFixed(1)} KB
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

            {/* Error Message */}
            {errorMessage && (
              <div className="mt-4 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-red-600">
                <AlertCircle className="h-5 w-5" />
                <span className="text-sm">{errorMessage}</span>
              </div>
            )}

            {/* Upload Status */}
            {uploadStatus === 'success' && (
              <div className="mt-4 rounded-lg bg-emerald-50 p-4 text-emerald-700">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5" />
                  <span className="font-medium">{successMessage}</span>
                </div>
                {importResult && (
                  <div className="mt-3 space-y-1 text-sm">
                    <p>✅ Berhasil update: <strong>{importResult.updated}</strong> desa</p>
                    {importResult.notFound > 0 && (
                      <p>⚠️ Tidak ditemukan: <strong>{importResult.notFound}</strong> desa</p>
                    )}
                    {importResult.notFoundList && importResult.notFoundList.length > 0 && (
                      <div className="mt-2">
                        <p className="text-amber-600 font-medium">Desa tidak ditemukan:</p>
                        <ul className="ml-4 list-disc text-xs text-amber-600 max-h-32 overflow-y-auto">
                          {importResult.notFoundList.map((desa, i) => (
                            <li key={i}>{desa}</li>
                          ))}
                          {importResult.notFound > importResult.notFoundList.length && (
                            <li>...dan {importResult.notFound - importResult.notFoundList.length} lainnya</li>
                          )}
                        </ul>
                      </div>
                    )}
                    {importResult.errors.length > 0 && (
                      <div className="mt-2">
                        <p className="text-red-600 font-medium">Error:</p>
                        <ul className="ml-4 list-disc text-xs text-red-600">
                          {importResult.errors.slice(0, 5).map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                          {importResult.errors.length > 5 && (
                            <li>...dan {importResult.errors.length - 5} lainnya</li>
                          )}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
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
                  'Upload & Proses Data'
                )}
              </button>
            )}
          </div>
        </div>

        {/* Instructions - Right Column */}
        <div className="space-y-6">

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Panduan Import</h2>
            <ol className="space-y-3 text-sm text-gray-600">
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-600">1</span>
                <span>Pilih jenis data yang ingin di-import</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-600">2</span>
                <span>Download template atau gunakan format CSV yang sesuai</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-600">3</span>
                <span>Upload file dan tunggu proses selesai</span>
              </li>
              <li className="flex gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-blue-100 text-xs font-medium text-blue-600">4</span>
                <span>Periksa hasil import di halaman Data Desa</span>
              </li>
            </ol>
          </div>

          {/* Format Info based on selected type */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Format Data</h2>
            {selectedType === 'idm' && (
              <div className="text-sm text-gray-600 space-y-2">
                <p className="font-medium">Kolom wajib:</p>
                <ul className="ml-4 list-disc space-y-1">
                  <li><code className="bg-gray-100 px-1 rounded">KODE_DESA</code> — Kode BPS/Kemendagri</li>
                  <li><code className="bg-gray-100 px-1 rounded">SKOR_IDM</code> — Skor IDM (0–1)</li>
                  <li><code className="bg-gray-100 px-1 rounded">STATUS_IDM</code> — Status IDM</li>
                </ul>
                <p className="font-medium mt-2">Kolom opsional:</p>
                <ul className="ml-4 list-disc space-y-1">
                  <li><code className="bg-gray-100 px-1 rounded">IKS</code> — Indeks Ketahanan Sosial</li>
                  <li><code className="bg-gray-100 px-1 rounded">IKE</code> — Indeks Ketahanan Ekonomi</li>
                  <li><code className="bg-gray-100 px-1 rounded">IKL</code> — Indeks Ketahanan Lingkungan</li>
                  <li><code className="bg-gray-100 px-1 rounded">TAHUN</code> — Tahun data IDM</li>
                </ul>
                <p className="mt-2 text-xs text-blue-600">
                  ✅ Mendukung file Excel (.xlsx) langsung dari Kemendes
                </p>
              </div>
            )}
            {(selectedType === 'poverty_extreme' || selectedType === 'poverty_absolute') && (
              <div className="text-sm text-gray-600 space-y-2">
                <p>Kolom yang diperlukan:</p>
                <ul className="ml-4 list-disc space-y-1">
                  <li><code className="bg-gray-100 px-1 rounded">KABUPATEN/KOTA</code></li>
                  <li><code className="bg-gray-100 px-1 rounded">KECAMATAN</code></li>
                  <li><code className="bg-gray-100 px-1 rounded">DESA</code> - Nama desa</li>
                  <li><code className="bg-gray-100 px-1 rounded">TOTAL_INDIVIDU</code> - Jumlah penduduk</li>
                  <li><code className="bg-gray-100 px-1 rounded">TOTAL_KK</code> - Jumlah KK</li>
                </ul>
                <p className="mt-2 text-xs text-amber-600">
                  ⚠️ Pencocokan berdasarkan nama desa (case-insensitive)
                </p>
              </div>
            )}
            {selectedType === 'population' && (
              <div className="text-sm text-gray-600 space-y-2">
                <p>Kolom yang diperlukan:</p>
                <ul className="ml-4 list-disc space-y-1">
                  <li><code className="bg-gray-100 px-1 rounded">KODE_DESA</code> - Kode BPS desa</li>
                  <li><code className="bg-gray-100 px-1 rounded">JUMLAH_PENDUDUK</code></li>
                </ul>
              </div>
            )}
          </div>

          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Download Template</h2>
            <p className="mb-4 text-sm text-gray-600">
              Gunakan template berikut untuk memastikan format data sesuai:
            </p>
            <button 
              onClick={handleDownloadTemplate}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-100"
            >
              <Download className="h-4 w-4" />
              Download Template CSV
            </button>
          </div>

          <div className="rounded-xl bg-amber-50 p-6">
            <h3 className="mb-2 font-semibold text-amber-800">⚠️ Perhatian</h3>
            <ul className="space-y-1 text-sm text-amber-700">
              <li>• Data yang sudah ada akan di-update</li>
              <li>• Import kemiskinan akan mengubah status IDM desa</li>
              <li>• Data KK disimpan sebagai informasi tambahan</li>
              <li>• Backup data sebelum melakukan import massal</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

function isValidFileType(file: File): boolean {
  const validTypes = [
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', // xlsx
    'application/vnd.ms-excel', // xls
    'text/csv', // csv
  ];
  return validTypes.includes(file.type) || file.name.endsWith('.csv');
}
