'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import { api } from '@/lib/api-client';

interface HomeSummary {
  total_insured_operations: number;
  total_collected_insurance_amount: number;
  active_operations_count: number;
}

interface HomeNotification {
  id: string;
  type: string;
  title: string;
  body: string;
  created_at: string;
}

interface HomeResponse {
  key: string;
  msg: string;
  data: {
    summary: HomeSummary;
    notifications: HomeNotification[];
  };
}

export default function DashboardMain() {
  const { t } = useLocale();
  const [homeSummary, setHomeSummary] = useState<HomeSummary | null>(null);
  const [notifications, setNotifications] = useState<HomeNotification[]>([]);

  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.dashboard')}`;
  }, [t]);

  useEffect(() => {
    api.get<HomeResponse>('provider/home').then((res) => {
      setHomeSummary(res.data?.summary ?? null);
      setNotifications(res.data?.notifications ?? []);
    }).catch(() => {});
  }, []);

  const stats = [
    {
      title: t('dashboard.totalOperations'),
      value: homeSummary?.total_insured_operations?.toLocaleString() ?? '—',
      icon: '/images/shiled-check-icon.png',
    },
    {
      title: t('dashboard.totalAmount'),
      value: homeSummary != null ? `${homeSummary.total_collected_insurance_amount?.toLocaleString()} ${t('dashboard.sar')}` : '—',
      icon: '/images/currency-square-icon.png',
    },
    {
      title: t('dashboard.activeOperations'),
      value: homeSummary?.active_operations_count?.toLocaleString() ?? '—',
      icon: '/images/grafe-square-icon.png',
    }
  ];

  const getNotificationStyle = (type: string) => {
    if (type.includes('warning')) {
      return { icon: 'ri-alarm-warning-fill', color: 'from-yellow-500 to-yellow-600' };
    }
    if (type.includes('update')) {
      return { icon: 'ri-notification-badge-fill', color: 'from-green-500 to-green-600' };
    }
    return { icon: 'ri-information-fill', color: 'from-blue-500 to-blue-600' };
  };

  return (
    <div className="p-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-secondary mb-2">{t('dashboard.welcomeTitle')}</h1>
          <p className="text-gray-600 text-sm">{t('dashboard.welcomeSubtitle')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {stats.map((stat, index) => (
          <div key={index} className="bg-white rounded-2xl shadow-lg p-6 hover:shadow-xl transition-all border border-gray-100">
            <div className="flex items-start justify-between mb-4">
              <img src={`${stat.icon}`} alt={stat.title} className="w-11 h-11" />
              {/* <span className="text-green-500 text-sm font-bold bg-green-50 px-3 py-1 rounded-full">{stat.change}</span> */}
            </div>
            <h3 className="text-gray-600 text-[13px] mb-2 font-medium">{stat.title}</h3>
            <p className="text-xl font-bold text-secondary">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="mb-8">
        <div className="bg-white col rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center gap-3 mb-6">
            <img src="/images/bell-square-icon.png" className='w-11 h-11' alt="bell icon" />
            <h2 className="text-xl font-bold text-secondary">{t('dashboard.notifications')}</h2>
          </div>
          <div className="space-y-3">
            {notifications.map((notification) => (
              <div key={notification.id} className="bg-gradient-to-r from-gray-50 to-white p-4 rounded-xl border border-gray-100 hover:shadow-md transition-all cursor-pointer">
                <div className="flex items-start gap-3">
                  <div className={`bg-gradient-to-br ${getNotificationStyle(notification.type).color} w-10 h-10 rounded-lg flex items-center justify-center shadow-md flex-shrink-0`}>
                    <i className={`${getNotificationStyle(notification.type).icon} text-lg text-white w-5 h-5 flex items-center justify-center`}></i>
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-secondary mb-1 text-sm">{notification.title}</h4>
                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{notification.body}</p>
                    <span className="text-xs text-gray-500">{notification.created_at}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
