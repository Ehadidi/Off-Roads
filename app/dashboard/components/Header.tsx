'use client';

import { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { api } from '@/lib/api-client';

type ProfileLikeData = Record<string, unknown>;

interface ProviderProfileResponse {
  key?: string;
  data?: ProfileLikeData;
}

interface NotificationCountResponse {
  key?: string;
  data?: Record<string, unknown> | number;
}

const getFirstString = (...values: unknown[]) => {
  const matched = values.find((value) => typeof value === 'string' || typeof value === 'number');
  return matched === undefined || matched === null ? undefined : String(matched);
};

const getFirstNumber = (...values: unknown[]) => {
  const matched = values.find((value) => typeof value === 'number' || typeof value === 'string');
  if (matched === undefined || matched === null) return 0;
  const parsed = Number(matched);
  return Number.isFinite(parsed) ? parsed : 0;
};

export default function Header() {
  const router = useRouter();
  const pathname = usePathname();
  const [navigatingTo, setNavigatingTo] = useState<string | null>(null);
  const [userName, setUserName] = useState('---');
  const [responsibleName, setResponsibleName] = useState('---');
  const [userImage, setUserImage] = useState<string | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    let cancelled = false;

    const applyProfile = (profileData: ProfileLikeData) => {
      const profileName = getFirstString(profileData.name, profileData.company_name, profileData.companyName);
      const profileresponsibleName = getFirstString(profileData.responsible_name);
      const profileImage = getFirstString(profileData.image, profileData.logo, profileData.avatar);

      setUserName(profileName || '---');
      setResponsibleName(profileresponsibleName || '---');
      setUserImage(profileImage || null);
    };

    const loadProfile = async () => {
      try {
        const res = await api.get<ProviderProfileResponse>('provider/profile');
        if (cancelled || !res?.data) return;

        applyProfile(res.data);

        if (typeof window !== 'undefined') {
          const storedUserRaw = localStorage.getItem('user');
          const storedUser = storedUserRaw ? (JSON.parse(storedUserRaw) as ProfileLikeData) : {};
          localStorage.setItem('user', JSON.stringify({ ...storedUser, ...res.data }));
        }
      } catch {
        if (typeof window === 'undefined') return;
        try {
          const storedUserRaw = localStorage.getItem('user');
          if (!storedUserRaw) return;
          const storedUser = JSON.parse(storedUserRaw) as ProfileLikeData;
          if (!cancelled) {
            applyProfile(storedUser);
          }
        } catch {
          // ignore invalid local payload
        }
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;

    const fetchNotificationCount = async () => {
      try {
        const res = await api.get<NotificationCountResponse>('general/count-notifications');
        const data = res?.data;

        const count = typeof data === 'number'
          ? data
          : getFirstNumber(
            data?.count_notifications,
            data?.notifications_count,
            data?.unread_count,
            data?.count,
            data?.total
          );

        if (!cancelled) {
          setUnreadCount(Math.max(0, count));
        }
      } catch {
        if (!cancelled) {
          setUnreadCount(0);
        }
      }
    };

    const handleNotificationsChanged = () => {
      fetchNotificationCount();
    };

    fetchNotificationCount();
    window.addEventListener('focus', fetchNotificationCount);
    window.addEventListener('notifications:changed', handleNotificationsChanged as EventListener);

    return () => {
      cancelled = true;
      window.removeEventListener('focus', fetchNotificationCount);
      window.removeEventListener('notifications:changed', handleNotificationsChanged as EventListener);
    };
  }, []);

  useEffect(() => {
    setNavigatingTo(null);
  }, [pathname]);

  const navigateTo = (href: string) => {
    if (pathname === href) return;
    setNavigatingTo(href);
    router.push(href);
  };

  return (
    <>
      {navigatingTo && (
        <div className="nprogress-track z-[70]">
          <div className="nprogress-bar" />
        </div>
      )}
      <div className="bg-white border-b border-gray-200 shadow-sm sticky top-0 z-30">
      <div className="px-8 py-4 flex items-center justify-between">
        <div className="flex-1"></div>

        <div className="flex items-center gap-4">
          <button
            onClick={() => navigateTo('/dashboard/notifications')}
            className="relative w-11 h-11 bg-gray-100 rounded-xl flex items-center justify-center hover:bg-gray-200 transition-all cursor-pointer"
          >
            <i className="ri-notification-3-line text-xl text-gray-700 w-5 h-5 flex items-center justify-center"></i>
            {unreadCount > 0 && (
              <span className="absolute -top-1 -left-1 w-5 h-5 bg-gradient-to-r from-red-500 to-red-600 text-white text-xs rounded-full flex items-center justify-center font-bold shadow-lg">
                {unreadCount}
              </span>
            )}
          </button>

          <div className="w-px h-8 bg-gray-200"></div>

          <button
            onClick={() => navigateTo('/dashboard/company-settings')}
            className="flex items-center gap-3 px-4 py-2 rounded-xl hover:bg-gray-100 transition-all cursor-pointer"
          >
            <div className="text-right max-w-[180px]">
              <p className="text-[11px] font-bold text-secondary truncate">{userName}</p>
              <p className="text-[10px] text-gray-500 truncate">{responsibleName}</p>
            </div>
            {userImage ? (
              <img src={userImage} alt={userName} className="w-9 h-9 rounded-lg object-cover" />
            ) : (
              <div className="w-9 h-9 bg-gradient-to-br from-primary to-primary-hover rounded-lg flex items-center justify-center text-white font-bold shadow-lg overflow-hidden">
                <span className="text-lg">{userName.charAt(0)}</span>
              </div>
            )}
          </button>
        </div>
      </div>
    </div>
    </>
  );
}
