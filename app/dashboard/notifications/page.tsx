'use client';

import { useEffect, useState } from 'react';
import { api } from '@/lib/api-client';
import Button from '@/app/components/Button';
import Loader from '@/app/components/Loader';
import toast from 'react-hot-toast';
import { useLocale } from '@/app/contexts/LocaleContext';

interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  icon: string;
  color: string;
}

interface NotificationsApiResponse {
  key?: string;
  msg?: string;
  data?: {
    notifications?: Array<Record<string, unknown>>;
  } | Array<Record<string, unknown>>;
}

interface ActionApiResponse {
  key?: string;
  msg?: string;
}

const getFirstString = (...values: unknown[]) => {
  const matched = values.find((value) => typeof value === 'string' || typeof value === 'number');
  return matched === undefined || matched === null ? undefined : String(matched);
};

const resolveStyle = (rawType: string | undefined, index: number) => {
  const normalized = (rawType || '').toLowerCase();

  if (normalized.includes('warn') || normalized.includes('expir')) {
    return { icon: 'ri-alarm-warning-fill', color: 'from-yellow-500 to-yellow-600' };
  }

  if (normalized.includes('success') || normalized.includes('accept') || normalized.includes('approve')) {
    return { icon: 'ri-checkbox-circle-fill', color: 'from-green-500 to-green-600' };
  }

  if (normalized.includes('new') || normalized.includes('request')) {
    return { icon: 'ri-notification-badge-fill', color: 'from-green-500 to-green-600' };
  }

  if (normalized.includes('reject') || normalized.includes('error') || normalized.includes('fail')) {
    return { icon: 'ri-close-circle-fill', color: 'from-red-500 to-red-600' };
  }

  const fallbackStyles = [
    { icon: 'ri-notification-badge-fill', color: 'from-green-500 to-green-600' },
    { icon: 'ri-alarm-warning-fill', color: 'from-yellow-500 to-yellow-600' },
    { icon: 'ri-information-fill', color: 'from-blue-500 to-blue-600' },
  ];

  return fallbackStyles[index % fallbackStyles.length];
};

export default function NotificationsPage() {
  const { t } = useLocale();
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deletingAll, setDeletingAll] = useState(false);

  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.notifications')}`;
  }, [t]);

  useEffect(() => {
    const mapNotification = (item: Record<string, unknown>, index: number): NotificationItem => {
      const id = getFirstString(item.id, item.uuid, item.notification_id, item.key) || `${index}`;
      const title = getFirstString(item.title, item.subject, item.name, item.type) || t('notifications.genericNotification');
      const message = getFirstString(item.message, item.body, item.description, item.content) || '-';
      const time = getFirstString(item.time, item.created_at, item.date) || '-';
      const type = getFirstString(item.type, item.category, item.notification_type);
      const style = resolveStyle(type, index);

      return {
        id,
        title,
        message,
        time,
        icon: style.icon,
        color: style.color,
      };
    };

    const fetchNotifications = async () => {
      setLoading(true);
      try {
        const res = await api.get<NotificationsApiResponse>('general/notifications');

        const rawNotifications = Array.isArray(res.data)
          ? res.data
          : (res.data?.notifications ?? []);

        const mapped = rawNotifications.map((item, index) => mapNotification(item, index));
        setNotifications(mapped);
      } catch (err: any) {
        toast.error(err?.data?.msg || err?.message || t('notifications.loadFailed'));
        setNotifications([]);
      } finally {
        setLoading(false);
      }
    };

    fetchNotifications();
  }, [t]);

  const notifyNotificationsChanged = () => {
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new Event('notifications:changed'));
    }
  };

  const handleDeleteOne = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await api.delete<ActionApiResponse>(`general/delete-notification/${id}`);
      if (res.key === 'success') {
        setNotifications((prev) => prev.filter((item) => item.id !== id));
        notifyNotificationsChanged();
        toast.success(res.msg || t('notifications.deleteSuccess'));
      } else {
        toast.error(res.msg || t('notifications.deleteFailed'));
      }
    } catch (err: any) {
      toast.error(err?.data?.msg || err?.message || t('notifications.deleteFailed'));
    } finally {
      setDeletingId(null);
    }
  };

  const handleDeleteAll = async () => {
    setDeletingAll(true);
    try {
      const res = await api.delete<ActionApiResponse>('general/delete-notifications');
      if (res.key === 'success') {
        setNotifications([]);
        notifyNotificationsChanged();
        toast.success(res.msg || t('notifications.deleteAllSuccess'));
      } else {
        toast.error(res.msg || t('notifications.deleteAllFailed'));
      }
    } catch (err: any) {
      toast.error(err?.data?.msg || err?.message || t('notifications.deleteAllFailed'));
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-secondary mb-2">{t('notifications.pageTitle')}</h1>
        <p className="text-gray-500 text-[13px]">{t('notifications.pageSubtitle')}</p>
      </div>

      <div className="mb-8">
        <div className="bg-white col rounded-2xl shadow-lg p-6 border border-gray-100">
          <div className="flex items-center justify-between gap-3 mb-6">
            <div className="flex items-center gap-3">
              <img src="/images/bell-square-icon.png" className='w-9 h-9' alt={t('notifications.bellIconAlt')} />
              <h2 className="text-lg font-bold text-secondary">{t('notifications.sectionTitle')}</h2>
            </div>

            <Button
              variant="danger"
              size="sm"
              onClick={handleDeleteAll}
              loading={deletingAll}
              disabled={deletingAll || deletingId !== null || notifications.length === 0}
            >
              {t('notifications.deleteAll')}
            </Button>
          </div>

          {loading ? (
            <div className="py-16">
              <Loader size="md" />
            </div>
          ) : notifications.length === 0 ? (
            <div className="py-16 text-center text-gray-400 text-sm">{t('notifications.empty')}</div>
          ) : (
            <div className="space-y-3">
              {notifications.map((notification) => (
                <div key={notification.id} className="bg-gradient-to-r from-gray-50 to-white p-4 rounded-xl border border-gray-100 hover:shadow-md transition-all">
                  <div className="flex items-start gap-3">
                    <div className={`bg-gradient-to-br ${notification.color} w-10 h-10 rounded-lg flex items-center justify-center shadow-md flex-shrink-0`}>
                      <i className={`${notification.icon} text-lg text-white w-5 h-5 flex items-center justify-center`}></i>
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-secondary mb-1 text-sm">{notification.title}</h4>
                      <p className="text-xs text-gray-600 mb-2 line-clamp-2">{notification.message}</p>
                      <span className="text-xs text-gray-500">{notification.time}</span>
                    </div>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => handleDeleteOne(notification.id)}
                      loading={deletingId === notification.id}
                      disabled={deletingAll || deletingId !== null}
                    >
                      {t('notifications.deleteOne')}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
