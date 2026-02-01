'use client';

import { useState } from 'react';
import { Plus, Trash2, X, Save, FolderOpen, Star, StarOff } from 'lucide-react';
import { 
  createFormTemplate, 
  deleteFormTemplate, 
  setDefaultFormTemplate,
  FormTemplateData 
} from '@/actions/custom-fields-actions';

export type FieldType = 'TEXT' | 'TEXTAREA' | 'NUMBER' | 'EMAIL' | 'PHONE' | 'URL' | 'DATE' | 'SELECT';

export interface CustomField {
  id?: string;
  fieldKey: string;
  fieldLabel: string;
  fieldType: FieldType;
  fieldValue: string;
  fieldOrder: number;
  category: string;
}

export interface FieldTemplate {
  id: string;
  key: string;
  label: string;
  type: FieldType;
  options?: string[];
  placeholder?: string | null;
  helpText?: string | null;
  category: string;
  order: number;
}

interface Props {
  initialFields: CustomField[];
  availableTemplates: FieldTemplate[];
  formTemplates?: FormTemplateData[];
  onFieldsChange: (fields: CustomField[]) => void;
}

const FIELD_TYPES: { value: FieldType; label: string; description: string }[] = [
  { value: 'TEXT', label: 'Teks', description: 'Input teks singkat' },
  { value: 'TEXTAREA', label: 'Teks Panjang', description: 'Input teks multi-baris' },
  { value: 'NUMBER', label: 'Angka', description: 'Input angka/numerik' },
  { value: 'EMAIL', label: 'Email', description: 'Alamat email' },
  { value: 'PHONE', label: 'Telepon', description: 'Nomor telepon' },
  { value: 'URL', label: 'URL/Link', description: 'Alamat website' },
  { value: 'DATE', label: 'Tanggal', description: 'Input tanggal' },
  { value: 'SELECT', label: 'Pilihan', description: 'Dropdown pilihan' },
];

const CATEGORIES = [
  'Pemerintahan',
  'Demografi',
  'Ekonomi',
  'Pertanian',
  'Fasilitas',
  'Infrastruktur',
  'Pariwisata',
  'Lainnya',
];

