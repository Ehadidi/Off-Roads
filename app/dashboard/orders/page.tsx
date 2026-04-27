'use client';

import { useState, useEffect, useCallback } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import Button from '@/app/components/Button';
import Loader from '@/app/components/Loader';
import { api } from '@/lib/api-client';
import Modal from '@/app/components/Modal';
import { Textarea } from '@/app/components/ui';
import toast from 'react-hot-toast';

type ApiStatus = 'new' | 'approved' | 'rejected';
type FilterStatus = 'all' | ApiStatus;

interface ApiStatusObject {
  value: ApiStatus;
  label: string;
}

type OrderStatus = ApiStatus | ApiStatusObject;

interface ContactInfo {
  id: number;
  name: string;
  full_phone: string;
  image: string | null;
}

interface AdImage {
  id: number;
  image: string;
}

interface ListingAdvertisement {
  id: number;
  title: string;
  price: number;
  images: AdImage[];
  is_favorited: boolean;
}

interface DetailAdvertisement {
  id: number;
  title: string;
  price: number;
  images: AdImage[];
  rating: number | null;
  is_favorited: boolean;
}

interface Category {
  id: number;
  name: string;
  parent_id: number | null;
}

interface LocationInfo {
  lat: number;
  lng: number;
  map_desc: string | null;
}

interface InsuranceOrderListItem {
  id: number;
  provider: ContactInfo | null;
  advertiser: ContactInfo | null;
  advertisement: ListingAdvertisement | null;
  category?: Category | null;
  main_category?: Category | null;
  subcategory: Category | null;
  location?: LocationInfo | null;
  status: OrderStatus;
}

interface InsuranceOrderDetail {
  id: number;
  provider: ContactInfo | null;
  advertiser: ContactInfo | null;
  advertisement: DetailAdvertisement | null;
  main_category: Category | null;
  subcategory: Category | null;
  location?: LocationInfo | null;
  status: OrderStatus;
  reviewed_at: string | null;
  reviewed_by: unknown | null;
  attachments: unknown[] | null;
  coverage_items: unknown[] | null;
  pricing_snapshot: unknown | null;
}

interface Pagination {
  total_items: number;
  count_items: number;
  per_page: number;
  total_pages: number;
  current_page: number;
  next_page_url: string;
  perv_page_url: string;
}

interface ListApiResponse {
  key: string;
  msg: string;
  data: {
    insurance_orders: InsuranceOrderListItem[];
    pagination: Pagination;
  };
}

interface DetailApiResponse {
  key: string;
  msg: string;
  data: InsuranceOrderDetail;
}

interface ActionApiResponse {
  key: string;
  msg: string;
}

const STATUS_MAP: Record<ApiStatus, string> = {
  new: 'new',
  approved: 'accepted',
  rejected: 'rejected',
};

const STATUS_STYLES: Record<ApiStatus, string> = {
  new: 'bg-yellow-100 text-yellow-700',
  approved: 'bg-green-100 text-green-700',
  rejected: 'bg-red-100 text-red-700',
};

const getStatusValue = (status: OrderStatus): ApiStatus => {
  if (typeof status === 'string') {
    return status;
  }

  return status?.value ?? 'new';
};

const PER_PAGE = 15;

