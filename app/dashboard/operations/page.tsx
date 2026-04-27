'use client';

import { useState, useEffect } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import { Input, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/app/components/ui';
import { api } from '@/lib/api-client';
import Loader from '@/app/components/Loader';

type ApiStatus = 'new' | 'approved' | 'rejected';

interface ApiStatusObject {
  value: ApiStatus;
  label: string;
}

interface Category {
  id: number;
  name: string;
  parent_id: number | null;
}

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

interface Advertisement {
  id: number;
  title: string;
  price: number;
  images: AdImage[];
  rating: number | null;
  is_favorited: boolean;
}

interface InsuredOperation {
  id: number;
  provider: ContactInfo | null;
  advertiser: ContactInfo | null;
  advertisement: Advertisement | null;
  main_category: Category | null;
  subcategory: Category | null;
  status: ApiStatus | ApiStatusObject;
  reviewed_at: string | null;
  coverage_items: unknown[] | null;
}

interface InsuredOperationsApiResponse {
  key: string;
  msg: string;
  data: {
    insured_operations: InsuredOperation[];
  };
}

interface OperationRow {
  id: string;
  clientName: string;
  advertiserName: string;
  productType: string;
  insuranceValue: string;
  totalValue: string;
  amountValue: number;
  operationDate: string;
  operationDateTs: number;
  status: ApiStatus;
  statusLabel: string;
}

const getStatusValue = (status: ApiStatus | ApiStatusObject): ApiStatus => {
  if (typeof status === 'string') {
    return status;
  }

  return status?.value ?? 'new';
};

const formatDate = (value: string | null) => {
  if (!value) return '-';
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return '-';

  return parsed.toLocaleDateString('en-CA');
};

export default function InsuredOperations() {
  const { t } = useLocale();
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('date');
  const [operations, setOperations] = useState<OperationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.operations')}`;
  }, [t]);

  useEffect(() => {
    const fetchInsuredOperations = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<InsuredOperationsApiResponse>('provider/insured-operations');
        const mappedRows: OperationRow[] = (res.data?.insured_operations ?? []).map((op) => {
          const statusValue = getStatusValue(op.status);
          const statusLabel = typeof op.status === 'string' ? op.status : op.status?.label || '-';
          const amountValue = op.advertisement?.price ?? 0;
          const amountText = op.advertisement ? `${amountValue.toLocaleString()} ${t('dashboard.sar')}` : '-';
          const operationDateTs = op.reviewed_at ? new Date(op.reviewed_at).getTime() : 0;

          return {
            id: `#${op.id}`,
            clientName: op.advertiser?.name ?? '-',
            advertiserName: op.provider?.name ?? '-',
            productType: op.subcategory?.name ?? op.main_category?.name ?? '-',
            insuranceValue: amountText,
            totalValue: amountText,
            amountValue,
            operationDate: formatDate(op.reviewed_at),
            operationDateTs,
            status: statusValue,
            statusLabel,
          };
        });

        setOperations(mappedRows);
      } catch {
        setError(t('errors.fetchFailed'));
        setOperations([]);
      } finally {
        setLoading(false);
      }
    };

    fetchInsuredOperations();
  }, [t]);

  const filteredOperations = operations.filter(op =>
    op.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    op.clientName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    op.advertiserName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    op.productType.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const sortedOperations = [...filteredOperations].sort((a, b) => {
    if (sortBy === 'amount') {
      return b.amountValue - a.amountValue;
    }
    if (sortBy === 'activity') {
      return a.productType.localeCompare(b.productType, 'ar');
    }
    if (sortBy === 'status') {
      const statusOrder: Record<ApiStatus, number> = {
        approved: 1,
        new: 2,
        rejected: 3,
      };
      return statusOrder[a.status] - statusOrder[b.status];
    }
    return b.operationDateTs - a.operationDateTs;
  });

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary mb-2">{t('operations.pageTitle')}</h1>
        <p className="text-gray-600">{t('operations.pageSubtitle')}</p>
      </div>

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex-1 min-w-[300px]">
            <div className="relative">
              <i className="ri-search-line absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 text-lg w-5 h-5 flex items-center justify-center z-10"></i>
              <Input
                type="text"
                placeholder={t('operations.searchPlaceholder')}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pr-10 text-sm"
              />
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="text-[12px] block whitespace-nowrap font-bold text-secondary">{t('operations.sortBy')}</label>
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">{t('operations.sortDate')}</SelectItem>
                <SelectItem value="amount">{t('operations.sortAmount')}</SelectItem>
                <SelectItem value="activity">{t('operations.sortActivity')}</SelectItem>
                <SelectItem value="status">{t('operations.sortStatus')}</SelectItem>
              </SelectContent>
            </Select>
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
        ) : sortedOperations.length === 0 ? (
          <div className="py-16 text-center text-gray-400 text-sm">-</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-secondary text-white">
                <tr>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.operationNumber')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.clientName')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.advertiserName')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.productType')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.insuranceValue')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.totalValue')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.operationDate')}</th>
                  <th className="text-right py-4 px-4 text-[13px] font-bold">{t('operations.status')}</th>
                </tr>
              </thead>
              <tbody>
                {sortedOperations.map((operation) => (
                  <tr key={operation.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-4 px-4 text-[13px] text-gray-700 font-medium">{operation.id}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700">{operation.clientName}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700">{operation.advertiserName}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700">{operation.productType}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700">{operation.insuranceValue}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700">{operation.totalValue}</td>
                    <td className="py-4 px-4 text-[13px] text-gray-700">{operation.operationDate}</td>
                    <td className="py-4 px-4">
                      <span className={`px-3 py-1 rounded-full text-xs whitespace-nowrap ${
                        operation.status === 'approved'
                          ? 'bg-green-100 text-green-700'
                          : operation.status === 'rejected'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-gray-100 text-gray-700'
                      }`}>
                        {operation.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
