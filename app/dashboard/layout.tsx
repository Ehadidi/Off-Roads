'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/contexts/AuthContext';
import { useLocale } from '@/app/contexts/LocaleContext';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import FCMToastListener from './components/FCMToastListener';
import PageTransition from '@/app/components/PageTransition';
import Loader from '@/app/components/Loader';

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const { isAuthenticated, isLoading } = useAuth();
  const { t } = useLocale();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/auth/login');
    }
  }, [isAuthenticated, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <Loader message={t('common.loading')} size="lg" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
    <FCMToastListener />
    <div className="flex min-h-screen bg-gradient-to-br from-gray-50 to-gray-100" dir="rtl">
      <Sidebar 
        collapsed={sidebarCollapsed}
        setCollapsed={setSidebarCollapsed}
      />
      <div className={`flex-1 transition-all duration-300 ${sidebarCollapsed ? 'mr-20' : 'mr-64'}`}>
        <Header />
        <PageTransition>
          {children}
        </PageTransition>
      </div>
    </div>
    </>
  );
}