export function DynamicFieldsSection({
  initialFields,
  availableTemplates,
  formTemplates = [],
  onFieldsChange,
}: Props) {
  const [fields, setFields] = useState<CustomField[]>(initialFields);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'template' | 'custom'>('template');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  
  // Custom field form state
  const [customLabel, setCustomLabel] = useState('');
  const [customType, setCustomType] = useState<FieldType>('TEXT');
  const [customCategory, setCustomCategory] = useState('Lainnya');
  const [customCategoryInput, setCustomCategoryInput] = useState('');
  const [isCustomCategory, setIsCustomCategory] = useState(false);
  const [customOptions, setCustomOptions] = useState(''); // For SELECT type
  
  // Form template modal states
  const [isFormTemplateModalOpen, setIsFormTemplateModalOpen] = useState(false);
  const [formTemplateMode, setFormTemplateMode] = useState<'save' | 'load'>('load');
  const [newTemplateName, setNewTemplateName] = useState('');
  const [newTemplateDescription, setNewTemplateDescription] = useState('');
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [localFormTemplates, setLocalFormTemplates] = useState<FormTemplateData[]>(formTemplates);

  const resetModalForm = () => {
    setSelectedTemplate('');
    setCustomLabel('');
    setCustomType('TEXT');
    setCustomCategory('Lainnya');
    setCustomCategoryInput('');
    setIsCustomCategory(false);
    setCustomOptions('');
    setModalMode('template');
  };

  const openModal = () => {
    resetModalForm();
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    resetModalForm();
  };

  const addFieldFromTemplate = () => {
    const template = availableTemplates.find(t => t.key === selectedTemplate);
    if (!template) return;

    // Check if already exists
    if (fields.some(f => f.fieldKey === template.key)) {
      alert('Field ini sudah ditambahkan');
      return;
    }

    const newField: CustomField = {
      fieldKey: template.key,
      fieldLabel: template.label,
      fieldType: template.type,
      fieldValue: '',
      fieldOrder: fields.length,
      category: template.category,
    };

    const updated = [...fields, newField];
    setFields(updated);
    onFieldsChange(updated);
    closeModal();
  };

  const addCustomField = () => {
    if (!customLabel.trim()) {
      alert('Label field harus diisi');
      return;
    }

    // Get final category value
    const finalCategory = isCustomCategory ? customCategoryInput.trim() : customCategory;
    if (!finalCategory) {
      alert('Kategori harus diisi');
      return;
    }

    // Generate key from label
    const fieldKey = `custom_${customLabel.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '')}_${Date.now()}`;

    // Check if label already exists
    if (fields.some(f => f.fieldLabel.toLowerCase() === customLabel.toLowerCase())) {
      alert('Field dengan label ini sudah ada');
      return;
    }

    const newField: CustomField = {
      fieldKey,
      fieldLabel: customLabel.trim(),
      fieldType: customType,
      fieldValue: '',
      fieldOrder: fields.length,
      category: finalCategory,
    };

    const updated = [...fields, newField];
    setFields(updated);
    onFieldsChange(updated);
    closeModal();
  };

  // Form Template Functions
  const openFormTemplateModal = (mode: 'save' | 'load') => {
    setFormTemplateMode(mode);
    setNewTemplateName('');
    setNewTemplateDescription('');
    setIsFormTemplateModalOpen(true);
  };

  const closeFormTemplateModal = () => {
    setIsFormTemplateModalOpen(false);
    setNewTemplateName('');
    setNewTemplateDescription('');
  };

  const handleSaveAsTemplate = async () => {
    if (!newTemplateName.trim()) {
      alert('Nama template harus diisi');
      return;
    }

    if (fields.length === 0) {
      alert('Tidak ada field untuk disimpan sebagai template');
      return;
    }

    setIsSavingTemplate(true);
    try {
      const templateFields = fields.map((f, idx) => ({
        fieldKey: f.fieldKey,
        fieldLabel: f.fieldLabel,
        fieldType: f.fieldType,
        category: f.category,
        order: idx,
      }));

      const result = await createFormTemplate(
        newTemplateName.trim(),
        newTemplateDescription.trim() || undefined,
        templateFields
      );

      if (result.success && result.data) {
        // Update local templates list
        setLocalFormTemplates(prev => [...prev, {
          id: result.data!.id,
          name: result.data!.name,
          description: result.data!.description,
          isDefault: result.data!.isDefault,
          fields: templateFields,
        }]);
        alert('Template berhasil disimpan!');
        closeFormTemplateModal();
      } else {
        alert(result.error || 'Gagal menyimpan template');
      }
    } catch (error) {
      console.error('Error saving template:', error);
      alert('Terjadi kesalahan saat menyimpan template');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const handleLoadTemplate = (template: FormTemplateData) => {
    // Convert template fields to custom fields (without values)
    const newFields: CustomField[] = template.fields.map((f, idx) => ({
      fieldKey: f.fieldKey,
      fieldLabel: f.fieldLabel,
      fieldType: f.fieldType as FieldType,
      fieldValue: '',
      fieldOrder: idx,
      category: f.category,
    }));

    // Merge with existing fields (keep existing values, add new fields)
    const existingKeys = new Set(fields.map(f => f.fieldKey));
    const fieldsToAdd = newFields.filter(f => !existingKeys.has(f.fieldKey));
    
    const merged = [...fields, ...fieldsToAdd];
    setFields(merged);
    onFieldsChange(merged);
    closeFormTemplateModal();
    
    if (fieldsToAdd.length > 0) {
      alert(`${fieldsToAdd.length} field ditambahkan dari template "${template.name}"`);
    } else {
      alert('Semua field dari template sudah ada');
    }
  };

  const handleDeleteTemplate = async (templateId: string, templateName: string) => {
    if (!confirm(`Hapus template "${templateName}"?`)) return;

    try {
      const result = await deleteFormTemplate(templateId);
      if (result.success) {
        setLocalFormTemplates(prev => prev.filter(t => t.id !== templateId));
      } else {
        alert(result.error || 'Gagal menghapus template');
      }
    } catch (error) {
      console.error('Error deleting template:', error);
      alert('Terjadi kesalahan saat menghapus template');
    }
  };

  const handleSetDefault = async (templateId: string) => {
    try {
      const result = await setDefaultFormTemplate(templateId);
      if (result.success) {
        setLocalFormTemplates(prev => prev.map(t => ({
          ...t,
          isDefault: t.id === templateId,
        })));
      } else {
        alert(result.error || 'Gagal mengatur template default');
      }
    } catch (error) {
      console.error('Error setting default template:', error);
      alert('Terjadi kesalahan');
    }
  };

  const updateField = (index: number, value: string) => {
    const updated = [...fields];
    updated[index].fieldValue = value;
    setFields(updated);
    onFieldsChange(updated);
  };

  const removeField = (index: number) => {
    const updated = fields.filter((_, i) => i !== index);
    setFields(updated);
    onFieldsChange(updated);
  };

  const renderFieldInput = (field: CustomField, index: number) => {
    const template = availableTemplates.find(t => t.key === field.fieldKey);
    const baseClass = "w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500";
    
    switch (field.fieldType) {
      case 'TEXTAREA':
        return (
          <textarea
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            placeholder={template?.placeholder || `Masukkan ${field.fieldLabel.toLowerCase()}`}
            rows={3}
            className={baseClass}
          />
        );
      
      case 'NUMBER':
        return (
          <input
            type="number"
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            placeholder={template?.placeholder || '0'}
            className={baseClass}
          />
        );
      
      case 'EMAIL':
        return (
          <input
            type="email"
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            placeholder={template?.placeholder || 'email@contoh.com'}
            className={baseClass}
          />
        );
      
      case 'PHONE':
        return (
          <input
            type="tel"
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            placeholder={template?.placeholder || '08xxxxxxxxxx'}
            className={baseClass}
          />
        );
      
      case 'URL':
        return (
          <input
            type="url"
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            placeholder={template?.placeholder || 'https://'}
            className={baseClass}
          />
        );
      
      case 'DATE':
        return (
          <input
            type="date"
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            className={baseClass}
          />
        );
      
      case 'SELECT':
        const options = template?.options || [];
        return (
          <select
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            className={baseClass}
          >
            <option value="">Pilih {field.fieldLabel}</option>
            {options.map((opt) => (
              <option key={opt} value={opt}>{opt}</option>
            ))}
          </select>
        );
      
      default: // TEXT
        return (
          <input
            type="text"
            value={field.fieldValue}
            onChange={(e) => updateField(index, e.target.value)}
            placeholder={template?.placeholder || `Masukkan ${field.fieldLabel.toLowerCase()}`}
            className={baseClass}
          />
        );
    }
  };

  // Group templates by category
  const groupedTemplates = availableTemplates.reduce((acc, template) => {
    const category = template.category || 'Lainnya';
    if (!acc[category]) acc[category] = [];
    acc[category].push(template);
    return acc;
  }, {} as Record<string, FieldTemplate[]>);

  // Group fields by category for display
  const groupedFields = fields.reduce((acc, field) => {
    const category = field.category || 'Lainnya';
    if (!acc[category]) acc[category] = [];
    acc[category].push({ field, index: fields.indexOf(field) });
    return acc;
  }, {} as Record<string, { field: CustomField; index: number }[]>);

  // Available templates that haven't been added yet
  const availableToAdd = Object.entries(groupedTemplates).reduce((acc, [category, templates]) => {
    const filtered = templates.filter(t => !fields.some(f => f.fieldKey === t.key));
    if (filtered.length > 0) {
      acc[category] = filtered;
    }
    return acc;
  }, {} as Record<string, FieldTemplate[]>);

  return (
    <div className="rounded-xl bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold text-gray-800">
            Informasi Tambahan
          </h2>
          <p className="text-sm text-gray-500">
            Data statistik seperti pertanian, UKM, fasilitas, dan informasi lainnya
          </p>
        </div>
        <div className="flex gap-2">
          {/* Form Template Buttons */}
          <button
            type="button"
            onClick={() => openFormTemplateModal('load')}
            className="flex items-center gap-2 rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
            title="Muat form template"
          >
            <FolderOpen className="h-4 w-4" />
            Template
          </button>
          {fields.length > 0 && (
            <button
              type="button"
              onClick={() => openFormTemplateModal('save')}
              className="flex items-center gap-2 rounded-lg border border-green-300 px-3 py-2 text-sm font-medium text-green-700 transition hover:bg-green-50"
              title="Simpan sebagai template"
            >
              <Save className="h-4 w-4" />
              Simpan Template
            </button>
          )}
          <button
            type="button"
            onClick={openModal}
            className="flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            <Plus className="h-4 w-4" />
            Tambah Field
          </button>
        </div>
      </div>

      {/* Existing Fields by Category */}
      {Object.keys(groupedFields).length > 0 ? (
        <div className="space-y-6">
          {Object.entries(groupedFields).map(([category, items]) => (
            <div key={category} className="border-l-4 border-blue-200 pl-4">
              <h3 className="mb-3 text-sm font-semibold text-gray-700">{category}</h3>
              <div className="space-y-3">
                {items.map(({ field, index }) => (
                  <div key={field.fieldKey} className="flex gap-3 items-start">
                    <div className="flex-1">
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        {field.fieldLabel}
                        <span className="ml-2 text-xs font-normal text-gray-400">
                          ({FIELD_TYPES.find(t => t.value === field.fieldType)?.label || field.fieldType})
                        </span>
                      </label>
                      {renderFieldInput(field, index)}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeField(index)}
                      className="mt-6 rounded-lg p-2 text-red-600 transition hover:bg-red-50"
                      title="Hapus field"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-lg border-2 border-dashed border-gray-200 p-8 text-center">
          <p className="text-sm text-gray-500">
            Belum ada informasi tambahan
          </p>
          <p className="mt-1 text-xs text-gray-400">
            Klik tombol "Tambah Field" untuk menambahkan informasi
          </p>
        </div>
      )}

      {/* Add Field Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">Tambah Field Baru</h3>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mode Toggle */}
            <div className="mb-4 flex rounded-lg bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => setModalMode('template')}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                  modalMode === 'template'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Pilih dari Template
              </button>
              <button
                type="button"
                onClick={() => setModalMode('custom')}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                  modalMode === 'custom'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Buat Custom
              </button>
            </div>

            {modalMode === 'template' ? (
              /* Template Selection */
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Pilih Template Field
                  </label>
                  <select
                    value={selectedTemplate}
                    onChange={(e) => setSelectedTemplate(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="">Pilih template...</option>
                    {Object.entries(availableToAdd).map(([category, templates]) => (
                      <optgroup key={category} label={category}>
                        {templates.map(template => (
                          <option key={template.key} value={template.key}>
                            {template.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  {Object.keys(availableToAdd).length === 0 && (
                    <p className="mt-2 text-sm text-gray-500">
                      Semua template sudah ditambahkan. Gunakan mode "Buat Custom" untuk menambah field baru.
                    </p>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={addFieldFromTemplate}
                    disabled={!selectedTemplate}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    Tambahkan
                  </button>
                </div>
              </div>
            ) : (
              /* Custom Field Form */
              <div className="space-y-4">
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">
                    Label Field <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Contoh: Jumlah Ternak, Nama Kepala Dusun"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Tipe Data
                    </label>
                    <select
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value as FieldType)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    >
                      {FIELD_TYPES.map(type => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                    <p className="mt-1 text-xs text-gray-500">
                      {FIELD_TYPES.find(t => t.value === customType)?.description}
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Kategori
                    </label>
                    {!isCustomCategory ? (
                      <div className="space-y-2">
                        <select
                          value={customCategory}
                          onChange={(e) => setCustomCategory(e.target.value)}
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          {CATEGORIES.map(cat => (
                            <option key={cat} value={cat}>{cat}</option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => setIsCustomCategory(true)}
                          className="text-xs text-blue-600 hover:underline"
                        >
                          + Buat kategori baru
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <input
                          type="text"
                          value={customCategoryInput}
                          onChange={(e) => setCustomCategoryInput(e.target.value)}
                          placeholder="Nama kategori baru"
                          className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            setIsCustomCategory(false);
                            setCustomCategoryInput('');
                          }}
                          className="text-xs text-gray-600 hover:underline"
                        >
                          ← Pilih dari daftar
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {customType === 'SELECT' && (
                  <div>
                    <label className="mb-1 block text-sm font-medium text-gray-700">
                      Opsi Pilihan (pisahkan dengan koma)
                    </label>
                    <input
                      type="text"
                      value={customOptions}
                      onChange={(e) => setCustomOptions(e.target.value)}
                      placeholder="Contoh: Baik, Cukup, Kurang"
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                )}

                <div className="flex justify-end gap-2 pt-4">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    onClick={addCustomField}
                    disabled={!customLabel.trim()}
                    className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-blue-700 disabled:opacity-50"
                  >
                    Tambahkan
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Form Template Modal */}
      {isFormTemplateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl max-h-[80vh] overflow-hidden flex flex-col">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-semibold text-gray-800">
                {formTemplateMode === 'save' ? 'Simpan sebagai Template' : 'Muat Form Template'}
              </h3>
              <button
                type="button"
                onClick={closeFormTemplateModal}
                className="rounded-lg p-1 text-gray-400 transition hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Mode Toggle */}
            <div className="mb-4 flex rounded-lg bg-gray-100 p-1">
              <button
                type="button"
                onClick={() => setFormTemplateMode('load')}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                  formTemplateMode === 'load'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Muat Template
              </button>
              <button
                type="button"
                onClick={() => setFormTemplateMode('save')}
                className={`flex-1 rounded-md px-3 py-2 text-sm font-medium transition ${
                  formTemplateMode === 'save'
                    ? 'bg-white text-blue-600 shadow-sm'
                    : 'text-gray-600 hover:text-gray-800'
                }`}
              >
                Simpan Baru
              </button>
            </div>

            {formTemplateMode === 'load' ? (
              /* Load Template */
              <div className="flex-1 overflow-y-auto">
                {localFormTemplates.length === 0 ? (
                  <div className="rounded-lg border-2 border-dashed border-gray-200 p-8 text-center">
                    <p className="text-sm text-gray-500">Belum ada form template tersimpan</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Buat field dan simpan sebagai template untuk digunakan di desa lain
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {localFormTemplates.map(template => (
                      <div
                        key={template.id}
                        className="rounded-lg border border-gray-200 p-4 hover:border-blue-300 transition"
                      >
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium text-gray-800">{template.name}</h4>
                              {template.isDefault && (
                                <span className="rounded-full bg-yellow-100 px-2 py-0.5 text-xs font-medium text-yellow-700">
                                  Default
                                </span>
                              )}
                            </div>
                            {template.description && (
                              <p className="mt-1 text-sm text-gray-500">{template.description}</p>
                            )}
                            <p className="mt-2 text-xs text-gray-400">
                              {template.fields.length} field: {' '}
                              {template.fields.slice(0, 3).map(f => f.fieldLabel).join(', ')}
                              {template.fields.length > 3 && ` +${template.fields.length - 3} lainnya`}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleSetDefault(template.id)}
                              className={`rounded p-1.5 transition ${
                                template.isDefault
                                  ? 'text-yellow-500'
                                  : 'text-gray-400 hover:text-yellow-500 hover:bg-yellow-50'
                              }`}
                              title={template.isDefault ? 'Template default' : 'Jadikan default'}
                            >
                              {template.isDefault ? (
                                <Star className="h-4 w-4 fill-current" />
                              ) : (
                                <StarOff className="h-4 w-4" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteTemplate(template.id, template.name)}
                              className="rounded p-1.5 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                              title="Hapus template"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleLoadTemplate(template)}
                          className="mt-3 w-full rounded-lg bg-blue-50 py-2 text-sm font-medium text-blue-600 transition hover:bg-blue-100"
                        >
                          Gunakan Template Ini
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              /* Save Template */
              <div className="space-y-4">
                {fields.length === 0 ? (
                  <div className="rounded-lg border-2 border-dashed border-gray-200 p-8 text-center">
                    <p className="text-sm text-gray-500">Tidak ada field untuk disimpan</p>
                    <p className="mt-1 text-xs text-gray-400">
                      Tambahkan field terlebih dahulu sebelum menyimpan sebagai template
                    </p>
                  </div>
                ) : (
                  <>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Nama Template <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="text"
                        value={newTemplateName}
                        onChange={(e) => setNewTemplateName(e.target.value)}
                        placeholder="Contoh: Template Desa Pertanian"
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium text-gray-700">
                        Deskripsi (opsional)
                      </label>
                      <textarea
                        value={newTemplateDescription}
                        onChange={(e) => setNewTemplateDescription(e.target.value)}
                        placeholder="Deskripsi singkat tentang template ini"
                        rows={2}
                        className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-800 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                      />
                    </div>
                    <div className="rounded-lg bg-gray-50 p-3">
                      <p className="text-xs font-medium text-gray-600 mb-2">
                        Field yang akan disimpan ({fields.length}):
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {fields.map(f => (
                          <span
                            key={f.fieldKey}
                            className="rounded-full bg-white px-2 py-1 text-xs text-gray-600 border border-gray-200"
                          >
                            {f.fieldLabel}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={closeFormTemplateModal}
                        className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={handleSaveAsTemplate}
                        disabled={!newTemplateName.trim() || isSavingTemplate}
                        className="rounded-lg bg-green-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-green-700 disabled:opacity-50"
                      >
                        {isSavingTemplate ? 'Menyimpan...' : 'Simpan Template'}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
