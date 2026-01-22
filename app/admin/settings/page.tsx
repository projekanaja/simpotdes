/**
 * Settings Page - System configuration
 * Client Component with state management
 */

'use client';

import { useState, useEffect } from 'react';
import { Save, Database, Map, Bell, Shield, Globe, RefreshCw, Check } from 'lucide-react';
import { 
  getSettings, 
  saveSettings, 
  getDatabaseStats,
  type SettingsDTO,
  type DatabaseStats,
} from '@/actions/settings-actions';

export default function SettingsPage() {
  const [settings, setSettings] = useState<SettingsDTO>({
    appName: 'SIMPOTDES',
    appDescription: 'Sistem Informasi Pemetaan Potensi Desa Lombok',
    activeYear: '2026',
    defaultLat: '-8.5833',
    defaultLng: '116.3167',
    defaultZoom: '10',
    twoFactorAuth: false,
    sessionTimeout: true,
    ipWhitelist: false,
    emailOnImport: true,
    alertOnError: true,
    weeklyReport: false,
  });
  
  const [dbStats, setDbStats] = useState<DatabaseStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [settingsResult, statsResult] = await Promise.all([
        getSettings(),
        getDatabaseStats(),
      ]);
      
      if (settingsResult.success && settingsResult.data) {
        setSettings(settingsResult.data);
      }
      if (statsResult.success && statsResult.data) {
        setDbStats(statsResult.data);
      }
    } catch (err) {
      setError('Gagal memuat pengaturan');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setSaveSuccess(false);
    
    try {
      const result = await saveSettings(settings);
      if (result.success) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setError(result.error || 'Gagal menyimpan pengaturan');
      }
    } catch (err) {
      setError('Gagal menyimpan pengaturan');
    } finally {
      setIsSaving(false);
    }
  };

  const updateSetting = <K extends keyof SettingsDTO>(key: K, value: SettingsDTO[K]) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  if (isLoading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <RefreshCw className="h-8 w-8 animate-spin text-blue-500" />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-800">Pengaturan</h1>
        <p className="text-gray-500">Konfigurasi sistem SIMPOTDES</p>
      </div>

      {/* Error Message */}
      {error && (
        <div className="mb-6 rounded-lg bg-red-50 p-4 text-red-600">
          {error}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Settings */}
        <div className="space-y-6 lg:col-span-2">
          {/* General Settings */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-blue-100 p-2">
                <Globe className="h-5 w-5 text-blue-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-800">Pengaturan Umum</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Nama Aplikasi</label>
                <input
                  type="text"
                  value={settings.appName}
                  onChange={(e) => updateSetting('appName', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Deskripsi</label>
                <textarea
                  value={settings.appDescription}
                  onChange={(e) => updateSetting('appDescription', e.target.value)}
                  rows={2}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Tahun Data Aktif</label>
                <select 
                  value={settings.activeYear}
                  onChange={(e) => updateSetting('activeYear', e.target.value)}
                  className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-700 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                >
                  <option value="2026">2026</option>
                  <option value="2025">2025</option>
                  <option value="2024">2024</option>
                </select>
              </div>
            </div>
          </div>

          {/* Map Settings */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-emerald-100 p-2">
                <Map className="h-5 w-5 text-emerald-600" />
              </div>
              <h2 className="text-lg font-semibold text-gray-800">Pengaturan Peta</h2>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Google Maps API Key</label>
                <input
                  type="password"
                  defaultValue="••••••••••••••••"
                  disabled
                  className="mt-1 w-full rounded-lg border border-gray-300 bg-gray-50 px-4 py-2 font-mono text-sm text-gray-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
                <p className="mt-1 text-xs text-gray-500">API Key dikonfigurasi via environment variable (NEXT_PUBLIC_GOOGLE_MAPS_API_KEY)</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700">Default Latitude</label>
                  <input
                    type="number"
                    value={settings.defaultLat}
                    onChange={(e) => updateSetting('defaultLat', e.target.value)}
                    step="0.0001"
                    className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700">Default Longitude</label>
                  <input
                    type="number"
                    value={settings.defaultLng}
                    onChange={(e) => updateSetting('defaultLng', e.target.value)}
                    step="0.0001"
                    className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">Default Zoom Level</label>
                <input
                  type="number"
                  value={settings.defaultZoom}
                  onChange={(e) => updateSetting('defaultZoom', e.target.value)}
                  min="1"
                  max="20"
                  className="mt-1 w-full rounded-lg border border-gray-300 px-4 py-2 text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          {/* Database Settings */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="rounded-lg bg-amber-100 p-2">
                  <Database className="h-5 w-5 text-amber-600" />
                </div>
                <h2 className="text-lg font-semibold text-gray-800">Database</h2>
              </div>
              <button
                onClick={loadData}
                className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50"
              >
                <RefreshCw className="h-4 w-4" />
                Refresh
              </button>
            </div>

            <div className="rounded-lg bg-gray-50 p-4">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Provider:</span>
                  <span className="ml-2 font-medium text-gray-800">PostgreSQL + PostGIS</span>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>
                  <span className={`ml-2 inline-flex items-center gap-1 font-medium ${
                    dbStats?.status === 'connected' ? 'text-emerald-600' : 'text-red-600'
                  }`}>
                    <span className={`h-2 w-2 rounded-full ${
                      dbStats?.status === 'connected' ? 'bg-emerald-500' : 'bg-red-500'
                    }`}></span>
                    {dbStats?.status === 'connected' ? 'Connected' : 'Disconnected'}
                  </span>
                </div>
                <div>
                  <span className="text-gray-500">Total Desa:</span>
                  <span className="ml-2 font-medium text-gray-800">{dbStats?.totalVillages ?? 0}</span>
                </div>
                <div>
                  <span className="text-gray-500">Dengan Batas:</span>
                  <span className="ml-2 font-medium text-gray-800">{dbStats?.villagesWithGeometry ?? 0}</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Save Button */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <button 
              onClick={handleSave}
              disabled={isSaving}
              className={`flex w-full items-center justify-center gap-2 rounded-lg py-3 font-medium text-white transition ${
                saveSuccess 
                  ? 'bg-emerald-600' 
                  : isSaving 
                    ? 'bg-blue-400 cursor-not-allowed' 
                    : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              {saveSuccess ? (
                <>
                  <Check className="h-5 w-5" />
                  Tersimpan!
                </>
              ) : isSaving ? (
                <>
                  <RefreshCw className="h-5 w-5 animate-spin" />
                  Menyimpan...
                </>
              ) : (
                <>
                  <Save className="h-5 w-5" />
                  Simpan Pengaturan
                </>
              )}
            </button>
          </div>

          {/* Security */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-red-100 p-2">
                <Shield className="h-5 w-5 text-red-600" />
              </div>
              <h2 className="font-semibold text-gray-800">Keamanan</h2>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Two-Factor Auth</span>
                <input 
                  type="checkbox" 
                  checked={settings.twoFactorAuth}
                  onChange={(e) => updateSetting('twoFactorAuth', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Session Timeout (30min)</span>
                <input 
                  type="checkbox" 
                  checked={settings.sessionTimeout}
                  onChange={(e) => updateSetting('sessionTimeout', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700">IP Whitelist</span>
                <input 
                  type="checkbox" 
                  checked={settings.ipWhitelist}
                  onChange={(e) => updateSetting('ipWhitelist', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
              </label>
            </div>
          </div>

          {/* Notifications */}
          <div className="rounded-xl bg-white p-6 shadow-sm">
            <div className="mb-4 flex items-center gap-3">
              <div className="rounded-lg bg-purple-100 p-2">
                <Bell className="h-5 w-5 text-purple-600" />
              </div>
              <h2 className="font-semibold text-gray-800">Notifikasi</h2>
            </div>

            <div className="space-y-3">
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Email saat import selesai</span>
                <input 
                  type="checkbox" 
                  checked={settings.emailOnImport}
                  onChange={(e) => updateSetting('emailOnImport', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Alert saat error</span>
                <input 
                  type="checkbox" 
                  checked={settings.alertOnError}
                  onChange={(e) => updateSetting('alertOnError', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
              </label>
              <label className="flex items-center justify-between">
                <span className="text-sm text-gray-700">Laporan mingguan</span>
                <input 
                  type="checkbox" 
                  checked={settings.weeklyReport}
                  onChange={(e) => updateSetting('weeklyReport', e.target.checked)}
                  className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500" 
                />
              </label>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