export default function InsuranceOrders() {
  const { t } = useLocale();
  const [selectedStatus, setSelectedStatus] = useState<FilterStatus>('all');
  const [orderDetail, setOrderDetail] = useState<InsuranceOrderDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [orders, setOrders] = useState<InsuranceOrderListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [rejectionReason, setRejectionReason] = useState('');
  const [rejectionReasonError, setRejectionReasonError] = useState<string | null>(null);

  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.orders')}`;
  }, [t]);

  const fetchOrders = useCallback(async (status: FilterStatus) => {
    setLoading(true);
    setError(null);
    try {
      const query: Record<string, string | number> = { per_page: PER_PAGE };
      if (status !== 'all') query.status = status;
      const res = await api.get<ListApiResponse>('provider/insurance-orders', { query });
      setOrders(res.data?.insurance_orders ?? []);
    } catch {
      setError(t('errors.fetchFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchOrders(selectedStatus);
  }, [selectedStatus, fetchOrders]);

  const handleStatusChange = (status: FilterStatus) => {
    setSelectedStatus(status);
    setOrderDetail(null);
  };

  const fetchOrderDetail = async (orderId: number) => {
    setDetailLoading(true);
    setOrderDetail(null);
    try {
      const res = await api.get<DetailApiResponse>(`provider/insurance-orders/${orderId}`);
      setOrderDetail(res.data ?? null);
    } catch {
      setOrderDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    setOrderDetail(null);
    setShowRejectModal(false);
    setRejectionReason('');
    setRejectionReasonError(null);
  };

  const closeRejectModal = () => {
    if (actionLoading) return;
    setShowRejectModal(false);
    setRejectionReason('');
    setRejectionReasonError(null);
  };

  const openRejectModal = () => {
    setRejectionReason('');
    setRejectionReasonError(null);
    setShowRejectModal(true);
  };

  const handleAccept = async (orderId: number) => {
    setActionLoading(true);
    try {
      const res = await api.post<ActionApiResponse>(`provider/insurance-orders/${orderId}/approve`);

      if (res.key === 'success') {
        toast.success(res.msg || t('orders.acceptSuccess'));
        closeModal();
        fetchOrders(selectedStatus);
      } else {
        toast.error(res.msg || t('errors.fetchFailed'));
      }
    } catch (err: any) {
      const errMsg =
        err?.data?.msg ||
        err?.message ||
        t('errors.fetchFailed');
      toast.error(errMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const handleReject = async (orderId: number) => {
    const trimmedReason = rejectionReason.trim();
    if (!trimmedReason) {
      setRejectionReasonError(t('orders.rejectionReasonRequired'));
      return;
    }

    setActionLoading(true);
    setRejectionReasonError(null);
    try {
      const res = await api.post<ActionApiResponse>(`provider/insurance-orders/${orderId}/reject`, {
        rejection_reason: trimmedReason,
      });

      if (res.key === 'success') {
        toast.success(res.msg || t('orders.rejectSuccess'));
        closeRejectModal();
        closeModal();
        fetchOrders(selectedStatus);
      } else {
        toast.error(res.msg || t('errors.fetchFailed'));
      }
    } catch (err: any) {
      const errMsg =
        err?.data?.msg ||
        err?.message ||
        t('errors.fetchFailed');
      toast.error(errMsg);
    } finally {
      setActionLoading(false);
    }
  };

  const filterButtons: { status: FilterStatus; label: string }[] = [
    { status: 'all', label: t('orders.all') },
    { status: 'new', label: t('orders.new') },
    { status: 'approved', label: t('orders.accepted') },
    { status: 'rejected', label: t('orders.rejected') },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary mb-2">{t('orders.pageTitle')}</h1>
        <p className="text-gray-600">{t('orders.pageSubtitle')}</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex items-center gap-3">
          <label className="text-sm font-bold text-secondary">{t('orders.filterByStatus')}</label>
          <div className="flex gap-2">
            {filterButtons.map(({ status, label }) => (
              <button
                key={status}
                onClick={() => handleStatusChange(status)}
                className={`px-4 py-2 rounded-lg text-sm whitespace-nowrap cursor-pointer transition-all ${selectedStatus === status ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        {loading ? (
          <div className="py-16">
            <Loader size="md" />
          </div>
        ) : error ? (
          <div className="py-16 text-center text-red-500 text-sm">{error}</div>
        ) : orders.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">{t('orders.noOrders')}</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary text-white">
                <tr>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.orderNumber')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.advertiserName')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.activityType')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.subCategory')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.location')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.status')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('orders.actions')}</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  (() => {
                    const orderStatus = getStatusValue(order.status);
                    return (
                      <tr key={order.id} className="border-b border-gray-100 hover:bg-gray-50 cursor-pointer" onClick={() => fetchOrderDetail(order.id)}>
                        <td className="py-4 px-4 text-[13px] text-gray-700 font-medium">#{order.id}</td>
                        <td className="py-4 px-4 text-[13px] text-gray-700">{order.advertiser?.name ?? '-'}</td>
                        <td className="py-4 px-4 text-[13px] text-gray-700">{order.main_category?.name ?? order.category?.name ?? '-'}</td>
                        <td className="py-4 px-4 text-[13px] text-gray-700">{order.subcategory?.name ?? '-'}</td>
                        <td className="py-4 px-4 text-[13px] text-gray-700">{order.location?.map_desc ?? '-'}</td>
                        <td className="py-4 px-4">
                          <span className={`px-3 py-1 rounded-full text-xs whitespace-nowrap ${STATUS_STYLES[orderStatus] ?? 'bg-gray-100 text-gray-700'}`}>
                            {t(`orders.${STATUS_MAP[orderStatus] ?? 'new'}`)}
                          </span>
                        </td>
                        <td className="py-4 px-4">
                          <Button
                            variant="primary"
                            size="sm"
                            onClick={(e) => { e.stopPropagation(); fetchOrderDetail(order.id); }}
                          >
                            {t('orders.viewDetails')}
                          </Button>
                        </td>
                      </tr>
                    );
                  })()
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal isOpen={!!orderDetail || detailLoading} onClose={closeModal} size="lg">
        {detailLoading ? (
          <div className="py-16">
            <Loader size="md" />
          </div>
        ) : orderDetail ? (
          (() => {
            const detailStatus = getStatusValue(orderDetail.status);
            return (
              <div className="p-6">
                <h3 className="text-lg font-bold text-secondary mb-8 text-start">{t('orders.orderDetails')} #{orderDetail.id}</h3>

                <div className="space-y-5 mb-6 text-right">
                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm font-bold text-secondary mb-1">{t('orders.advertiserName')}</p>
                      <p className="text-sm text-gray-600">{orderDetail.advertiser?.name ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-secondary mb-1">{t('orders.activityType')}</p>
                      <p className="text-sm text-gray-600">{orderDetail.main_category?.name ?? '-'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm font-bold text-secondary mb-1">{t('orders.subCategory')}</p>
                      <p className="text-sm text-gray-600">{orderDetail.subcategory?.name ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-secondary mb-1">{t('orders.location')}</p>
                      <p className="text-sm text-gray-600">{orderDetail.location?.map_desc ?? '-'}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div>
                      <p className="text-sm font-bold text-secondary mb-1">{t('orders.description')}</p>
                      <p className="text-sm text-gray-600">{orderDetail.advertisement?.title ?? '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-secondary mb-1">{t('orders.advertiserAttachments')}</p>
                      <p className="text-sm text-gray-600 leading-7">
                        {orderDetail.attachments && Array.isArray(orderDetail.attachments) && orderDetail.attachments.length > 0
                          ? orderDetail.attachments
                            .map((att, i) => (typeof att === 'string' ? att : `${t('orders.advertiserAttachments')} ${i + 1}`))
                            .join(' - ')
                          : '-'}
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-5">
                    <p className="text-sm font-bold text-secondary mb-1">{t('orders.insuranceCoverage')}</p>
                    {orderDetail.coverage_items && Array.isArray(orderDetail.coverage_items) && orderDetail.coverage_items.length > 0 ? (
                      <div className="flex items-center gap-8 flex-wrap">
                        {orderDetail.coverage_items.map((item, i) => (
                          <span key={i} className="text-lg font-bold text-secondary">
                            {String(item)}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-sm text-gray-600 text-start">-</p>
                    )}
                  </div>

                  <div>
                    <p className="text-sm font-bold text-secondary mb-1">{t('orders.specialTerms')}</p>
                    <p className="text-sm text-gray-600 leading-7">-</p>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-secondary mb-1">{t('orders.policyDescription')}</p>
                    <p className="text-sm text-gray-600 leading-7">-</p>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-secondary mb-1">{t('orders.insuranceValue')}</p>
                    <p className="text-sm text-gray-600">
                      {orderDetail.advertisement ? `${orderDetail.advertisement.price} ${t('orders.riyal')}` : '-'}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm font-bold text-secondary mb-1">{t('orders.coverageRate')}</p>
                    <p className="text-sm text-gray-600">{orderDetail.pricing_snapshot !== null ? String(orderDetail.pricing_snapshot) : '-'}</p>
                  </div>
                </div>

                <div className="flex gap-3 justify-end pt-4">
                  <Button
                    variant="secondary"
                    onClick={closeModal}
                    disabled={actionLoading}
                  >
                    {t('orders.close')}
                  </Button>
                  {detailStatus === 'new' && (
                    <>
                      <Button
                        className='bg-red-500 text-white'
                        variant="danger"
                        onClick={openRejectModal}
                        loading={actionLoading}
                      >
                        {t('orders.rejectOrder')}
                      </Button>
                      <Button
                        variant="dark"
                        onClick={() => handleAccept(orderDetail.id)}
                        loading={actionLoading}
                      >
                        {t('orders.acceptOrder')}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            );
          })()
        ) : null}
      </Modal>

      <Modal isOpen={showRejectModal} onClose={closeRejectModal} size="lg">
        <div className="p-6">
          <h3 className="text-lg font-bold text-secondary mb-8 text-right">{t('orders.rejectReasonTitle')}</h3>

          <div className="mb-8">
            <Textarea
            className='text-[13px]'
              label={t('orders.rejectReasonLabel')}
              value={rejectionReason}
              onChange={(e) => {
                setRejectionReason(e.target.value);
                if (rejectionReasonError) setRejectionReasonError(null);
              }}
              placeholder={t('orders.rejectReasonPlaceholder')}
              rows={4}
              error={rejectionReasonError ?? undefined}
              disabled={actionLoading}
            />
          </div>

          <div className="flex justify-between items-center gap-3">
            <Button
              variant="dark"
              onClick={() => orderDetail && handleReject(orderDetail.id)}
              loading={actionLoading}
              disabled={actionLoading || !orderDetail}
            >
              {t('orders.submitRejectReason')}
            </Button>
            <Button
              variant="secondary"
              onClick={closeRejectModal}
              disabled={actionLoading}
            >
              {t('orders.close')}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
