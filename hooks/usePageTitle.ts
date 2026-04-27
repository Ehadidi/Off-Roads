import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/app/contexts/LocaleContext';

const APP_NAME = 'Off Roads Insurance Dashboard';

export function usePageTitle() {
  const pathname = usePathname();
  const { t } = useLocale();

  useEffect(() => {
    const getTitle = (): string => {
      if (pathname === '/') return t('pages.home');
      if (pathname === '/dashboard') return t('pages.dashboard');
      if (pathname === '/profile') return t('pages.profile');
      if (pathname === '/settings') return t('pages.settings');
      return APP_NAME;
    };

    const title = getTitle();
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME;
  }, [pathname, t]);
}
