import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: 'AIzaSyCg_hS4vpnmTrE8gkK6eLqCIMG3knBvWjQ',
  authDomain: 'off-roads-74698.firebaseapp.com',
  projectId: 'off-roads-74698',
  storageBucket: 'off-roads-74698.firebasestorage.app',
  messagingSenderId: '366346476713',
  appId: '1:366346476713:web:3dc1b3084d3ac270c31db8',
  measurementId: 'G-NL3TVS9NRK',
};

const VAPID_KEY = 'BOeo58vs8KXWwHlo6AvagkOnpop8nEOhqMpJVDFJ8WAY9LSY1lGHSD0qBv-P9cOFU41W30Js-6Fa0up9nDQhZJ0';

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

let messaging: ReturnType<typeof getMessaging> | null = null;

if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) {
      messaging = getMessaging(app);
    }
  });
}

export const getFCMToken = async (): Promise<string> => {
  if (typeof window === 'undefined') {
    return 'web-device';
  }

  try {
    const supported = await isSupported();
    if (!supported) {
      console.log('FCM not supported in this browser');
      return 'web-device';
    }

    if (!messaging) {
      messaging = getMessaging(app);
    }

    const permission = await Notification.requestPermission();
    
    if (permission !== 'granted') {
      console.log('Notification permission denied');
      return 'web-device';
    }

    const token = await getToken(messaging, { vapidKey: VAPID_KEY });
    
    if (token) {
      return token;
    }
    
    return 'web-device';
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return 'web-device';
  }
};

export { app, messaging };
