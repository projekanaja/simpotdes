/**
 * Custom Fields Actions - Server actions for managing dynamic village fields
 */

'use server';

import prisma from '@/lib/db';
import { revalidatePath } from 'next/cache';

// Types
export interface CustomFieldInput {
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  fieldValue: string;
  fieldOrder: number;
  category: string;
}

export interface FieldTemplateInput {
  key: string;
  label: string;
  type: string;
  options?: string[];
  placeholder?: string;
  helpText?: string;
  category: string;
  order?: number;
}

// ============ FIELD TEMPLATES ============

/**
 * Get all active field templates
 */
export async function getFieldTemplates() {
  try {
    const templates = await prisma.fieldTemplate.findMany({
      where: { isActive: true },
      orderBy: [{ category: 'asc' }, { order: 'asc' }],
    });

    return {
      success: true,
      data: templates.map(t => ({
        id: t.id,
        key: t.key,
        label: t.label,
        type: t.type,
        options: t.options as string[] | undefined,
        placeholder: t.placeholder,
        helpText: t.helpText,
        category: t.category,
        order: t.order,
      })),
    };
  } catch (error) {
    console.error('Error fetching field templates:', error);
    return { success: false, error: 'Gagal mengambil template field' };
  }
}

/**
 * Create a new field template
 */
export async function createFieldTemplate(input: FieldTemplateInput) {
  try {
    const template = await prisma.fieldTemplate.create({
      data: {
        key: input.key,
        label: input.label,
        type: input.type as any,
        options: input.options,
        placeholder: input.placeholder,
        helpText: input.helpText,
        category: input.category,
        order: input.order || 0,
      },
    });

    revalidatePath('/admin/settings');
    return { success: true, data: template };
  } catch (error) {
    console.error('Error creating field template:', error);
    return { success: false, error: 'Gagal membuat template field' };
  }
}

/**
 * Delete a field template
 */
export async function deleteFieldTemplate(id: string) {
  try {
    await prisma.fieldTemplate.delete({
      where: { id },
    });

    revalidatePath('/admin/settings');
    return { success: true };
  } catch (error) {
    console.error('Error deleting field template:', error);
    return { success: false, error: 'Gagal menghapus template field' };
  }
}

/**
 * Seed default field templates
 */
