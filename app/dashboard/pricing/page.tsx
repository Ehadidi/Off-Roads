'use client';

import { useState, useEffect } from 'react';
import { useApi } from '@/hooks/useApi';
import toast from 'react-hot-toast';
import { useLocale } from '@/app/contexts/LocaleContext';
import Button from '@/app/components/Button';
import Loader from '@/app/components/Loader';
import Modal from '@/app/components/Modal';
import { Input, Textarea, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui';

interface CategoryPrice {
  id: number;
  main_category: {
    id: number;
    name: string;
    parent_id: number | null;
  };
  sub_category: {
    id: number;
    name: string;
    parent_id: number | null;
  };
  insurance_value_type: string;
  insurance_value: string;
  min_insurance_value: string;
  max_insurance_value: string;
  currency: string;
  additional_fees: string;
  special_offers: string | null;
  special_conditions: string | null;
}

interface ApiResponse {
  key: string;
  msg: string;
  data: {
    category_prices: CategoryPrice[];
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

export default function PricingSetup() {
  const { api } = useApi();
  const { t, dir } = useLocale();
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState('all');
  const [pricingData, setPricingData] = useState<CategoryPrice[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [deletingItem, setDeletingItem] = useState<CategoryPrice | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [editingItem, setEditingItem] = useState<CategoryPrice | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [showEditPriceModal, setShowEditPriceModal] = useState(false);
  const [editFormData, setEditFormData] = useState({
    main_category_id: 0,
    sub_category_id: 0,
    insurance_value_type: 'fixed',
    insurance_value: 0,
    min_insurance_value: 0,
    max_insurance_value: 0,
    currency: 'SAR',
    additional_fees: 0,
    special_offers: '',
    special_conditions: ''
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<Category[]>([]);
  const [isLoadingSubCategories, setIsLoadingSubCategories] = useState(false);
  const [formData, setFormData] = useState({
    main_category_id: 0,
    sub_category_id: 0,
    insurance_value_type: 'fixed',
    insurance_value: 0,
    min_insurance_value: 0,
    max_insurance_value: 0,
    currency: 'SAR',
    additional_fees: 0,
    special_offers: '',
    special_conditions: ''
  });

  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.pricing')}`;
  }, [t]);

  useEffect(() => {
    fetchPricing();
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const res = await api.get<CategoriesApiResponse>('general/categories');
      if (res.key === 'success') setCategories(res.data);
    } catch {
      // silent
    }
  };

  const fetchSubCategories = async (parentId: number) => {
    setIsLoadingSubCategories(true);
    try {
      const res = await api.get<CategoriesApiResponse>(`general/categories/${parentId}`);
      if (res.key === 'success') {
        setSubCategories(res.data);
      }
    } catch {
      // silent
    } finally {
      setIsLoadingSubCategories(false);
    }
  };

  const handleOpenEdit = (item: CategoryPrice) => {
    setEditingItem(item);
    setEditFormData({
      main_category_id: item.main_category.id,
      sub_category_id: item.sub_category.id,
      insurance_value_type: item.insurance_value_type,
      insurance_value: parseFloat(item.insurance_value) || 0,
      min_insurance_value: parseFloat(item.min_insurance_value) || 0,
      max_insurance_value: parseFloat(item.max_insurance_value) || 0,
      currency: item.currency,
      additional_fees: parseFloat(item.additional_fees) || 0,
      special_offers: item.special_offers || '',
      special_conditions: item.special_conditions || ''
    });
    fetchSubCategories(item.main_category.id);
    setShowEditPriceModal(true);
  };

  const handleEditPrice = async () => {
    if (!editingItem) return;
    setIsEditing(true);
    try {
      const res = await api.put<{ key: string; msg: string }>(
        `provider/category-prices/${editingItem.id}`,
        editFormData
      );
      if (res.key === 'success') {
        setShowEditPriceModal(false);
        setShowSuccessModal(true);
        setTimeout(() => setShowSuccessModal(false), 2500);
        fetchPricing();
      } else {
        toast.error(res.msg || t('pricing.saveError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('pricing.saveErrorGeneric'));
    } finally {
      setIsEditing(false);
    }
  };

  const handleDeletePrice = async () => {
    if (!deletingItem) return;
    setIsDeleting(true);
    try {
      const res = await api.delete<{ key: string; msg: string }>(
        `provider/category-prices/${deletingItem.id}`
      );
      if (res.key === 'success') {
        toast.success(res.msg || t('pricing.deleteSuccess'));
        setShowDeleteConfirm(false);
        setDeletingItem(null);
        fetchPricing();
      } else {
        toast.error(res.msg || t('pricing.deleteError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('pricing.deleteErrorGeneric'));
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSavePrice = async () => {
    setIsSaving(true);
    try {
      const res = await api.post<{ key: string; msg: string }>('provider/category-prices', formData);
      if (res.key === 'success') {
        setShowEditModal(false);
        setShowSuccessModal(true);
        setTimeout(() => setShowSuccessModal(false), 2500);
        setFormData({
          main_category_id: 0,
          sub_category_id: 0,
          insurance_value_type: 'fixed',
          insurance_value: 0,
          min_insurance_value: 0,
          max_insurance_value: 0,
          currency: 'SAR',
          additional_fees: 0,
          special_offers: '',
          special_conditions: ''
        });
        fetchPricing();
      } else {
        toast.error(res.msg || t('pricing.saveError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('pricing.saveErrorGeneric'));
    } finally {
      setIsSaving(false);
    }
  };

  const fetchPricing = async () => {
    setIsLoading(true);
    try {
      const res = await api.get<ApiResponse>('provider/category-prices');
      
      if (res.key === 'success') {
        setPricingData(res.data.category_prices);
      } else {
        toast.error(res.msg || t('pricing.loadError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('pricing.loadErrorGeneric'));
    } finally {
      setIsLoading(false);
    }
  };

  const filteredPricing = selectedActivity === 'all' 
    ? pricingData 
    : pricingData.filter(p => p.main_category.name === selectedActivity);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary mb-2">{t('pricing.pageTitle')}</h1>
        <p className="text-gray-600 text-[13px]">{t('pricing.pageSubtitle')}</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <label className="text-[13px] font-bold text-secondary">{t('pricing.filterByActivity')}</label>
            <div className="flex gap-2 flex-wrap">
              <button
                onClick={() => setSelectedActivity('all')}
                className={`px-4 py-2 rounded-lg text-[13px] whitespace-nowrap cursor-pointer transition-all ${
                  selectedActivity === 'all' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {t('pricing.all')}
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
            onClick={() => {
              setFormData({ main_category_id: 0, sub_category_id: 0, insurance_value_type: 'fixed', insurance_value: 0, min_insurance_value: 0, max_insurance_value: 0, currency: 'SAR', additional_fees: 0, special_offers: '', special_conditions: '' });
              setSubCategories([]);
              setShowEditModal(true);
            }}
          >
            {t('pricing.addNewPrice')}
          </Button>
        </div>
      </div>

      {isLoading ? (
        <Loader message={t('pricing.loading')} />
      ) : pricingData.length === 0 ? (
        <div className="bg-white rounded-lg shadow-md p-12 text-center">
          <i className="ri-inbox-line text-6xl text-gray-300 mb-4"></i>
          <p className="text-gray-600">{t('pricing.noPrices')}</p>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
            <thead className="bg-secondary-light">
              <tr>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.mainActivity')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.subCategory')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.insuranceValue')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.value')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.minValue')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.maxValue')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white">{t('pricing.currency')}</th>
                <th className="px-6 py-3 text-center text-[13px] font-bold text-white"></th>
              </tr>
            </thead>
              <tbody className="bg-white">
                {filteredPricing.map((item, index) => (
                  <tr key={item.id} className={`border-b border-gray-100 ${index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}`}>
                    <td className="px-6 py-3 text-center text-[12px]">
                      <div className="flex items-center justify-center gap-2">
                        <i className={`${
                          item.main_category.name.includes('بري') ? 'ri-truck-fill' :
                          item.main_category.name.includes('مائ') ? 'ri-ship-fill' : 'ri-plane-fill'
                        } text-xl text-primary`}></i>
                        <span className="font-bold text-secondary-light">{item.main_category.name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-center text-[12px] text-gray-700">{item.sub_category.name}</td>
                    <td className="px-6 py-3 text-center text-[12px]">
                      <span className={`px-4 py-1.5 rounded-full text-xs font-medium ${
                        item.insurance_value_type === 'percentage' 
                          ? 'bg-blue-50 text-blue-600' 
                          : 'bg-purple-50 text-purple-600'
                      }`}>
                        {item.insurance_value_type === 'percentage' ? t('pricing.percentage') : t('pricing.fixed')}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-center text-[12px] font-bold text-primary">
                      {item.insurance_value_type === 'percentage' ? `${item.insurance_value}%` : `${item.insurance_value} ${t('pricing.sar')}`}
                    </td>
                    <td className="px-6 py-3 text-center text-[12px] text-gray-600">
                      {item.min_insurance_value ? `${item.min_insurance_value} ${t('pricing.sar')}` : '-'}
                    </td>
                    <td className="px-6 py-3 text-center text-[12px] text-gray-600">
                      {item.max_insurance_value ? `${item.max_insurance_value} ${t('pricing.sar')}` : '-'}
                    </td>
                    <td className="px-6 py-3 text-center text-[12px]">
                      <span className="text-[#22c55e] font-medium text-[13px]">
                        {t('pricing.sar')}
                      </span>
                    </td>
                    <td className="px-6 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => handleOpenEdit(item)}
                          className="p-1.5 rounded-md text-secondary hover:bg-gray-100 transition-colors"
                        >
                          <i className="ri-edit-line text-base"></i>
                        </button>
                        <button
                          onClick={() => { setDeletingItem(item); setShowDeleteConfirm(true); }}
                          className="p-1.5 rounded-md text-red-500 hover:bg-red-50 transition-colors"
                        >
                          <i className="ri-delete-bin-line text-base"></i>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal isOpen={showEditPriceModal && !!editingItem} onClose={() => setShowEditPriceModal(false)} size="lg">
          <div className="p-6">
            <h3 className="text-2xl font-bold text-secondary mb-6">{t('pricing.editPriceTitle')}</h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <Select
                  value={editFormData.main_category_id === 0 ? '' : editFormData.main_category_id.toString()}
                  onValueChange={(value) => {
                    const id = parseInt(value);
                    setEditFormData(prev => ({ ...prev, main_category_id: id, sub_category_id: 0 }));
                    fetchSubCategories(id);
                  }}
                >
                  <SelectTrigger label={t('pricing.mainActivity')}>
                    <SelectValue placeholder={t('pricing.mainActivity')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()} dir={dir}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={editFormData.sub_category_id === 0 ? '' : editFormData.sub_category_id.toString()}
                  onValueChange={(value) => setEditFormData(prev => ({ ...prev, sub_category_id: parseInt(value) }))}
                  disabled={editFormData.main_category_id === 0 || isLoadingSubCategories || subCategories.length === 0}
                >
                  <SelectTrigger label={t('pricing.subCategory')}>
                    <SelectValue placeholder={t('pricing.subCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    {subCategories.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id.toString()} dir={dir}>{sub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <Select
                value={editFormData.insurance_value_type}
                onValueChange={(value) => setEditFormData(prev => ({ ...prev, insurance_value_type: value }))}
              >
                <SelectTrigger label={t('pricing.insuranceValueType')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed" dir={dir}>{t('pricing.fixed')}</SelectItem>
                  <SelectItem value="percentage" dir={dir}>{t('pricing.percentage')}</SelectItem>
                </SelectContent>
              </Select>
              <div className="grid grid-cols-2 gap-4">
                <Input
                  label={t('pricing.insuranceValue')}
                  type="number"
                  value={editFormData.insurance_value.toString()}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, insurance_value: parseFloat(e.target.value) || 0 }))}
                />
                <div>
                  <label className="block text-[13px] font-bold text-gray-700 mb-2">{t('pricing.minMaxValue')}</label>
                  <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent">
                    <input type="number" value={editFormData.min_insurance_value || ''} onChange={(e) => setEditFormData(prev => ({ ...prev, min_insurance_value: parseFloat(e.target.value) || 0 }))} placeholder={t('pricing.minValueSar')} className="w-full px-4 py-2 outline-none text-[13px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                    <span className="px-2 text-gray-400 text-[13px] shrink-0 select-none">—</span>
                    <input type="number" value={editFormData.max_insurance_value || ''} onChange={(e) => setEditFormData(prev => ({ ...prev, max_insurance_value: parseFloat(e.target.value) || 0 }))} placeholder={t('pricing.maxValueSar')} className="w-full px-4 py-2 outline-none text-[13px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none" />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <Input label={t('pricing.currency')} type="text" value={editFormData.currency} onChange={(e) => setEditFormData(prev => ({ ...prev, currency: e.target.value }))} />
                <Input label={t('pricing.additionalFees')} type="number" value={editFormData.additional_fees.toString()} onChange={(e) => setEditFormData(prev => ({ ...prev, additional_fees: parseFloat(e.target.value) || 0 }))} />
              </div>
              <Textarea label={t('pricing.specialOffers')} rows={2} value={editFormData.special_offers} onChange={(e) => setEditFormData(prev => ({ ...prev, special_offers: e.target.value }))} />
              <Textarea label={t('pricing.specialConditions')} rows={2} value={editFormData.special_conditions} onChange={(e) => setEditFormData(prev => ({ ...prev, special_conditions: e.target.value }))} />
            </div>
            <div className="flex gap-3 justify-end mt-6">
              <Button variant="secondary" onClick={() => setShowEditPriceModal(false)} disabled={isEditing}>{t('pricing.cancel')}</Button>
              <Button variant="primary" onClick={handleEditPrice} loading={isEditing} disabled={isEditing}>{t('pricing.saveChanges')}</Button>
            </div>
          </div>
      </Modal>

      <Modal isOpen={showDeleteConfirm && !!deletingItem} onClose={() => { setShowDeleteConfirm(false); setDeletingItem(null); }} size="sm">
          <div className="p-8 text-center">
            <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-delete-bin-line text-2xl text-red-600"></i>
            </div>
            <h3 className="text-lg font-bold text-secondary mb-2">{t('pricing.deleteConfirmTitle')}</h3>
            <p className="text-[13px] text-gray-600 mb-6">{t('pricing.deleteConfirmMessage')}</p>
            <div className="flex gap-3 justify-center">
              <Button variant="secondary" onClick={() => { setShowDeleteConfirm(false); setDeletingItem(null); }} disabled={isDeleting}>{t('pricing.cancel')}</Button>
              <Button variant="danger" onClick={handleDeletePrice} loading={isDeleting} disabled={isDeleting}>{t('pricing.confirmDelete')}</Button>
            </div>
          </div>
      </Modal>

      <Modal isOpen={showEditModal} onClose={() => setShowEditModal(false)} size="lg">
          <div className="p-6">
            <h3 className="text-2xl font-bold text-secondary mb-6">{t('pricing.addPriceTitle')}</h3>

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
                  <SelectTrigger label={t('pricing.mainActivity')}>
                    <SelectValue placeholder={t('pricing.mainActivity')} />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((cat) => (
                      <SelectItem key={cat.id} value={cat.id.toString()} dir={dir}>{cat.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select
                  value={formData.sub_category_id === 0 ? '' : formData.sub_category_id.toString()}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, sub_category_id: parseInt(value) }))}
                  disabled={formData.main_category_id === 0 || isLoadingSubCategories || subCategories.length === 0}
                >
                  <SelectTrigger label={t('pricing.subCategory')}>
                    <SelectValue placeholder={t('pricing.subCategory')} />
                  </SelectTrigger>
                  <SelectContent>
                    {subCategories.map((sub) => (
                      <SelectItem key={sub.id} value={sub.id.toString()} dir={dir}>{sub.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Select
                value={formData.insurance_value_type}
                onValueChange={(value) => setFormData(prev => ({ ...prev, insurance_value_type: value }))}
              >
                <SelectTrigger label={t('pricing.insuranceValueType')}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="fixed" dir={dir}>{t('pricing.fixed')}</SelectItem>
                  <SelectItem value="percentage" dir={dir}>{t('pricing.percentage')}</SelectItem>
                </SelectContent>
              </Select>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label={t('pricing.insuranceValue')}
                  type="number"
                  value={formData.insurance_value.toString()}
                  onChange={(e) => setFormData(prev => ({ ...prev, insurance_value: parseFloat(e.target.value) || 0 }))}
                />

                <div>
                <label className="block text-[13px] font-bold text-gray-700 mb-2">{t('pricing.minMaxValue')}</label>
                <div className="flex items-center border border-gray-300 rounded-lg overflow-hidden focus-within:ring-2 focus-within:ring-primary focus-within:border-transparent">
                  <input
                    type="number"
                    value={formData.min_insurance_value || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, min_insurance_value: parseFloat(e.target.value) || 0 }))}
                    placeholder={t('pricing.minValueSar')}
                    className="w-full px-4 py-2 outline-none text-[13px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <span className="px-2 text-gray-400 text-[13px] shrink-0 select-none">—</span>
                  <input
                    type="number"
                    value={formData.max_insurance_value || ''}
                    onChange={(e) => setFormData(prev => ({ ...prev, max_insurance_value: parseFloat(e.target.value) || 0 }))}
                    placeholder={t('pricing.maxValueSar')}
                    className="w-full px-4 py-2 outline-none text-[13px] [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input
                  label={t('pricing.currency')}
                  type="text"
                  value={formData.currency}
                  onChange={(e) => setFormData(prev => ({ ...prev, currency: e.target.value }))}
                />
                <Input
                  label={t('pricing.additionalFees')}
                  type="number"
                  value={formData.additional_fees.toString()}
                  onChange={(e) => setFormData(prev => ({ ...prev, additional_fees: parseFloat(e.target.value) || 0 }))}
                />
              </div>

              <Textarea
                label={t('pricing.specialOffers')}
                rows={2}
                value={formData.special_offers}
                onChange={(e) => setFormData(prev => ({ ...prev, special_offers: e.target.value }))}
              />

              <Textarea
                label={t('pricing.specialConditions')}
                rows={2}
                value={formData.special_conditions}
                onChange={(e) => setFormData(prev => ({ ...prev, special_conditions: e.target.value }))}
              />
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <Button variant="secondary" onClick={() => setShowEditModal(false)} disabled={isSaving}>
                {t('pricing.cancel')}
              </Button>
              <Button variant="primary" onClick={handleSavePrice} loading={isSaving} disabled={isSaving}>
                {t('pricing.savePriceBtn')}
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
            <h3 className="text-xl font-bold text-secondary">{t('pricing.saveSuccess')}</h3>
          </div>
      </Modal>
    </div>
  );
}
