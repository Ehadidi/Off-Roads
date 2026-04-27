'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { useRouter, usePathname } from 'next/navigation';
import { useApi } from '@/hooks/useApi';
import { useAuth } from '@/app/contexts/AuthContext';
import { useLocale } from '@/app/contexts/LocaleContext';
import toast from 'react-hot-toast';
import Button from '@/app/components/Button';
import Modal from '@/app/components/Modal';
import Loader from '@/app/components/Loader';

interface SidebarProps {
  collapsed: boolean;
  setCollapsed: (collapsed: boolean) => void;
}

export default function Sidebar({ collapsed, setCollapsed }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { api } = useApi();
  const { logout } = useAuth();
  const { t } = useLocale();
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const menuItems: { id: string; label: string; icon: string; href: string; subItems: { id: string; label: string; href: string }[] }[] = [
    {
      id: 'dashboard',
      label: t('sidebar.dashboard'),
      icon: 'ri-dashboard-3-fill',
      href: '/dashboard',
      subItems: []
    },
    {
      id: 'coverage',
      label: t('sidebar.coverage'),
      icon: 'ri-shield-star-fill',
      href: '/dashboard/coverage',
      subItems: []
    },
    {
      id: 'pricing',
      label: t('sidebar.pricing'),
      icon: 'ri-price-tag-3-fill',
      href: '/dashboard/pricing',
      subItems: []
    },
    {
      id: 'orders',
      label: t('sidebar.orders'),
      icon: 'ri-file-list-3-line',
      href: '/dashboard/orders',
      subItems: []
    },
    {
      id: 'operations',
      label: t('sidebar.operations'),
      icon: 'ri-shield-check-fill',
      href: '/dashboard/operations',
      subItems: []
    },
    {
      id: 'reports',
      label: t('sidebar.reports'),
      icon: 'ri-line-chart-line',
      href: '/dashboard/financial-reports',
      subItems: []
    },
    {
      id: 'settlement',
      label: t('sidebar.settlement'),
      icon: 'ri-exchange-funds-fill',
      href: '/dashboard/settlement',
      subItems: []
    },
    {
      id: 'invoices',
      label: t('sidebar.invoices'),
      icon: 'ri-file-chart-fill',
      href: '/dashboard/invoices',
      subItems: []
    },
    {
      id: 'settings',
      label: t('sidebar.settings'),
      icon: 'ri-settings-4-fill',
      href: '/dashboard/company-settings',
      subItems: []
    },
  ];

  useEffect(() => {
    const routesToPrefetch = [
      '/dashboard',
      '/dashboard/coverage',
      '/dashboard/pricing',
      '/dashboard/orders',
      '/dashboard/operations',
      '/dashboard/financial-reports',
      '/dashboard/settlement',
      '/dashboard/invoices',
      '/dashboard/company-settings',
    ];

    routesToPrefetch.forEach((route) => {
      router.prefetch(route);
    });
  }, [router]);

  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  const navigateTo = (href: string) => {
    if (pathname === href) return;
    setNavigatingTo(href);
    router.push(href);
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      const formData = new FormData();
      const res = await api.post<{ key: string; msg?: string }>('provider/logout', formData);

      if (res.key === 'success') {
        toast.success(t('auth.logoutSuccess'));
        logout();
        setShowLogoutModal(false);
        router.push('/auth/login');
      } else {
        toast.error(res.msg || t('auth.logoutError'));
        setIsLoggingOut(false);
      }
    } catch (err: any) {
      toast.error(t('auth.logoutErrorGeneric') + ': ' + (err.message || ''));
      setIsLoggingOut(false);
    }
  };

  const toggleMenu = (id: string) => {
    if (collapsed) {
      setCollapsed(false);
    }
    setExpandedMenu(expandedMenu === id ? null : id);
  };

  return (
    <>
      {navigatingTo && (
        <div className="nprogress-track z-[70]">
          <div className="nprogress-bar" />
        </div>
      )}

      <div className={`fixed right-0 top-0 h-screen bg-white flex flex-col transition-all duration-300 z-40 ${collapsed ? 'w-20' : 'w-64'}`}>
        <div className="p-6 border-b border-gray-100 relative">
          <button
            onClick={() => setCollapsed(!collapsed)}
            className="absolute left-4 top-6 w-8 h-8 bg-primary rounded-lg flex items-center justify-center text-white hover:bg-primary-hover transition-all cursor-pointer"
          >
            <i className={`${collapsed ? 'ri-menu-unfold-line' : 'ri-menu-fold-line'} text-lg w-5 h-5 flex items-center justify-center`}></i>
          </button>
          {!collapsed && (
            <div className="flex items-center justify-between pr-2">
              <Image
                src="/images/logo.png"
                alt="Logo"
                width={100}
                height={50}
                className="object-contain"
              />
            </div>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden py-6 px-3">
          {menuItems.map((item) => (
            <div key={item.id}>
              <button
                onClick={() => {
                  if (item.subItems.length > 0) {
                    toggleMenu(item.id);
                  } else {
                    navigateTo(item.href);
                  }
                }}
                className={`w-full mb-2 px-3 py-3 flex items-center gap-4 transition-all rounded-xl whitespace-nowrap cursor-pointer group relative ${pathname === item.href
                    ? 'bg-gradient-to-r from-primary to-primary-hover text-white shadow-lg'
                    : 'text-gray-600 hover:bg-gray-50'
                  }`}
              >
                <i className={`${item.icon} text-lg w-6 h-6 flex items-center justify-center ${pathname === item.href ? 'text-white' : 'text-primary'
                  }`}></i>
                {!collapsed && (
                  <>
                    <span className="text-[13px] flex-1 text-right">{item.label}</span>
                    {item.subItems.length > 0 && (
                      <i className={`ri-arrow-down-s-line text-lg w-5 h-5 flex items-center justify-center transition-transform ${expandedMenu === item.id ? 'rotate-180' : ''
                        }`}></i>
                    )}
                  </>
                )}
                {collapsed && (
                  <div className="absolute right-full mr-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none z-50">
                    {item.label}
                  </div>
                )}
              </button>

              {!collapsed && item.subItems.length > 0 && expandedMenu === item.id && (
                <div className="mr-10 mb-2 space-y-1">
                  {item.subItems.map((subItem) => (
                    <button
                      key={subItem.id}
                      onClick={() => navigateTo(subItem.href)}
                      className={`w-full px-4 py-2.5 flex items-center gap-3 transition-all rounded-lg whitespace-nowrap cursor-pointer text-sm ${pathname === subItem.href
                          ? 'bg-primary/10 text-primary font-medium'
                          : 'text-gray-600 hover:bg-gray-50'
                        }`}
                    >
                      <i className="ri-subtract-line text-base w-4 h-4 flex items-center justify-center"></i>
                      <span>{subItem.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-gray-100">
          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full px-4 py-3.5 flex items-center gap-4 text-red-500 hover:bg-red-50 transition-all rounded-xl whitespace-nowrap cursor-pointer group relative"
          >
            <i className="ri-logout-box-r-fill text-xl w-6 h-6 flex items-center justify-center"></i>
            {!collapsed && <span className="text-sm font-medium">{t('auth.logout')}</span>}
            {collapsed && (
              <div className="absolute right-full mr-2 px-3 py-2 bg-gray-800 text-white text-xs rounded-lg opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                {t('auth.logout')}
              </div>
            )}
          </button>
        </div>
      </div>

      <Modal isOpen={showLogoutModal} onClose={() => setShowLogoutModal(false)} size="md">
          <div className="p-8">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <i className="ri-logout-box-r-line text-3xl text-red-500 w-8 h-8 flex items-center justify-center"></i>
            </div>
            <h3 className="text-2xl font-bold text-secondary mb-3 text-center">{t('auth.logoutConfirmTitle')}</h3>
            <p className="text-gray-600 mb-8 text-center">{t('auth.logoutConfirmMessage')}</p>
            <div className="flex gap-3">
              <Button
                variant="secondary"
                className="flex-1"
                onClick={() => setShowLogoutModal(false)}
              >
                {t('common.cancel')}
              </Button>
              <Button
                variant="primary"
                className="flex-1 bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700"
                onClick={handleLogout}
                disabled={isLoggingOut}
              >
                {isLoggingOut ? (
                  <div className="flex items-center justify-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                    <span>{t('auth.loggingOut')}</span>
                  </div>
                ) : (
                  t('auth.logout')
                )}
              </Button>
            </div>
          </div>
      </Modal>
    </>
  );
}
