import { useEffect } from 'react';
import { onMessage, isSupported } from 'firebase/messaging';
import { messaging } from '@/lib/firebase';

interface NotificationItem {
  id: string;
  title: string;
  body: string;
  data?: Record<string, any>;
}

type OnNotification = (item: NotificationItem) => void;

export function useFCMForeground(onNotification: OnNotification) {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    let unsubscribe: (() => void) | null = null;

    const setup = async () => {
      try {
        const supported = await isSupported();
        if (!supported || !messaging) return;

        unsubscribe = onMessage(messaging, (payload) => {
          const title = payload.notification?.title ?? payload.data?.title ?? '';
          const body = payload.notification?.body ?? payload.data?.body ?? '';

          if (!title && !body) return;

          const item: NotificationItem = {
            id: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
            title,
            body,
            data: payload.data,
          };

          onNotification(item);
        });
      } catch (err) {
        console.error('useFCMForeground setup error:', err);
      }
    };

    setup();
    return () => { unsubscribe?.(); };
  }, [onNotification]);
}