export async function seedDefaultFieldTemplates() {
  const defaultTemplates: FieldTemplateInput[] = [
    // Pemerintahan
    { key: 'kepala_desa', label: 'Kepala Desa', type: 'TEXT', category: 'Pemerintahan', placeholder: 'Nama kepala desa' },
    { key: 'sekretaris_desa', label: 'Sekretaris Desa', type: 'TEXT', category: 'Pemerintahan', placeholder: 'Nama sekretaris desa' },
    { key: 'telepon_kantor', label: 'Telepon Kantor Desa', type: 'PHONE', category: 'Pemerintahan', placeholder: '08xxxxxxxxxx' },
    { key: 'email_desa', label: 'Email Desa', type: 'EMAIL', category: 'Pemerintahan', placeholder: 'desa@email.com' },
    { key: 'website_desa', label: 'Website Desa', type: 'URL', category: 'Pemerintahan', placeholder: 'https://' },
    
    // Demografi
    { key: 'jumlah_kk', label: 'Jumlah KK', type: 'NUMBER', category: 'Demografi', helpText: 'Jumlah Kepala Keluarga' },
    { key: 'jumlah_laki', label: 'Jumlah Laki-laki', type: 'NUMBER', category: 'Demografi' },
    { key: 'jumlah_perempuan', label: 'Jumlah Perempuan', type: 'NUMBER', category: 'Demografi' },
    { key: 'jumlah_rt', label: 'Jumlah RT', type: 'NUMBER', category: 'Demografi' },
    { key: 'jumlah_rw', label: 'Jumlah RW', type: 'NUMBER', category: 'Demografi' },
    { key: 'jumlah_dusun', label: 'Jumlah Dusun', type: 'NUMBER', category: 'Demografi' },
    
    // Ekonomi
    { key: 'total_ukm', label: 'Total UKM', type: 'NUMBER', category: 'Ekonomi', helpText: 'Jumlah Usaha Kecil Menengah' },
    { key: 'total_koperasi', label: 'Jumlah Koperasi', type: 'NUMBER', category: 'Ekonomi' },
    { key: 'total_bumdes', label: 'Jumlah BUMDes', type: 'NUMBER', category: 'Ekonomi' },
    { key: 'komoditas_unggulan', label: 'Komoditas Unggulan', type: 'TEXT', category: 'Ekonomi', placeholder: 'Padi, jagung, dll' },
    { key: 'sektor_utama', label: 'Sektor Utama', type: 'SELECT', category: 'Ekonomi', options: ['Pertanian', 'Peternakan', 'Perikanan', 'Perdagangan', 'Pariwisata', 'Industri', 'Jasa'] },
    
    // Pertanian
    { key: 'luas_sawah', label: 'Luas Sawah (Ha)', type: 'NUMBER', category: 'Pertanian' },
    { key: 'luas_ladang', label: 'Luas Ladang (Ha)', type: 'NUMBER', category: 'Pertanian' },
    { key: 'luas_perkebunan', label: 'Luas Perkebunan (Ha)', type: 'NUMBER', category: 'Pertanian' },
    { key: 'hasil_panen_utama', label: 'Hasil Panen Utama', type: 'TEXT', category: 'Pertanian', placeholder: 'Ton/tahun' },
    
    // Fasilitas
    { key: 'jumlah_sekolah', label: 'Jumlah Sekolah', type: 'NUMBER', category: 'Fasilitas', helpText: 'SD, SMP, SMA' },
    { key: 'jumlah_puskesmas', label: 'Jumlah Puskesmas/Posyandu', type: 'NUMBER', category: 'Fasilitas' },
    { key: 'jumlah_masjid', label: 'Jumlah Masjid', type: 'NUMBER', category: 'Fasilitas' },
    { key: 'jumlah_pasar', label: 'Jumlah Pasar', type: 'NUMBER', category: 'Fasilitas' },
    
    // Infrastruktur
    { key: 'panjang_jalan', label: 'Panjang Jalan (Km)', type: 'NUMBER', category: 'Infrastruktur' },
    { key: 'akses_internet', label: 'Akses Internet', type: 'SELECT', category: 'Infrastruktur', options: ['Baik', 'Cukup', 'Kurang', 'Tidak Ada'] },
    { key: 'sumber_air', label: 'Sumber Air Utama', type: 'SELECT', category: 'Infrastruktur', options: ['PDAM', 'Sumur', 'Mata Air', 'Sungai', 'Lainnya'] },
    { key: 'listrik', label: 'Jaringan Listrik', type: 'SELECT', category: 'Infrastruktur', options: ['PLN', 'Solar Panel', 'Belum Ada'] },
    
    // Pariwisata
    { key: 'objek_wisata', label: 'Objek Wisata', type: 'TEXTAREA', category: 'Pariwisata', placeholder: 'Deskripsi objek wisata yang ada' },
    { key: 'potensi_wisata', label: 'Potensi Wisata', type: 'TEXTAREA', category: 'Pariwisata', placeholder: 'Potensi wisata yang bisa dikembangkan' },
  ];

  let created = 0;
  let skipped = 0;

  for (const template of defaultTemplates) {
    try {
      await prisma.fieldTemplate.upsert({
        where: { key: template.key },
        update: {},
        create: {
          key: template.key,
          label: template.label,
          type: template.type as any,
          options: template.options,
          placeholder: template.placeholder,
          helpText: template.helpText,
          category: template.category,
          order: template.order || 0,
        },
      });
      created++;
    } catch {
      skipped++;
    }
  }

  return { success: true, created, skipped };
}

// ============ VILLAGE CUSTOM FIELDS ============

/**
 * Get custom fields for a village
 */
export async function getVillageCustomFields(villageId: string) {
  try {
    const fields = await prisma.villageCustomField.findMany({
      where: { villageId },
      orderBy: [{ category: 'asc' }, { fieldOrder: 'asc' }],
    });

    return {
      success: true,
      data: fields.map(f => ({
        id: f.id,
        fieldKey: f.fieldKey,
        fieldLabel: f.fieldLabel,
        fieldType: f.fieldType,
        fieldValue: f.fieldValue || '',
        fieldOrder: f.fieldOrder,
        category: f.category,
      })),
    };
  } catch (error) {
    console.error('Error fetching village custom fields:', error);
    return { success: false, error: 'Gagal mengambil custom fields' };
  }
}

/**
 * Save custom fields for a village (batch upsert)
 */
