'use client';

import { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { Calendar as CalendarIcon } from 'lucide-react';
import { DateRange } from 'react-day-picker';
import toast from 'react-hot-toast';
import { useLocale } from '@/app/contexts/LocaleContext';
import Button from '@/app/components/Button';
import { Textarea, Calendar, Popover, PopoverContent, PopoverTrigger } from '@/app/components/ui';
import Modal from '@/app/components/Modal';
import { api } from '@/lib/api-client';

interface NetAmountResponse {
  key?: string;
  success?: boolean;
  msg?: string;
  data?:
    | number
    | string
    | {
        net_amount?: number | string;
        netAmount?: number | string;
        amount?: number | string;
        total?: number | string;
      };
}

interface SettlementRequestResponse {
  key?: string;
  success?: boolean;
  msg?: string;
}

interface SettlementListItemStatus {
  slug?: string;
  text?: string;
}

interface SettlementListItemDurationRange {
  from_date?: string;
  to_date?: string;
}

interface SettlementListItem {
  id: number;
  order_num?: string;
  total?: string;
  net_total?: string;
  status?: SettlementListItemStatus;
  duration_dates_range?: SettlementListItemDurationRange;
  admin_notes?: string | null;
  reviewed_at?: string | null;
  created_at?: string | null;
}

interface SettlementsListResponse {
  key?: string;
  msg?: string;
  data?: {
    settlements?: SettlementListItem[];
  };
}

export default function SettlementRequests() {
  const { t } = useLocale();
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [providerNotes, setProviderNotes] = useState('');
  const [netAmount, setNetAmount] = useState<string | null>(null);
  const [isCalculating, setIsCalculating] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [amountError, setAmountError] = useState<string | null>(null);
  const [settlements, setSettlements] = useState<SettlementListItem[]>([]);
  const [isSettlementsLoading, setIsSettlementsLoading] = useState(true);
  
  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.settlement')}`;
  }, [t]);

  const closeNewRequestModal = () => {
    setShowNewRequestModal(false);
    setDateRange(undefined);
    setStartDate('');
    setEndDate('');
    setProviderNotes('');
    setNetAmount(null);
    setAmountError(null);
    setIsCalculating(false);
    setIsSubmitting(false);
  };

  const resolveNetAmount = (data: NetAmountResponse['data']) => {
    if (typeof data === 'number' || typeof data === 'string') return String(data);
    if (!data || typeof data !== 'object') return null;

    const value = data.net_amount ?? data.netAmount ?? data.amount ?? data.total;
    if (value === undefined || value === null) return null;
    return String(value);
  };

  const formatAmount = (value: string | null) => {
    if (!value) return '-';
    const parsed = Number(value);
    if (!Number.isFinite(parsed)) return value;
    return parsed.toLocaleString();
  };

  useEffect(() => {
    let cancelled = false;

    if (!showNewRequestModal || !startDate || !endDate) {
      setNetAmount(null);
      setAmountError(null);
      setIsCalculating(false);
      return;
    }

    const fetchNetAmount = async () => {
      setIsCalculating(true);
      setAmountError(null);
      try {
        const res = await api.get<NetAmountResponse>('provider/settlements/due-orders/net-amount', {
          query: {
            start_date: startDate,
            end_date: endDate,
          },
        });

        if (cancelled) return;

        const value = resolveNetAmount(res.data);
        if (!value) {
          setNetAmount(null);
          setAmountError(t('settlement.autoCalculatedUnavailable'));
          return;
        }

        setNetAmount(value);
      } catch {
        if (!cancelled) {
          setNetAmount(null);
          setAmountError(t('settlement.autoCalculatedFailed'));
        }
      } finally {
        if (!cancelled) {
          setIsCalculating(false);
        }
      }
    };

    fetchNetAmount();

    return () => {
      cancelled = true;
    };
  }, [showNewRequestModal, startDate, endDate, t]);

  useEffect(() => {
    setStartDate(dateRange?.from ? format(dateRange.from, 'yyyy-MM-dd') : '');
    setEndDate(dateRange?.to ? format(dateRange.to, 'yyyy-MM-dd') : '');
  }, [dateRange]);

  const handleSubmitRequest = async () => {
    if (!startDate || !endDate) {
      toast.error(t('settlement.datesRequired'));
      return;
    }

    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append('from_date', startDate);
      formData.append('to_date', endDate);
      formData.append('provider_notes', providerNotes);

      const res = await api.post<SettlementRequestResponse>('provider/settlements/request', formData);
      const isSuccess = res.key === 'success' || res.success === true;

      if (isSuccess) {
        toast.success(res.msg || t('settlement.submitSuccess'));
        fetchSettlements();
        closeNewRequestModal();
        return;
      }

      toast.error(res.msg || t('settlement.submitError'));
    } catch {
      toast.error(t('settlement.submitError'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const fetchSettlements = async () => {
    setIsSettlementsLoading(true);
    try {
      const res = await api.get<SettlementsListResponse>('provider/settlements');
      if (res.key === 'success') {
        setSettlements(res.data?.settlements ?? []);
      } else {
        setSettlements([]);
      }
    } catch {
      setSettlements([]);
    } finally {
      setIsSettlementsLoading(false);
    }
  };

  useEffect(() => {
    fetchSettlements();
  }, []);

  const formatDateRange = (range?: SettlementListItemDurationRange) => {
    const from = range?.from_date;
    const to = range?.to_date;

    if (from && to) return `${from} - ${to}`;
    return from || to || '-';
  };

  const renderStatus = (status?: SettlementListItemStatus) => {
    const statusSlug = (status?.slug || '').toLowerCase();
    const statusText =
      status?.text ||
      (statusSlug.includes('pending')
        ? t('settlement.pending')
        : statusSlug.includes('reject')
          ? t('settlement.rejected')
          : t('settlement.completed'));

    if (statusSlug.includes('completed') || statusSlug.includes('approved')) {
      return (
        <span className="inline-flex items-center gap-1 text-sm text-gray-700">
          <i className="ri-checkbox-circle-fill text-green-500"></i>
          <span>{statusText}</span>
        </span>
      );
    }

    if (statusSlug.includes('pending')) {
      return (
        <span className="inline-flex items-center gap-1 text-sm text-gray-700">
          <i className="ri-time-line text-amber-600"></i>
          <span>{statusText}</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 text-sm text-gray-700">
        <i className="ri-close-circle-fill text-red-500"></i>
        <span>{statusText}</span>
      </span>
    );
  };

  return (
    <div className="p-8">
      <div className="mb-6 relative flex items-center justify-between">
        <div className="text-center flex flex-col items-start">
          <h1 className="text-2xl font-bold text-secondary mb-2">{t('settlement.pageTitle')}</h1>
          <p className="text-gray-600">{t('settlement.pageSubtitle')}</p>
        </div>

        <div className="mt-6">
          <Button
            variant="primary"
            onClick={() => setShowNewRequestModal(true)}
            className="rounded-xl px-8 py-3"
          >
            {t('settlement.newSettlementButton')}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px]">
            <thead className="bg-secondary text-white">
              <tr>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.requestNumber')}</th>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.financialPeriod')}</th>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.amount')}</th>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.status')}</th>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.requestDate')}</th>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.actualSettlementDate')}</th>
                <th className="text-center py-4 px-4 text-[13px] font-bold">{t('settlement.managementNotes')}</th>
              </tr>
            </thead>
            <tbody>
              {isSettlementsLoading ? (
                <tr>
                  <td colSpan={7} className="py-6 px-4 text-center text-gray-500 text-[13px]">
                    {t('common.loading')}
                  </td>
                </tr>
              ) : settlements.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 px-4 text-center text-gray-500 text-[13px]">-</td>
                </tr>
              ) : (
                settlements.map((settlement) => (
                  <tr
                    key={settlement.id}
                    className="border-b border-gray-100 hover:bg-gray-50"
                  >
                    <td className="py-4 px-4 text-[13px] text-center text-gray-700 font-medium">{settlement.order_num || settlement.id}</td>
                    <td className="py-4 px-4 text-[13px] text-center text-gray-600">{formatDateRange(settlement.duration_dates_range)}</td>
                    <td className="py-4 px-4 text-[13px] text-center text-gray-600">{formatAmount(settlement.net_total ?? settlement.total ?? null)} {t('settlement.sar')}</td>
                    <td className="py-4 px-4 text-center">
                      {renderStatus(settlement.status)}
                    </td>
                    <td className="py-4 px-4 text-[13px] text-center text-gray-600">{settlement.created_at || '-'}</td>
                    <td className="py-4 px-4 text-[13px] text-center text-gray-600">{settlement.reviewed_at || settlement.created_at}</td>
                    <td className="py-4 px-4 text-[13px] text-center text-gray-600">{settlement.admin_notes || '-'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal isOpen={showNewRequestModal} onClose={closeNewRequestModal} size="lg">
          <div className="p-6">
            <h3 className="text-lg font-bold text-secondary mb-6">{t('settlement.settlementFormTitle')}</h3>
            <div className="space-y-4">
              <div className="w-full">
                <label className="block text-[13px] font-bold text-gray-700 mb-2">{t('settlement.dateRangeLabel')}</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      type="button"
                      className="w-full flex items-center justify-between px-4 py-2 border border-gray-300 rounded-lg bg-white text-[13px] transition-colors outline-none hover:border-gray-400 focus:ring-2 focus:ring-primary focus:border-transparent"
                    >
                      <span className={!dateRange?.from ? 'text-gray-400' : 'text-gray-800'}>
                        {dateRange?.from
                          ? `${format(dateRange.from, 'PPP')}${dateRange?.to ? ` - ${format(dateRange.to, 'PPP')}` : ''}`
                          : t('settlement.dateRangePlaceholder')}
                      </span>
                      <CalendarIcon className="h-4 w-4 text-gray-400 shrink-0" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                      mode="range"
                      selected={dateRange}
                      onSelect={setDateRange}
                      initialFocus
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div>
                <label className="block text-[13px] font-bold text-gray-700 mb-2">{t('settlement.autoCalculatedAmount')}</label>
                <div className="bg-gray-100 px-4 py-3 rounded-lg">
                  <p className="text-xl font-bold text-secondary">
                    {isCalculating ? t('common.loading') : `${formatAmount(netAmount)} ${t('settlement.sar')}`}
                  </p>
                  <p className="text-[13px] text-gray-600 mt-1">{amountError || t('settlement.autoCalculatedNote')}</p>
                </div>
              </div>

              <Textarea
                className='text-[13px]'
                label={t('settlement.notes')}
                rows={4}
                placeholder={t('settlement.notesPlaceholder')}
                value={providerNotes}
                onChange={(e) => setProviderNotes(e.target.value)}
              />
            </div>

            <div className="flex gap-3 justify-end mt-6">
              <Button
                variant="secondary"
                onClick={closeNewRequestModal}
              >
                {t('settlement.cancel')}
              </Button>
              <Button
                variant="primary"
                onClick={handleSubmitRequest}
                disabled={isSubmitting}
              >
                {isSubmitting ? t('common.loading') : t('settlement.submitRequest')}
              </Button>
            </div>
          </div>
      </Modal>
    </div>
  );
}
