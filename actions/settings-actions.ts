/**
 * Settings Actions - Server actions for system configuration
 */

'use server';

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';

// Default settings values
const DEFAULT_SETTINGS: Record<string, { value: string; description: string; category: string }> = {
  // General
  'app.name': { value: 'SIMPOTDES', description: 'Nama aplikasi', category: 'general' },
  'app.description': { value: 'Sistem Informasi Pemetaan Potensi Desa Lombok', description: 'Deskripsi aplikasi', category: 'general' },
  'app.activeYear': { value: '2026', description: 'Tahun data aktif', category: 'general' },
  
  // Map
  'map.defaultLat': { value: '-8.5833', description: 'Default latitude peta', category: 'map' },
  'map.defaultLng': { value: '116.3167', description: 'Default longitude peta', category: 'map' },
  'map.defaultZoom': { value: '10', description: 'Default zoom level peta', category: 'map' },
  
  // Security
  'security.twoFactorAuth': { value: 'false', description: 'Two-factor authentication enabled', category: 'security' },
  'security.sessionTimeout': { value: 'true', description: 'Session timeout (30min)', category: 'security' },
  'security.ipWhitelist': { value: 'false', description: 'IP whitelist enabled', category: 'security' },
  
  // Notification
  'notification.emailOnImport': { value: 'true', description: 'Email saat import selesai', category: 'notification' },
  'notification.alertOnError': { value: 'true', description: 'Alert saat error', category: 'notification' },
  'notification.weeklyReport': { value: 'false', description: 'Laporan mingguan', category: 'notification' },
};

export interface SettingsDTO {
  // General
  appName: string;
  appDescription: string;
  activeYear: string;
  
  // Map
  defaultLat: string;
  defaultLng: string;
  defaultZoom: string;
  
  // Security
  twoFactorAuth: boolean;
  sessionTimeout: boolean;
  ipWhitelist: boolean;
  
  // Notification
  emailOnImport: boolean;
  alertOnError: boolean;
  weeklyReport: boolean;
}

export interface DatabaseStats {
  totalVillages: number;
  villagesWithGeometry: number;
  lastSync: string;
  status: 'connected' | 'disconnected';
}

/**
 * Get all settings
 */
export async function getSettings(): Promise<{
  success: boolean;
  data?: SettingsDTO;
  error?: string;
}> {
  try {
    const settings = await prisma.systemSetting.findMany();
    
    // Create map for quick lookup
    const settingsMap = new Map(settings.map(s => [s.key, s.value]));
    
    // Build settings object with defaults
    const data: SettingsDTO = {
      appName: settingsMap.get('app.name') ?? DEFAULT_SETTINGS['app.name'].value,
      appDescription: settingsMap.get('app.description') ?? DEFAULT_SETTINGS['app.description'].value,
      activeYear: settingsMap.get('app.activeYear') ?? DEFAULT_SETTINGS['app.activeYear'].value,
      
      defaultLat: settingsMap.get('map.defaultLat') ?? DEFAULT_SETTINGS['map.defaultLat'].value,
      defaultLng: settingsMap.get('map.defaultLng') ?? DEFAULT_SETTINGS['map.defaultLng'].value,
      defaultZoom: settingsMap.get('map.defaultZoom') ?? DEFAULT_SETTINGS['map.defaultZoom'].value,
      
      twoFactorAuth: settingsMap.get('security.twoFactorAuth') === 'true',
      sessionTimeout: settingsMap.get('security.sessionTimeout') !== 'false',
      ipWhitelist: settingsMap.get('security.ipWhitelist') === 'true',
      
      emailOnImport: settingsMap.get('notification.emailOnImport') !== 'false',
      alertOnError: settingsMap.get('notification.alertOnError') !== 'false',
      weeklyReport: settingsMap.get('notification.weeklyReport') === 'true',
    };
    
    return { success: true, data };
  } catch (error) {
    console.error('Error fetching settings:', error);
    return { success: false, error: 'Gagal mengambil pengaturan' };
  }
}

/**
 * Save all settings
 */
