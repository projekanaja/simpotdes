/**
 * Export Villages API Route
 * Generates CSV or JSON export of village data
 */

import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const format = searchParams.get('format') || 'csv';
    const regency = searchParams.get('regency') || undefined;
    const idmStatus = searchParams.get('idmStatus') || undefined;

    // Build where clause for filtering
    const where: Record<string, unknown> = {};
    if (regency) {
      where.regencyName = regency;
    }
    if (idmStatus) {
      where.idmStatus = idmStatus;
    }

    // Fetch all villages (without geometry for smaller file size)
    const villages = await prisma.village.findMany({
      where,
      select: {
        id: true,
        name: true,
        districtName: true,
        regencyName: true,
        provinceName: true,
        tipeAdministrasi: true,
        kodeBpsDesa: true,
        kodePumDesa: true,
        kodeBpsKecamatan: true,
        kodePumKecamatan: true,
        kodeBpsKabupaten: true,
        kodeKabupaten: true,
        centerLat: true,
        centerLng: true,
        population: true,
        area: true,
        luasHektar: true,
        idmStatus: true,
        idmScore: true,
        povertyRate: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: [
        { regencyName: 'asc' },
        { districtName: 'asc' },
        { name: 'asc' },
      ],
    });

    if (format === 'json') {
      // Return JSON format
      const jsonData = {
        exportedAt: new Date().toISOString(),
        totalRecords: villages.length,
        filters: {
          regency: regency || 'Semua',
          idmStatus: idmStatus || 'Semua',
        },
        data: villages,
      };

      return new NextResponse(JSON.stringify(jsonData, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="data_desa_${formatDate(new Date())}.json"`,
        },
      });
    }

    // Default: CSV format
    const csvContent = generateCSV(villages);
    
    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="data_desa_${formatDate(new Date())}.csv"`,
      },
    });
  } catch (error) {
    console.error('Export error:', error);
    return NextResponse.json(
      { error: 'Gagal mengekspor data' },
      { status: 500 }
    );
  }
}

/**
 * Generate CSV content from village data
 */
function generateCSV(villages: VillageExportData[]): string {
  // CSV Headers
  const headers = [
    'Kode Desa',
    'Nama Desa',
    'Kecamatan',
    'Kabupaten',
    'Provinsi',
    'Tipe Administrasi',
    'Kode BPS Desa',
    'Kode Kemendagri Desa',
    'Kode BPS Kecamatan',
    'Kode Kemendagri Kecamatan',
    'Kode BPS Kabupaten',
    'Kode Kemendagri Kabupaten',
    'Latitude',
    'Longitude',
    'Populasi',
    'Luas (km²)',
    'Luas (Ha)',
    'Status IDM',
    'Skor IDM',
    'Tingkat Kemiskinan (%)',
    'Tanggal Dibuat',
    'Tanggal Diperbarui',
  ];

  // CSV Rows
  const rows = villages.map((village) => [
    village.id,
    escapeCSV(village.name),
    escapeCSV(village.districtName),
    escapeCSV(village.regencyName),
    escapeCSV(village.provinceName || ''),
    village.tipeAdministrasi || '',
    village.kodeBpsDesa || '',
    village.kodePumDesa || '',
    village.kodeBpsKecamatan || '',
    village.kodePumKecamatan || '',
    village.kodeBpsKabupaten || '',
    village.kodeKabupaten || '',
    village.centerLat?.toString() || '',
    village.centerLng?.toString() || '',
    village.population?.toString() || '0',
    village.area?.toString() || '',
    village.luasHektar?.toString() || '',
    translateIdmStatus(village.idmStatus),
    village.idmScore?.toString() || '',
    village.povertyRate?.toString() || '',
    village.createdAt ? formatDateTime(village.createdAt) : '',
    village.updatedAt ? formatDateTime(village.updatedAt) : '',
  ]);

  // Combine headers and rows
  const csvLines = [
    headers.join(','),
    ...rows.map((row) => row.join(',')),
  ];

  // Add BOM for Excel UTF-8 compatibility
  return '\uFEFF' + csvLines.join('\n');
}

/**
 * Escape CSV special characters
 */
function escapeCSV(value: string): string {
  if (!value) return '';
  // If value contains comma, newline, or double quote, wrap in quotes
  if (value.includes(',') || value.includes('\n') || value.includes('"')) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

/**
 * Format date for filename
 */
function formatDate(date: Date): string {
  return date.toISOString().split('T')[0].replace(/-/g, '');
}

/**
 * Format datetime for CSV
 */
function formatDateTime(date: Date): string {
  return date.toISOString().replace('T', ' ').substring(0, 19);
}

/**
 * Translate IDM status to Indonesian
 */
function translateIdmStatus(status: string | null): string {
  const translations: Record<string, string> = {
    MANDIRI:           'Mandiri',
    MAJU:              'Maju',
    BERKEMBANG:        'Berkembang',
    TERTINGGAL:        'Tertinggal',
    SANGAT_TERTINGGAL: 'Sangat Tertinggal',
  };
  return status ? translations[status] || status : '';
}

// Type for export data
interface VillageExportData {
  id: string;
  name: string;
  districtName: string;
  regencyName: string;
  provinceName: string | null;
  tipeAdministrasi: string | null;
  kodeBpsDesa: string | null;
  kodePumDesa: string | null;
  kodeBpsKecamatan: string | null;
  kodePumKecamatan: string | null;
  kodeBpsKabupaten: string | null;
  kodeKabupaten: string | null;
  centerLat: number | null;
  centerLng: number | null;
  population: number;
  area: number | null;
  luasHektar: number | null;
  idmStatus: string | null;
  idmScore: number | null;
  povertyRate: number | null;
  createdAt: Date;
  updatedAt: Date;
}
