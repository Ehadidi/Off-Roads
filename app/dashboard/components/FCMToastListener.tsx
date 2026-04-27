'use client';

import { useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { useFCMForeground } from '@/hooks/useFCMForeground';

export default function FCMToastListener() {
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const playSound = useCallback(() => {
    try {
      if (!audioRef.current) {
        audioRef.current = new Audio('/media/notification-sound.mp3');
        audioRef.current.preload = 'auto';
      }
      audioRef.current.currentTime = 0;
      audioRef.current.play().catch(() => {
        // autoplay blocked or audio not ready — silent fallback
      });
    } catch {
      // ignore audio errors
    }
  }, []);

  const handleNotification = useCallback(
    (item: { title: string; body: string }) => {
      playSound();

      toast.custom(
        (t) => (
          <div
            className={`${
              t.visible ? 'animate-slide-in-right' : 'animate-slide-out-right'
            } flex items-start gap-3 bg-white rounded-xl shadow-lg border border-gray-100 p-4 max-w-sm pointer-events-auto w-[300px]`}
            style={{ direction: 'rtl' }}
          >
            <div className="bg-gradient-to-br from-primary to-primary-hover w-10 h-10 rounded-lg flex items-center justify-center shadow-md flex-shrink-0">
              <i className="ri-notification-3-fill text-lg text-white w-5 h-5 flex items-center justify-center"></i>
            </div>
            <div className="flex-1 min-w-0">
              {item.title && (
                <h4 className="font-bold text-secondary text-sm mb-0.5 truncate">{item.title}</h4>
              )}
              {item.body && (
                <p className="text-xs text-gray-600 line-clamp-2">{item.body}</p>
              )}
            </div>
            <button
              onClick={() => toast.dismiss(t.id)}
              className="text-gray-400 hover:text-gray-600 flex-shrink-0 mt-0.5 cursor-pointer"
            >
              <i className="ri-close-line text-base w-4 h-4 flex items-center justify-center"></i>
            </button>
          </div>
        ),
        {
          duration: 5000,
          position: 'top-right',
        }
      );

      window.dispatchEvent(new Event('notifications:changed'));
    },
    [playSound]
  );

  useFCMForeground(handleNotification);

  return null;
}
