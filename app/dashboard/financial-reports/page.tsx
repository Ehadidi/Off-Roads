'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import { api } from '@/lib/api-client';

interface ReportsData {
  converted_amounts_count: string;
  operations_count: string;
  pending_amounts_count: string;
  total_collected_insurance_amount: string;
  net_amount: string;
}

interface ReportsResponse {
  success: boolean;
  data: ReportsData;
}

export default function FinancialReports() {
  const { t } = useLocale();
  const [data, setData] = useState<ReportsData | null>(null);

  useEffect(() => {
    document.title = `OFF ROADS | ${t('reports.pageTitle')}`;
  }, [t]);

  useEffect(() => {
    api.get<ReportsResponse>('provider/financial-reports/summary').then((res) => {
      setData(res.data);
    }).catch(() => {});
  }, []);

  const fmt = (val?: string) => val ? Number(val).toLocaleString() : '—';

  const cards = [
    {
      label: t('reports.totalOperations'),
      value: fmt(data?.operations_count),
      unit: '',
      icon: '/images/shiled-check-icon.png',
      bg: 'bg-secondary',
    },
    {
      label: t('reports.totalCollectedAmount'),
      value: fmt(data?.total_collected_insurance_amount),
      unit: t('reports.sar'),
      icon: '/images/currency-square-icon.png',
      bg: 'bg-green-500',
    },
    {
      label: t('reports.totalTransferredAmount'),
      value: fmt(data?.converted_amounts_count),
      unit: t('reports.sar'),
      icon: '/images/grafe-square-icon.png',
      bg: 'bg-green-500',
    },
    {
      label: t('reports.totalPendingAmount'),
      value: fmt(data?.pending_amounts_count),
      unit: t('reports.sar'),
      icon: '/images/shiled-check-icon.png',
      bg: 'bg-secondary',
    },
    {
      label: t('reports.netDueAmount'),
      value: fmt(data?.net_amount),
      unit: t('reports.sar'),
      icon: '/images/currency-square-icon.png',
      bg: 'bg-green-500',
    },
  ];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary mb-2">{t('reports.pageTitle')}</h1>
        <p className="text-gray-600">{t('reports.pageSubtitle')}</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {cards.map((card, i) => (
          <div key={i} className="bg-white rounded-2xl shadow-md p-6 flex flex-col items-start gap-4 border border-gray-100">
            <img src={card.icon} alt={card.label} className="w-11 h-11" />
            {/* <div className={`${card.bg} w-14 h-14 rounded-2xl flex items-center justify-center shadow`}>
              <i className={`${card.icon} text-2xl text-white w-7 h-7 flex items-center justify-center`}></i>
            </div> */}
            <div className="text-start">
              <p className="text-gray-500 text-sm mb-1">{card.label}</p>
              <p className="text-2xl font-bold text-secondary">
                {card.value}
                {card.unit && <span className="text-base font-medium text-gray-500 mr-1"> {card.unit}</span>}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