export async function saveSettings(settings: SettingsDTO): Promise<{
  success: boolean;
  error?: string;
}> {
  try {
    const updates = [
      { key: 'app.name', value: settings.appName, description: DEFAULT_SETTINGS['app.name'].description, category: DEFAULT_SETTINGS['app.name'].category },
      { key: 'app.description', value: settings.appDescription, description: DEFAULT_SETTINGS['app.description'].description, category: DEFAULT_SETTINGS['app.description'].category },
      { key: 'app.activeYear', value: settings.activeYear, description: DEFAULT_SETTINGS['app.activeYear'].description, category: DEFAULT_SETTINGS['app.activeYear'].category },
      
      { key: 'map.defaultLat', value: settings.defaultLat, description: DEFAULT_SETTINGS['map.defaultLat'].description, category: DEFAULT_SETTINGS['map.defaultLat'].category },
      { key: 'map.defaultLng', value: settings.defaultLng, description: DEFAULT_SETTINGS['map.defaultLng'].description, category: DEFAULT_SETTINGS['map.defaultLng'].category },
      { key: 'map.defaultZoom', value: settings.defaultZoom, description: DEFAULT_SETTINGS['map.defaultZoom'].description, category: DEFAULT_SETTINGS['map.defaultZoom'].category },
      
      { key: 'security.twoFactorAuth', value: settings.twoFactorAuth.toString(), description: DEFAULT_SETTINGS['security.twoFactorAuth'].description, category: DEFAULT_SETTINGS['security.twoFactorAuth'].category },
      { key: 'security.sessionTimeout', value: settings.sessionTimeout.toString(), description: DEFAULT_SETTINGS['security.sessionTimeout'].description, category: DEFAULT_SETTINGS['security.sessionTimeout'].category },
      { key: 'security.ipWhitelist', value: settings.ipWhitelist.toString(), description: DEFAULT_SETTINGS['security.ipWhitelist'].description, category: DEFAULT_SETTINGS['security.ipWhitelist'].category },
      
      { key: 'notification.emailOnImport', value: settings.emailOnImport.toString(), description: DEFAULT_SETTINGS['notification.emailOnImport'].description, category: DEFAULT_SETTINGS['notification.emailOnImport'].category },
      { key: 'notification.alertOnError', value: settings.alertOnError.toString(), description: DEFAULT_SETTINGS['notification.alertOnError'].description, category: DEFAULT_SETTINGS['notification.alertOnError'].category },
      { key: 'notification.weeklyReport', value: settings.weeklyReport.toString(), description: DEFAULT_SETTINGS['notification.weeklyReport'].description, category: DEFAULT_SETTINGS['notification.weeklyReport'].category },
    ];
    
    // Upsert all settings
    await prisma.$transaction(
      updates.map(({ key, value, description, category }) =>
        prisma.systemSetting.upsert({
          where: { key },
          update: { value, updatedAt: new Date() },
          create: { key, value, description, category },
        })
      )
    );
    
    revalidatePath('/admin/settings');
    return { success: true };
  } catch (error) {
    console.error('Error saving settings:', error);
    return { success: false, error: 'Gagal menyimpan pengaturan' };
  }
}

/**
 * Get a single setting value
 */
export async function getSetting(key: string): Promise<string | null> {
  try {
    const setting = await prisma.systemSetting.findUnique({
      where: { key },
    });
    return setting?.value ?? DEFAULT_SETTINGS[key]?.value ?? null;
  } catch (error) {
    console.error('Error fetching setting:', error);
    return DEFAULT_SETTINGS[key]?.value ?? null;
  }
}

/**
 * Get database statistics
 */
export async function getDatabaseStats(): Promise<{
  success: boolean;
  data?: DatabaseStats;
  error?: string;
}> {
  try {
    const [totalVillages, withGeometryResult] = await Promise.all([
      prisma.village.count(),
      prisma.$queryRaw<[{ count: bigint }]>`
        SELECT COUNT(*) as count FROM "Village" WHERE geometry IS NOT NULL
      `.then(res => Number(res[0].count)),
    ]);
    
    return {
      success: true,
      data: {
        totalVillages,
        villagesWithGeometry: withGeometryResult,
        lastSync: new Date().toISOString(),
        status: 'connected',
      },
    };
  } catch (error) {
    console.error('Error fetching database stats:', error);
    return {
      success: true,
      data: {
        totalVillages: 0,
        villagesWithGeometry: 0,
        lastSync: '-',
        status: 'disconnected',
      },
    };
  }
}

/**
 * Initialize default settings if not exist
 */
export async function initializeSettings(): Promise<void> {
  try {
    const existingKeys = await prisma.systemSetting.findMany({
      select: { key: true },
    });
    const existingKeySet = new Set(existingKeys.map(s => s.key));
    
    const newSettings = Object.entries(DEFAULT_SETTINGS)
      .filter(([key]) => !existingKeySet.has(key))
      .map(([key, { value, description, category }]) => ({
        key,
        value,
        description,
        category,
      }));
    
    if (newSettings.length > 0) {
      await prisma.systemSetting.createMany({
        data: newSettings,
      });
    }
  } catch (error) {
    console.error('Error initializing settings:', error);
  }
}