export async function saveVillageCustomFields(villageId: string, fields: CustomFieldInput[]) {
  try {
    // Delete fields that are not in the new list
    const fieldKeys = fields.map(f => f.fieldKey);
    await prisma.villageCustomField.deleteMany({
      where: {
        villageId,
        fieldKey: { notIn: fieldKeys },
      },
    });

    // Upsert all fields
    for (const field of fields) {
      await prisma.villageCustomField.upsert({
        where: {
          villageId_fieldKey: {
            villageId,
            fieldKey: field.fieldKey,
          },
        },
        update: {
          fieldLabel: field.fieldLabel,
          fieldType: field.fieldType as any,
          fieldValue: field.fieldValue,
          fieldOrder: field.fieldOrder,
          category: field.category,
        },
        create: {
          villageId,
          fieldKey: field.fieldKey,
          fieldLabel: field.fieldLabel,
          fieldType: field.fieldType as any,
          fieldValue: field.fieldValue,
          fieldOrder: field.fieldOrder,
          category: field.category,
        },
      });
    }

    revalidatePath(`/admin/villages/${villageId}`);
    revalidatePath(`/admin/villages/${villageId}/edit`);
    
    return { success: true };
  } catch (error) {
    console.error('Error saving village custom fields:', error);
    return { success: false, error: 'Gagal menyimpan custom fields' };
  }
}

// ============ FORM TEMPLATES ============

export interface FormTemplateFieldInput {
  fieldKey: string;
  fieldLabel: string;
  fieldType: string;
  options?: string[];
  category: string;
  order: number;
}

export interface FormTemplateData {
  id: string;
  name: string;
  description?: string | null;
  isDefault: boolean;
  fields: FormTemplateFieldInput[];
}

/**
 * Get all form templates
 */
export async function getFormTemplates() {
  try {
    const templates = await prisma.formTemplate.findMany({
      include: {
        fields: {
          orderBy: [{ category: 'asc' }, { order: 'asc' }],
        },
      },
      orderBy: [{ isDefault: 'desc' }, { name: 'asc' }],
    });

    return {
      success: true,
      data: templates.map(t => ({
        id: t.id,
        name: t.name,
        description: t.description,
        isDefault: t.isDefault,
        fields: t.fields.map(f => ({
          fieldKey: f.fieldKey,
          fieldLabel: f.fieldLabel,
          fieldType: f.fieldType,
          options: f.options as string[] | undefined,
          category: f.category,
          order: f.order,
        })),
      })),
    };
  } catch (error) {
    console.error('Error fetching form templates:', error);
    return { success: false, error: 'Gagal mengambil form templates' };
  }
}

/**
 * Create a new form template from current fields
 */
export async function createFormTemplate(
  name: string,
  description: string | undefined,
  fields: FormTemplateFieldInput[]
) {
  try {
    const template = await prisma.formTemplate.create({
      data: {
        name,
        description,
        fields: {
          create: fields.map((f, idx) => ({
            fieldKey: f.fieldKey,
            fieldLabel: f.fieldLabel,
            fieldType: f.fieldType as any,
            options: f.options,
            category: f.category,
            order: f.order ?? idx,
          })),
        },
      },
      include: { fields: true },
    });

    revalidatePath('/admin/villages');
    return { success: true, data: template };
  } catch (error) {
    console.error('Error creating form template:', error);
    return { success: false, error: 'Gagal membuat form template' };
  }
}

/**
 * Delete a form template
 */
export async function deleteFormTemplate(id: string) {
  try {
    await prisma.formTemplate.delete({
      where: { id },
    });

    revalidatePath('/admin/villages');
    return { success: true };
  } catch (error) {
    console.error('Error deleting form template:', error);
    return { success: false, error: 'Gagal menghapus form template' };
  }
}

/**
 * Set a form template as default
 */
export async function setDefaultFormTemplate(id: string) {
  try {
    // Remove default from all templates
    await prisma.formTemplate.updateMany({
      where: { isDefault: true },
      data: { isDefault: false },
    });

    // Set the new default
    await prisma.formTemplate.update({
      where: { id },
      data: { isDefault: true },
    });

    revalidatePath('/admin/villages');
    return { success: true };
  } catch (error) {
    console.error('Error setting default form template:', error);
    return { success: false, error: 'Gagal mengatur template default' };
  }
}

