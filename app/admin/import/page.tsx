'use client';

import { useState, useCallback } from 'react';
import {
  UploadCloud, FileSpreadsheet, CheckCircle2, AlertCircle,
  X, Download, RefreshCw, ExternalLink, Info, Database,
  FileCheck, AlertTriangle
} from 'lucide-react';
import { importIdmData } from '@/actions/import-actions';

interface ImportResult {
  updated: number;
  notFound: number;
  errors: string[];
}

export default function ImportPage() {
  const [isDragging, setIsDragging]   = useState(false);
  const [file, setFile]               = useState<File | null>(null);
  const [status, setStatus]           = useState<'idle' | 'uploading' | 'success' | 'error'>('idle');
  const [errorMsg, setErrorMsg]       = useState('');
  const [result, setResult]           = useState<ImportResult | null>(null);

  const reset = () => {
    setFile(null);
    setStatus('idle');
    setErrorMsg('');
    setResult(null);
  };

  const handleDragOver  = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(true); }, []);
  const handleDragLeave = useCallback((e: React.DragEvent) => { e.preventDefault(); setIsDragging(false); }, []);

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (!isValidFile(f)) {
      setErrorMsg('Format tidak didukung. Gunakan .xlsx, .xls, atau .csv');
      return;
    }
    setFile(f);
    setStatus('idle');
    setErrorMsg('');
    setResult(null);
  };

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    pickFile(e.dataTransfer.files[0]);
  }, []);

  const handleFileSelect = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    pickFile(e.target.files?.[0]);
  }, []);

  const handleUpload = async () => {
    if (!file) return;
    setStatus('uploading');
    setErrorMsg('');
    setResult(null);

    try {
      const isExcel = file.name.endsWith('.xlsx') || file.name.endsWith('.xls');
      const content = isExcel ? await file.arrayBuffer() : await file.text();
      const res = await importIdmData(content, file.name);

      if (res.success) {
        setStatus('success');
        setResult({ updated: res.updated ?? 0, notFound: res.notFound ?? 0, errors: res.errors ?? [] });
      } else {
        setStatus('error');
        setErrorMsg(res.error ?? 'Gagal import data');
      }
    } catch (err) {
      setStatus('error');
      setErrorMsg(err instanceof Error ? err.message : 'Terjadi kesalahan');
    }
  };

  const handleDownloadTemplate = () => {
    const csv = [
      'KODE_DESA,SKOR_IDM,IKS,IKE,IKL,TAHUN',
      '5201012001,0.7523,0.8012,0.7234,0.7324,2024',
      '5201012002,0.6120,0.7100,0.5800,0.5564,2024',
      '5201012003,0.5234,0.6100,0.4900,0.5700,2024',
    ].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: 'template-idm-ntb.csv' });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Import Data IDM</h1>
          <p className="text-gray-500">Upload file Excel/CSV Indeks Desa Membangun (IDM) untuk memperbarui data</p>
        </div>
        <div className="flex gap-3">
          <a
            href="https://satudata.kemendesa.go.id/dataset/data-indeks-desa-membangun-tahun-2024"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            <Database className="h-4 w-4 text-blue-600" />
            Sumber Data Kemendes
            <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
          </a>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Kolom Kiri: Upload Area (2/3 width) */}
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-lg font-semibold text-gray-800">Area Upload</h2>

            {/* Drop Zone */}
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`relative overflow-hidden rounded-xl border-2 border-dashed transition-all duration-200 ${
                isDragging 
                  ? 'border-blue-500 bg-blue-50/50' 
                  : 'border-gray-300 bg-gray-50/50 hover:border-gray-400'
              }`}
            >
              <div className="flex min-h-[260px] flex-col items-center justify-center p-8 text-center">
                {!file ? (
                  <>
                    <div className="mb-4 rounded-full bg-white p-4 shadow-sm border border-gray-100">
                      <UploadCloud className="h-8 w-8 text-blue-600" />
                    </div>
                    <h3 className="mb-2 text-base font-medium text-gray-800">
                      Tarik & lepas file Anda di sini
                    </h3>
                    <p className="mb-6 text-sm text-gray-500">
                      atau{' '}
                      <label className="cursor-pointer font-medium text-blue-600 hover:text-blue-700 hover:underline">
                        pilih dari komputer
                        <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileSelect} className="sr-only" />
                      </label>
                    </p>
                    <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                      <span className="rounded bg-gray-200 px-2 py-1 text-gray-600">.XLSX</span>
                      <span className="rounded bg-gray-200 px-2 py-1 text-gray-600">.XLS</span>
                      <span className="rounded bg-gray-200 px-2 py-1 text-gray-600">.CSV</span>
                    </div>
                    <p className="mt-4 text-xs text-gray-400">Maksimal ukuran file: 20MB</p>
                  </>
                ) : (
                  <div className="flex w-full max-w-sm items-center gap-4 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                    <div className="rounded-lg bg-emerald-50 p-3">
                      <FileSpreadsheet className="h-8 w-8 text-emerald-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <p className="font-medium text-gray-800 truncate" title={file.name}>{file.name}</p>
                      <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
                    </div>
                    <button 
                      onClick={reset} 
                      className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
                      title="Ganti file"
                    >
                      <X className="h-5 w-5" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Error Message */}
            {errorMsg && (
              <div className="mt-4 flex items-start gap-3 rounded-lg bg-red-50 p-4 text-sm text-red-800 border border-red-100">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>{errorMsg}</div>
              </div>
            )}

            {/* Success Results */}
            {status === 'success' && result && (
              <div className="mt-4 overflow-hidden rounded-xl border border-emerald-200 bg-white shadow-sm">
                <div className="flex items-center justify-between border-b border-emerald-100 bg-emerald-50 px-5 py-3">
                  <div className="flex items-center gap-2 font-medium text-emerald-800">
                    <CheckCircle2 className="h-5 w-5" />
                    Proses Import Selesai
                  </div>
                  <button onClick={reset} className="text-sm font-medium text-emerald-700 transition hover:text-emerald-800 hover:underline">
                    Import file lain
                  </button>
                </div>
                
                <div className="p-5">
                  <div className="grid grid-cols-3 gap-4">
                    <Stat icon={FileCheck} label="Berhasil Update" value={result.updated} color="text-emerald-600" bg="bg-emerald-50" />
                    <Stat icon={AlertTriangle} label="Tidak Ditemukan" value={result.notFound} color="text-amber-600" bg="bg-amber-50" />
                    <Stat icon={X} label="Gagal / Error" value={result.errors.length} color="text-red-600" bg="bg-red-50" />
                  </div>

                  {result.errors.length > 0 && (
                    <div className="mt-6">
                      <p className="mb-2 text-sm font-medium text-gray-800">Detail Error:</p>
                      <ul className="max-h-32 overflow-y-auto rounded-lg border border-gray-200 bg-gray-50 p-3 text-xs font-mono text-gray-600 space-y-1">
                        {result.errors.slice(0, 15).map((e, i) => (
                          <li key={i} className="flex gap-2">
                            <span className="shrink-0 text-red-500">•</span> 
                            <span>{e}</span>
                          </li>
                        ))}
                        {result.errors.length > 15 && (
                          <li className="pt-1 font-medium text-gray-500">
                            ...dan {result.errors.length - 15} error lainnya
                          </li>
                        )}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Upload Button */}
            {file && status !== 'success' && (
              <button
                onClick={handleUpload}
                disabled={status === 'uploading'}
                className="mt-6 flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-3 font-medium text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:bg-blue-600"
              >
                {status === 'uploading' ? (
                  <><RefreshCw className="h-5 w-5 animate-spin" /> Memproses Data...</>
                ) : (
                  <><UploadCloud className="h-5 w-5" /> Mulai Import Data</>
                )}
              </button>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Informasi & Panduan (1/3 width) */}
        <div className="space-y-6">
          
          {/* Format Kolom Box */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Format Kolom</h3>
              <button
                onClick={handleDownloadTemplate}
                className="flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 transition hover:bg-gray-50"
              >
                <Download className="h-3.5 w-3.5" />
                Template
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">Kolom Wajib</span>
                <div className="flex flex-wrap gap-2">
                  <code className="rounded border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-xs text-gray-700">KODE_DESA</code>
                  <code className="rounded border border-gray-200 bg-gray-50 px-2 py-1 font-mono text-xs text-gray-700">SKOR_IDM</code>
                </div>
                <p className="mt-2 rounded-lg border border-blue-100 bg-blue-50 p-2 text-xs text-blue-700">
                  Status IDM akan dihitung otomatis dari nilai skor.
                </p>
              </div>

              <div className="border-t border-gray-100 pt-4">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wider text-gray-500">Kolom Opsional</span>
                <ul className="space-y-2">
                  {[
                    ['IKS', 'Ketahanan Sosial'],
                    ['IKE', 'Ketahanan Ekonomi'],
                    ['IKL', 'Ketahanan Lingkungan'],
                    ['TAHUN', 'Tahun Terbit'],
                  ].map(([c, desc]) => (
                    <li key={c} className="flex items-center justify-between text-sm">
                      <code className="rounded bg-gray-100 px-2 py-0.5 font-mono text-xs text-gray-700">{c}</code>
                      <span className="text-xs text-gray-500">{desc}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Informasi Box */}
          <div className="rounded-xl bg-amber-50 p-6">
            <h3 className="mb-3 flex items-center gap-2 font-semibold text-amber-800">
              <Info className="h-5 w-5" />
              Informasi Penting
            </h3>
            <ul className="space-y-2 text-sm text-amber-700">
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0">•</span>
                <span>Data yang diupload akan <strong>memperbarui</strong> (update) data desa yang sudah ada di sistem.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0">•</span>
                <span>Hanya desa dengan kode awalan <strong>52</strong> (Provinsi NTB) yang akan diproses.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1 shrink-0">•</span>
                <span>Mendukung file Excel langsung dari portal Kemendes tanpa perlu diconvert.</span>
              </li>
            </ul>
          </div>

        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, color, bg }: { icon: any, label: string; value: number; color: string, bg: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50 p-4 text-center">
      <div className={`mb-3 rounded-lg p-2 ${bg}`}>
        <Icon className={`h-5 w-5 ${color}`} />
      </div>
      <p className={`mb-1 text-2xl font-bold leading-none ${color}`}>{value}</p>
      <p className="text-xs font-medium text-gray-500">{label}</p>
    </div>
  );
}

function isValidFile(file: File): boolean {
  return (
    ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
     'application/vnd.ms-excel', 'text/csv'].includes(file.type)
    || /\.(xlsx|xls|csv)$/i.test(file.name)
  );
}
