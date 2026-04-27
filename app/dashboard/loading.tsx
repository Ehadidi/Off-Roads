"use client"

import { useLocale } from '@/app/contexts/LocaleContext';

export default function DashboardLoading() {
  const { t } = useLocale();

  return (
    <>
      <div className="nprogress-track z-[100]">
        <div className="nprogress-bar" />
      </div>

      <div className="min-h-[60vh] flex items-center justify-center px-6">
        <p className="text-sm text-gray-600">{t('common.loading')}</p>
      </div>
    </>
  );
}
