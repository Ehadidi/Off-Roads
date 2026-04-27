'use client';

import { useState, useEffect } from 'react';
import { useApi } from '@/hooks/useApi';
import toast from 'react-hot-toast';
import { useLocale } from '@/app/contexts/LocaleContext';
import Button from '@/app/components/Button';
import Loader from '@/app/components/Loader';
import Modal from '@/app/components/Modal';
import { Input, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, DatePicker } from '@/app/components/ui';

interface Coverage {
  id: number;
  main_category_id: {
    id: number;
    name: string;
    parent_id: number | null;
  };
  sub_category_id: {
    id: number;
    name: string;
    parent_id: number | null;
  };
  coverage_description: string;
  coverage_exclusions: string;
  coverage_duration_type: string;
  coverage_duration_value: number;
  valid_to: string;
  coverage_cap: string;
  is_active: boolean;
}

interface ApiResponse {
  key: string;
  msg: string;
  data: {
    insurance_coverages: Coverage[];
    pagination: {
      total_items: number;
      current_page: number;
      total_pages: number;
    };
  };
}

interface Category {
  id: number;
  name: string;
  parent_id: number | null;
}

interface CategoriesApiResponse {
  key: string;
  msg: string;
  data: Category[];
}

export default function InsuranceCoverage() {
  const { api } = useApi();
  const { t, dir } = useLocale();
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState('all');
  const [coverages, setCoverages] = useState<Coverage[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [togglingId, setTogglingId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [subCategories, setSubCategories] = useState<Category[]>([]);
  const [isLoadingSubCategories, setIsLoadingSubCategories] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingCoverage, setEditingCoverage] = useState<Coverage | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingCoverage, setDeletingCoverage] = useState<Coverage | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editSubCategories, setEditSubCategories] = useState<Category[]>([]);
  const [isLoadingEditSubCategories, setIsLoadingEditSubCategories] = useState(false);
  const [editFormData, setEditFormData] = useState({
    main_category_id: 0,
    sub_category_id: 0,
    coverage_description: '',
    coverage_exclusions: '',
    coverage_duration_type: 'day',
    coverage_duration_value: 30,
    valid_to: '',
    coverage_cap: 10000,
    is_active: true
  });

  // Form state for add coverage
  const [formData, setFormData] = useState({
    main_category_id: 0,
    sub_category_id: 0,
    coverage_description: '',
    coverage_exclusions: '',
    coverage_duration_type: 'day',
    coverage_duration_value: 30,
    valid_to: '',
    coverage_cap: 10000,
    is_active: true
  });

  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.coverage')}`;
  }, [t]);

  useEffect(() => {
    fetchCoverages();
    fetchCategories();
  }, []);

  const fetchSubCategories = async (parentId: number) => {
    setIsLoadingSubCategories(true);
    try {
      const res = await api.get<CategoriesApiResponse>(`general/categories/${parentId}`);
      if (res.key === 'success') {
        setSubCategories(res.data);
        setFormData(prev => ({ ...prev, sub_category_id: res.data[0]?.id ?? 0 }));
      }
    } catch {
      // silent
    } finally {
      setIsLoadingSubCategories(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get<CategoriesApiResponse>('general/categories');
      if (res.key === 'success') {
        setCategories(res.data);
      } else {
        toast.error(res.msg || t('coverage.loadCategoriesError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('coverage.loadCategoriesErrorGeneric'));
    }
  };

  const fetchCoverages = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<ApiResponse>('provider/insurance-coverages');
      
      if (res.key === 'success') {
        setCoverages(res.data.insurance_coverages);
      } else {
        toast.error(res.msg || t('coverage.loadError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('coverage.loadErrorGeneric'));
    } finally {
      setIsLoading(false);
    }
  };

  const handleToggleActive = async (coverage: Coverage) => {
    setTogglingId(coverage.id);
    try {
      const newStatus = !coverage.is_active;
      const res = await api.patch<{ key: string; msg: string }>(
        `provider/insurance-coverages/${coverage.id}/toggle-active?_method=PATCH`,
        { is_active: newStatus }
      );

      if (res.key === 'success') {
        toast.success(res.msg || (newStatus ? t('coverage.enableSuccess') : t('coverage.disableSuccess')));
        // Update local state
        setCoverages(prev => prev.map(c => 
          c.id === coverage.id ? { ...c, is_active: newStatus } : c
        ));
      } else {
        toast.error(res.msg || t('coverage.toggleError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('coverage.toggleErrorGeneric'));
    } finally {
      setTogglingId(null);
    }
  };

  const fetchEditSubCategories = async (parentId: number) => {
    setIsLoadingEditSubCategories(true);
    try {
      const res = await api.get<CategoriesApiResponse>(`general/categories/${parentId}`);
      if (res.key === 'success') {
        setEditSubCategories(res.data);
      }
    } catch {
      // silent
    } finally {
      setIsLoadingEditSubCategories(false);
    }
  };

  const handleOpenEdit = (coverage: Coverage) => {
    setEditingCoverage(coverage);
    setEditFormData({
      main_category_id: coverage.main_category_id.id,
      sub_category_id: coverage.sub_category_id.id,
      coverage_description: coverage.coverage_description,
      coverage_exclusions: coverage.coverage_exclusions,
      coverage_duration_type: coverage.coverage_duration_type,
      coverage_duration_value: coverage.coverage_duration_value,
      valid_to: coverage.valid_to,
      coverage_cap: parseInt(coverage.coverage_cap) || 0,
      is_active: coverage.is_active
    });
    fetchEditSubCategories(coverage.main_category_id.id);
    setShowEditModal(true);
  };

  const handleEditCoverage = async () => {
    if (!editingCoverage) return;
    setIsEditing(true);
    try {
      const res = await api.put<{ key: string; msg: string }>(
        `provider/insurance-coverages/${editingCoverage.id}`,
        editFormData
      );
      if (res.key === 'success') {
        setShowEditModal(false);
        setShowSuccessModal(true);
        fetchCoverages();
        setTimeout(() => setShowSuccessModal(false), 2000);
      } else {
        toast.error(res.msg || t('coverage.editError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('coverage.editErrorGeneric'));
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeleteCoverage = async () => {
    if (!deletingCoverage) return;
    setIsDeleting(true);
    try {
      const res = await api.delete<{ key: string; msg: string }>(
        `provider/insurance-coverages/${deletingCoverage.id}`
      );
      if (res.key === 'success') {
        toast.success(res.msg || t('coverage.deleteSuccess'));
        setShowDeleteConfirm(false);
        setDeletingCoverage(null);
        fetchCoverages();
      } else {
        toast.error(res.msg || t('coverage.deleteError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('coverage.deleteErrorGeneric'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSaveCoverage = async () => {
    setIsSaving(true);
    try {
      const res = await api.post<{ key: string; msg: string; data?: Coverage }>(
        'provider/insurance-coverages',
        formData
      );

      if (res.key === 'success') {
        setShowAddModal(false);
        setShowSuccessModal(true);
        // Reset form
        setFormData({
          main_category_id: 0,
          sub_category_id: 0,
          coverage_description: '',
          coverage_exclusions: '',
          coverage_duration_type: 'day',
          coverage_duration_value: 30,
          valid_to: '',
          coverage_cap: 10000,
          is_active: true
        });
        // Refresh coverages list
        fetchCoverages();
        // Hide success modal after 2 seconds
        setTimeout(() => setShowSuccessModal(false), 2000);
      } else {
        toast.error(res.msg || t('coverage.saveError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('coverage.saveErrorGeneric'));
    } finally {
      setIsSaving(false);
    }
  };

  const filteredCoverages = selectedActivity === 'all' 
    ? coverages 
    : coverages.filter(c => c.main_category_id.name === selectedActivity);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary mb-2">{t('coverage.pageTitle')}</h1>
        <p className="text-gray-600 text-[13px]">{t('coverage.pageSubtitle')}</p>
      </div>

      <div className="bg-white rounded-lg shadow-sm p-5 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-[13px] font-bold text-secondary">{t('coverage.filterByActivity')}</label>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedActivity('all')}
                className={`px-4 py-2 rounded-lg text-[13px] whitespace-nowrap cursor-pointer transition-all ${
                  selectedActivity === 'all' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {t('coverage.all')}
              </button>
              {categories.map((category) => (
                <button
                  key={category.id}
                  onClick={() => setSelectedActivity(category.name)}
                  className={`px-4 py-2 rounded-lg text-[13px] whitespace-nowrap cursor-pointer transition-all ${
                    selectedActivity === category.name ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {category.name}
                </button>
              ))}
            </div>
          </div>
          <Button
            variant="primary"
            size="md"
            icon="ri-add-line"
            onClick={() => setShowAddModal(true)}
          >
            {t('coverage.addNewCoverage')}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Loader message={t('coverage.loading')} />
      ) : coverages.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <i className="ri-inbox-line text-6xl text-gray-300 mb-4"></i>
          <p className="text-gray-600">{t('coverage.noCoverages')}</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {filteredCoverages.map((coverage) => (
            <div key={coverage.id} className="bg-white rounded-lg shadow-md p-6 border-r-4 border-primary">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="bg-secondary w-12 h-12 rounded-lg flex items-center justify-center">
                    <i className={`${
                      coverage.main_category_id.name.includes('بري') ? 'ri-truck-line' :
                      coverage.main_category_id.name.includes('مائ') ? 'ri-ship-line' : 'ri-plane-line'
                    } text-2xl text-white w-6 h-6 flex items-center justify-center`}></i>
                  </div>
                  <div>
                    <h3 className="text-md font-bold text-secondary">{coverage.sub_category_id.name}</h3>
                    <span className="text-[12px] text-gray-600">{t('coverage.mainActivity')}: {coverage.main_category_id.name}</span>
                  </div>
                </div>
                <span className={`px-4 py-2 rounded-full text-[13px] font-medium whitespace-nowrap ${
                  coverage.is_active ? 'bg-green-100 text-green-700' : 'bg-red-200 text-red-700'
                }`}>
                  {coverage.is_active ? t('coverage.active') : t('coverage.inactive')}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                <div>
                  <label className="text-[13px] font-bold text-gray-700 block mb-1">{t('coverage.coverageDescription')}</label>
                  <p className="text-[13px] text-gray-600">{coverage.coverage_description}</p>
                </div>
                <div>
                  <label className="text-[13px] font-bold text-gray-700 block mb-1">{t('coverage.coverageExclusions')}</label>
                  <p className="text-[13px] text-gray-600">{coverage.coverage_exclusions}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-4 border-t border-gray-200">
                <div>
                  <label className="text-xs text-gray-500 block mb-1">{t('coverage.coverageDuration')}</label>
                  <p className="text-[13px] font-bold text-secondary">{coverage.coverage_duration_value} {coverage.coverage_duration_type === 'day' ? t('coverage.day') : t('coverage.month')}</p>
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">{t('coverage.validityDate')}</label>
                  <p className="text-[13px] font-bold text-secondary">{coverage.valid_to}</p>
                </div>
                <div>
                  <label className="text-xs text-gray-500 block mb-1">{t('coverage.coverageCap')}</label>
                  <p className="text-[13px] font-bold text-secondary">{coverage.coverage_cap} {t('coverage.sar')}</p>
                </div>
                <div className="flex justify-end gap-2">
                  <Button
                    variant="dark"
                    size="md"
                    icon="ri-edit-line"
                    onClick={() => handleOpenEdit(coverage)}
                  >
                    {t('coverage.edit')}
                  </Button>
                  <Button
                    variant="danger"
                    size="md"
                    icon="ri-delete-bin-line"
                    onClick={() => { setDeletingCoverage(coverage); setShowDeleteConfirm(true); }}
                  >
                    {t('coverage.delete')}
                  </Button>
                  <Button 
                    variant={coverage.is_active ? 'warning' : 'success'} 
                    size="md"
                    onClick={() => handleToggleActive(coverage)}
                    disabled={togglingId === coverage.id}
                    loading={togglingId === coverage.id}
                  >
                    {coverage.is_active ? t('coverage.disable') : t('coverage.enable')}
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal isOpen={showAddModal} onClose={() => setShowAddModal(false)} size="lg">
            <div className="p-6">
            <h3 className="text-2xl font-bold text-secondary mb-6">{t('coverage.addCoverageTitle')}</h3>
            
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Select
                  value={formData.main_category_id === 0 ? '' : formData.main_category_id.toString()}
                  onValueChange={(value) => {
                    const id = parseInt(value);
                    setFormData(prev => ({ ...prev, main_category_id: id, sub_category_id: 0 }));
                    fetchSubCategories(id);
                  }}
                >
                  <SelectTrigger label={t('coverage.mainActivity')}>
                    <SelectValue placeholder={t('coverage.selectCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id.toString()} dir={dir}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={formData.sub_category_id === 0 ? '' : formData.sub_category_id.toString()}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, sub_category_id: parseInt(value) }))}
                  disabled={formData.main_category_id === 0 || isLoadingSubCategories || subCategories.length === 0}
                >
                  <SelectTrigger label={t('coverage.subCategory')}>
                    <SelectValue placeholder={t('coverage.selectCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    {subCategories.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id.toString()} dir={dir}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Textarea
                className="h-[50px]"
                label={t('coverage.coverageDescription')}
                rows={3}
                value={formData.coverage_description}
                onChange={(e) => setFormData(prev => ({ ...prev, coverage_description: e.target.value }))}
              />

              <Textarea
                className="h-[50px]"
                label={t('coverage.coverageExclusions')}
                rows={2}
                value={formData.coverage_exclusions}
                onChange={(e) => setFormData(prev => ({ ...prev, coverage_exclusions: e.target.value }))}
              />

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-bold text-gray-700 mb-2">{t('coverage.coverageDurationDays')}</label>
                  <Select
                    value={formData.coverage_duration_type}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, coverage_duration_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="day" dir={dir}>{t('coverage.day')}</SelectItem>
                      <SelectItem value="hour" dir={dir}>{t('coverage.hour')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Input
                  label={t('coverage.coverageDurationValue')}
                  type="number"
                  value={formData.coverage_duration_value.toString()}
                  onChange={(e) => setFormData(prev => ({ ...prev, coverage_duration_value: parseInt(e.target.value) || 0 }))}
                />
              </div>

              <DatePicker
                label={t('coverage.validityDate')}
                placeholder={t('coverage.validityDate')}
                date={formData.valid_to}
                onDateStringChange={(date) => setFormData(prev => ({ ...prev, valid_to: date }))}
              />

              <Input
                label={t('coverage.coverageCapSar')}
                type="number"
                value={formData.coverage_cap.toString()}
                onChange={(e) => setFormData(prev => ({ ...prev, coverage_cap: parseInt(e.target.value) || 0 }))}
              />
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <Button
                variant="secondary"
                onClick={() => setShowAddModal(false)}
                disabled={isSaving}
              >
                {t('coverage.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleSaveCoverage}
                loading={isSaving}
                disabled={isSaving}
              >
                {t('coverage.saveCoverage')}
              </Button>
            </div>
            </div>
      </Modal>
      <Modal isOpen={showEditModal && !!editingCoverage} onClose={() => setShowEditModal(false)} size="lg">
            <div className="p-6">
            <h3 className="text-2xl font-bold text-secondary mb-6">{t('coverage.editCoverageTitle')}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Select
                  value={editFormData.main_category_id === 0 ? '' : editFormData.main_category_id.toString()}
                  onValueChange={(value) => {
                    const id = parseInt(value);
                    setEditFormData(prev => ({ ...prev, main_category_id: id, sub_category_id: 0 }));
                    fetchEditSubCategories(id);
                  }}
                >
                  <SelectTrigger label={t('coverage.mainActivity')}>
                    <SelectValue placeholder={t('coverage.selectCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={category.id.toString()} dir={dir}>
                        {category.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={editFormData.sub_category_id === 0 ? '' : editFormData.sub_category_id.toString()}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, sub_category_id: parseInt(value) }))}
                  disabled={editFormData.main_category_id === 0 || isLoadingEditSubCategories || editSubCategories.length === 0}
                >
                  <SelectTrigger label={t('coverage.subCategory')}>
                    <SelectValue placeholder={t('coverage.selectCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    {editSubCategories.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id.toString()} dir={dir}>
                        {sub.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Textarea
                className="h-[50px]"
                label={t('coverage.coverageDescription')}
                rows={3}
                value={editFormData.coverage_description}
                onChange={(e) => setEditFormData(prev => ({ ...prev, coverage_description: e.target.value }))}
              />
              <Textarea
                className="h-[50px]"
                label={t('coverage.coverageExclusions')}
                rows={2}
                value={editFormData.coverage_exclusions}
                onChange={(e) => setEditFormData(prev => ({ ...prev, coverage_exclusions: e.target.value }))}
              />
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[13px] font-bold text-gray-700 mb-2">{t('coverage.coverageDurationDays')}</label>
                  <Select
                    value={editFormData.coverage_duration_type}
                    onValueChange={(value) => setEditFormData(prev => ({ ...prev, coverage_duration_type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="day" dir={dir}>{t('coverage.day')}</SelectItem>
                      <SelectItem value="hour" dir={dir}>{t('coverage.hour')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Input
                  label={t('coverage.coverageDurationValue')}
                  type="number"
                  value={editFormData.coverage_duration_value.toString()}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, coverage_duration_value: parseInt(e.target.value) || 0 }))}
                />
              </div>
              <DatePicker
                label={t('coverage.validityDate')}
                placeholder={t('coverage.validityDate')}
                date={editFormData.valid_to}
                onDateStringChange={(date) => setEditFormData(prev => ({ ...prev, valid_to: date }))}
              />
              <Input
                label={t('coverage.coverageCapSar')}
                type="number"
                value={editFormData.coverage_cap.toString()}
                onChange={(e) => setEditFormData(prev => ({ ...prev, coverage_cap: parseInt(e.target.value) || 0 }))}
              />
            </div>
            <div className="flex gap-3 justify-end mt-6">
              <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={isEditing}>
                {t('coverage.cancel')}
              </Button>
              <Button variant="primary" onClick={handleEditCoverage} loading={isEditing} disabled={isEditing}>
                {t('coverage.saveEdits')}
              </Button>
            </div>
            </div>
      </Modal>
      <Modal isOpen={showDeleteConfirm && !!deletingCoverage} onClose={() => { setShowDeleteConfirm(false); setDeletingCoverage(null); }} size="sm">
          <div className="p-8 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-delete-bin-line text-2xl text-red-600 flex items-center justify-center"></i>
            </div>
            <h3 className="text-lg font-bold text-secondary mb-2">{t('coverage.deleteConfirmTitle')}</h3>
            <p className="text-[13px] text-gray-600 mb-6">{t('coverage.deleteConfirmMessage')}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="secondary" onClick={() => { setShowDeleteConfirm(false); setDeletingCoverage(null); }} disabled={isDeleting}>
                {t('coverage.cancel')}
              </Button>
              <Button variant="danger" onClick={handleDeleteCoverage} loading={isDeleting} disabled={isDeleting}>
                {t('coverage.confirmDelete')}
              </Button>
            </div>
          </div>
      </Modal>
      <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)} size="sm">
          <div className="px-12 py-10 text-center">
            <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
              <i className="ri-check-line text-2xl text-white flex items-center justify-center"></i>
            </div>
            <img src="/images/logo.png" alt="OFF ROADS" className="h-16 mx-auto mb-6" />
            <h3 className="text-xl font-bold text-secondary">{t('coverage.addSuccessTitle')}</h3>
          </div>
      </Modal>
    </div>
  );
}
