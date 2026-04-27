---
description: Complete project guide — setup, API, UI components, testing, and utilities
---

This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!


# الدليل الشامل للمشروع — Next.js + TypeScript + TailwindCSS

> هذا الملف يجمع كل الأدلة والتوثيقات في مكان واحد: إعداد البنية التحتية، API client، مكونات الـ UI، دليل shadcn/ui، اختبار الميزات، وأدوات المشروع القابلة للنقل.

---

## فهرس المحتويات

1. [إعداد المشروع — البنية التحتية الكاملة](#1-إعداد-المشروع)
2. [API Client — الاستخدام والأنماط](#2-api-client)
3. [مكونات الـ UI — دليل الاستخدام](#3-مكونات-الـ-ui)
4. [shadcn/ui — كود المكونات الكامل](#4-shadcnui--كود-المكونات)
5. [اختبار الميزات الجديدة](#5-اختبار-الميزات)
6. [أدوات قابلة للنقل — Hooks & Utilities](#6-أدوات-قابلة-للنقل)

---

---

# 1. إعداد المشروع

## المتطلبات والتبعيات

```bash
npm install firebase react-hot-toast class-variance-authority clsx tailwind-merge
npm install @radix-ui/react-slot @radix-ui/react-label @radix-ui/react-select
npm install @radix-ui/react-checkbox @radix-ui/react-radio-group @radix-ui/react-popover
npm install react-day-picker date-fns lucide-react framer-motion
```

**في `package.json` تأكد من:**
```json
"next": ">=14",
"react": ">=18",
"typescript": ">=5"
```

---

## 1.1 `lib/config.ts` — إعدادات الـ API

```typescript
export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || 'https://your-api-domain.com/api';

export const USE_PROXY = false;
export const PROXY_PATH = '/api';
```

**ملف `.env.local`:**
```env
NEXT_PUBLIC_API_BASE_URL=https://your-api-domain.com/api
```

> إذا أردت استخدام Next.js API Routes كـ proxy لتجنب CORS، فعّل `USE_PROXY = true` وأضف route في `app/api/[...path]/route.ts`

---

## 1.2 `lib/api-client.ts` — HTTP Client الكامل

```typescript
import { API_BASE_URL, USE_PROXY, PROXY_PATH } from '@/lib/config';

type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type QueryValue = string | number | boolean | null | undefined;

interface ApiRequestOptions<TBody = unknown> {
  method?: HttpMethod;
  endpoint: string;
  query?: Record<string, QueryValue>;
  body?: TBody | FormData;
  headers?: HeadersInit;
  token?: string;
  tokenStorageKey?: string;
  signal?: AbortSignal;
  noAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

const buildUrl = (endpoint: string, query?: Record<string, QueryValue>) => {
  let base: string;
  if (endpoint.startsWith('http')) {
    base = endpoint;
  } else {
    if (USE_PROXY && typeof window !== 'undefined') {
      const cleanEndpoint = endpoint.replace(/^\//, '');
      base = `${PROXY_PATH}/${cleanEndpoint}`;
    } else {
      base = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
    }
  }
  if (!query || Object.keys(query).length === 0) return base;
  const params = new URLSearchParams();
  Object.entries(query).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;
    params.append(key, String(value));
  });
  const queryString = params.toString();
  return queryString ? `${base}${base.includes('?') ? '&' : '?'}${queryString}` : base;
};

const getStoredToken = (key: string) => {
  if (typeof window === 'undefined') return '';
  return localStorage.getItem(key) || '';
};

const parseResponseBody = async (response: Response) => {
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) return response.json().catch(() => null);
  return response.text().catch(() => '');
};

const isAuthFailurePayload = (data: unknown) => {
  if (!data || typeof data !== 'object' || !('key' in data)) return false;
  const keyValue = (data as { key?: unknown }).key;
  if (typeof keyValue !== 'string') return false;
  const normalized = keyValue.toLowerCase().trim();
  return normalized === 'unauthenticated' || normalized === 'blocked';
};

const handleAuthFailure = () => {
  if (typeof window === 'undefined') return;
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  document.cookie = 'token=; path=/; max-age=0';
  window.dispatchEvent(new Event('auth:logout'));
  if (window.location.pathname !== '/auth/login') {
    window.location.assign('/auth/login');
  }
};

export const request = async <TResponse = unknown, TBody = unknown>({
  method = 'GET',
  endpoint,
  query,
  body,
  headers,
  token,
  tokenStorageKey = 'token',
  signal,
  noAuth = false,
}: ApiRequestOptions<TBody>): Promise<TResponse> => {
  const requestHeaders = new Headers(headers);
  if (!requestHeaders.has('Accept')) requestHeaders.set('Accept', 'application/json');

  const authToken = token || getStoredToken(tokenStorageKey);
  if (!noAuth && authToken && !requestHeaders.has('Authorization')) {
    requestHeaders.set('Authorization', `Bearer ${authToken}`);
  }

  let requestBody: BodyInit | undefined;
  if (body !== undefined && body !== null) {
    if (body instanceof FormData) {
      requestBody = body;
    } else {
      requestBody = JSON.stringify(body);
      if (!requestHeaders.has('Content-Type')) {
        requestHeaders.set('Content-Type', 'application/json');
      }
    }
  }

  const response = await fetch(buildUrl(endpoint, query), {
    method, headers: requestHeaders, body: requestBody, signal,
  });

  const data = await parseResponseBody(response);
  if (isAuthFailurePayload(data)) {
    handleAuthFailure();
    throw new ApiError('Authentication required', 401, data);
  }
  if (!response.ok) {
    const message =
      (typeof data === 'object' && data && 'msg' in data && typeof data.msg === 'string' && data.msg) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data);
  }
  return data as TResponse;
};

export const api = {
  get: <TResponse = unknown>(endpoint: string, options?: Omit<ApiRequestOptions, 'endpoint' | 'method' | 'body'>) =>
    request<TResponse>({ ...options, endpoint, method: 'GET' }),

  post: <TResponse = unknown, TBody = unknown>(endpoint: string, body?: TBody | FormData, options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body'>) =>
    request<TResponse, TBody>({ ...options, endpoint, method: 'POST', body }),

  postPublic: <TResponse = unknown, TBody = unknown>(endpoint: string, body?: TBody | FormData, options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body' | 'noAuth'>) =>
    request<TResponse, TBody>({ ...options, endpoint, method: 'POST', body, noAuth: true }),

  put: <TResponse = unknown, TBody = unknown>(endpoint: string, body?: TBody | FormData, options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body'>) =>
    request<TResponse, TBody>({ ...options, endpoint, method: 'PUT', body }),

  patch: <TResponse = unknown, TBody = unknown>(endpoint: string, body?: TBody | FormData, options?: Omit<ApiRequestOptions<TBody>, 'endpoint' | 'method' | 'body'>) =>
    request<TResponse, TBody>({ ...options, endpoint, method: 'PATCH', body }),

  delete: <TResponse = unknown>(endpoint: string, options?: Omit<ApiRequestOptions, 'endpoint' | 'method' | 'body'>) =>
    request<TResponse>({ ...options, endpoint, method: 'DELETE' }),
};
```

**مميزات الـ client:**
- Bearer Token تلقائي من `localStorage` (key: `token`)
- Auto logout عند `key: "unauthenticated"` أو `"blocked"`
- دعم `FormData` و `JSON`
- دعم `AbortSignal`
- `ApiError` class مخصصة

---

## 1.3 `hooks/useApi.ts`

```typescript
import { api, request, ApiError } from '@/lib/api-client';

export const useApi = () => ({ api, request, ApiError });
```

---

## 1.4 `app/contexts/AuthContext.tsx`

```typescript
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { api } from '@/lib/api-client';

interface User {
  id: number;
  name: string;
  email: string;
  // أضف حقول الـ user حسب الـ API
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (userData: User, token: string) => void;
  logout: () => void;
  updateUser: (userData: Partial<User>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!token && !!user;

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const storedToken = localStorage.getItem('token');
      const storedUser = localStorage.getItem('user');
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const login = (userData: User, authToken: string) => {
    setUser(userData);
    setToken(authToken);
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', authToken);
      localStorage.setItem('user', JSON.stringify(userData));
      document.cookie = `token=${authToken}; path=/; max-age=${60 * 60 * 24 * 7}`;
    }
  };

  const logout = async () => {
    try {
      await api.delete('/api/auth/logout');
    } catch (error) {
      console.error('Logout API call failed:', error);
    } finally {
      setUser(null);
      setToken(null);
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
        localStorage.removeItem('user');
        document.cookie = 'token=; path=/; max-age=0';
      }
    }
  };

  const updateUser = (userData: Partial<User>) => {
    if (user) {
      const updatedUser = { ...user, ...userData };
      setUser(updatedUser);
      if (typeof window !== 'undefined') {
        localStorage.setItem('user', JSON.stringify(updatedUser));
      }
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, isAuthenticated, isLoading, login, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
}
```

---

## 1.5 `app/contexts/LocaleContext.tsx`

```typescript
'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

type Locale = 'en' | 'ar';

interface LocaleContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
  dir: 'rtl' | 'ltr';
}

const LocaleContext = createContext<LocaleContextType | undefined>(undefined);

const translations = {
  en: require('../../locales/en.json'),
  ar: require('../../locales/ar.json'),
};

export function LocaleProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<Locale>('ar');

  const t = (key: string): string => {
    const keys = key.split('.');
    let value: any = translations[locale];
    for (const k of keys) { value = value?.[k]; }
    return value || key;
  };

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  return (
    <LocaleContext.Provider value={{ locale, setLocale, t, dir }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  const context = useContext(LocaleContext);
  if (!context) throw new Error('useLocale must be used within LocaleProvider');
  return context;
}
```

**بنية ملفات الترجمة:**
```
locales/
├── ar.json   → { "common": { "save": "حفظ", "cancel": "إلغاء" }, "auth": { ... } }
└── en.json   → { "common": { "save": "Save", "cancel": "Cancel" }, "auth": { ... } }
```

---

## 1.6 `lib/firebase.ts` — FCM Setup

```typescript
import { initializeApp, getApps, getApp } from 'firebase/app';
import { getMessaging, getToken, isSupported } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.firebasestorage.app",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};

const VAPID_KEY = "YOUR_VAPID_KEY"; // Firebase Console → Cloud Messaging → Web Push certificates

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
let messaging: ReturnType<typeof getMessaging> | null = null;

if (typeof window !== 'undefined') {
  isSupported().then((supported) => {
    if (supported) messaging = getMessaging(app);
  });
}

export const getFCMToken = async (): Promise<string> => {
  if (typeof window === 'undefined') return 'web-device';
  try {
    const supported = await isSupported();
    if (!supported) return 'web-device';
    if (!messaging) messaging = getMessaging(app);
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') return 'web-device';
    const token = await getToken(messaging, { vapidKey: VAPID_KEY });
    return token || 'web-device';
  } catch (error) {
    console.error('Error getting FCM token:', error);
    return 'web-device';
  }
};

export { app, messaging };
```

**`public/firebase-messaging-sw.js`:**
```javascript
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');

const firebaseConfig = { /* نفس config أعلاه */ };

firebase.initializeApp(firebaseConfig);
const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const notificationTitle = payload.notification?.title || 'New Notification';
  const notificationOptions = {
    body: payload.notification?.body || '',
    icon: payload.notification?.icon || '/icon.png',
    data: payload.data || {},
  };
  self.registration.showNotification(notificationTitle, notificationOptions);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const clickAction = event.notification.data?.click_action || '/';
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url === clickAction && 'focus' in client) return client.focus();
      }
      if (clients.openWindow) return clients.openWindow(clickAction);
    })
  );
});
```

---

## 1.7 `hooks/useFCMForeground.ts`

```typescript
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
            title, body, data: payload.data,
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
```

---

## 1.8 `hooks/usePageTitle.ts`

```typescript
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { useLocale } from '@/app/contexts/LocaleContext';

const APP_NAME = 'Your App Name'; // غيّر لاسم مشروعك

export function usePageTitle() {
  const pathname = usePathname();
  const { t } = useLocale();

  useEffect(() => {
    const getTitle = (): string => {
      if (pathname === '/') return t('pages.home');
      if (pathname === '/dashboard') return t('pages.dashboard');
      // أضف routes جديدة هنا
      return APP_NAME;
    };
    const title = getTitle();
    document.title = title ? `${title} | ${APP_NAME}` : APP_NAME;
  }, [pathname, t]);
}
```

---

## 1.9 `app/layout.tsx` — Root Layout

```typescript
import type { Metadata } from "next";
import "./globals.css";
import { AuthProvider } from './contexts/AuthContext';
import { LocaleProvider } from './contexts/LocaleContext';

export const metadata: Metadata = {
  title: "Your App Name",
  description: "Your app description",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ar" dir="rtl">
      <head>
        <link href="https://cdn.jsdelivr.net/npm/remixicon@4.1.0/fonts/remixicon.css" rel="stylesheet" />
      </head>
      <body>
        <AuthProvider>
          <LocaleProvider>
            {children}
          </LocaleProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
```

---

## 1.10 `tailwind.config.js`

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./{app,components,libs,pages,hooks}/**/*.{html,js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#CD973F',
          hover: '#b8843a',
          light: '#f5e6d3',
        },
        secondary: {
          DEFAULT: '#132E4E',
          hover: '#0f2438',
          light: '#1e3a5f',
        },
      },
    },
  },
  plugins: [],
}
```

---

## 1.11 `lib/utils.ts`

```typescript
import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
```

---

## Checklist إعداد مشروع جديد

- [ ] `npm install firebase react-hot-toast` والباقي
- [ ] أنشئ `lib/config.ts` مع الـ API URL
- [ ] انسخ `lib/api-client.ts`
- [ ] انسخ `hooks/useApi.ts`
- [ ] أنشئ `app/contexts/AuthContext.tsx` — عدّل الـ `User` interface
- [ ] أنشئ `app/contexts/LocaleContext.tsx`
- [ ] أنشئ `locales/ar.json` و `locales/en.json`
- [ ] انسخ `lib/firebase.ts` — عدّل الـ config و VAPID_KEY
- [ ] أنشئ `public/firebase-messaging-sw.js`
- [ ] انسخ `hooks/useFCMForeground.ts`
- [ ] انسخ `hooks/usePageTitle.ts` — عدّل `APP_NAME` والـ routes
- [ ] أنشئ `lib/utils.ts`
- [ ] عدّل `tailwind.config.js` بألوان `primary` و `secondary`
- [ ] أضف `NEXT_PUBLIC_API_BASE_URL` في `.env.local`
- [ ] لفّ التطبيق بـ `AuthProvider` + `LocaleProvider` في `layout.tsx`
- [ ] أضف Remix Icons CDN في `layout.tsx`

---

---

# 2. API Client

## 2.1 أنماط الطلبات

### GET
```typescript
import { api } from '@/lib/api-client';

// بسيط
const res = await api.get<ResponseType>('endpoint/path');

// مع query params
const res = await api.get<ResponseType>('endpoint/path', {
  query: { page: 1, per_page: 15, status: 'active' }
});

// جلب عنصر واحد
const res = await api.get<ItemResponse>(`items/${itemId}`);

// طلبات متوازية
const [statsRes, itemsRes] = await Promise.all([
  api.get<StatsResponse>('stats'),
  api.get<ItemsResponse>('items'),
]);
```

### POST
```typescript
// بـ JSON
const res = await api.post<ResponseType, BodyType>('endpoint', { key: 'value' });

// بـ FormData (للرفع)
const form = new FormData();
form.append('name', name);
form.append('image', imageFile);
form.append('ids[]', '1'); // للـ arrays
form.append('ids[]', '2');
await api.post('endpoint', form);

// بدون Auth (login)
await api.postPublic('auth/login', { email, password });
```

### PUT / PATCH / DELETE
```typescript
await api.put('items/1', body);
await api.patch('items/1', body);
await api.delete('items/1');
```

---

## 2.2 نمط الـ Response المتوقع

```typescript
interface ApiResponse<T> {
  key: 'success' | 'error' | 'unauthenticated' | 'blocked';
  msg: string;
  data: T;
}
```

**التحقق من الـ response:**
```typescript
if (res.key === 'success') {
  setData(res.data);
} else {
  setError(res.msg || 'حدث خطأ');
}
```

---

## 2.3 معالجة الأخطاء

```typescript
import { api, ApiError } from '@/lib/api-client';
import toast from 'react-hot-toast';

try {
  const res = await api.post<ResponseType>('endpoint', formData);
  if (res.key === 'success') {
    toast.success('تم بنجاح');
    fetchData();
  } else {
    toast.error(res.msg || 'حدث خطأ');
  }
} catch (err) {
  if (err instanceof ApiError) {
    console.log(err.status);  // HTTP status
    console.log(err.message); // رسالة من الـ API
    console.log(err.data);    // كامل الـ response
  }
  toast.error(err instanceof ApiError ? err.message : 'حدث خطأ غير متوقع');
}
```

---

## 2.4 نمط Component كامل

```typescript
'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api-client';
import { useLocale } from '@/app/contexts/LocaleContext';
import Loader from '@/app/components/Loader';

interface Item { id: number; name: string; }
interface ApiResponse { key: string; msg: string; data: { items: Item[] }; }

export default function MyPage() {
  const { t } = useLocale();
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get<ApiResponse>('provider/items');
      setItems(res.data?.items ?? []);
    } catch {
      setError(t('errors.fetchFailed'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  const handleCreate = async (data: Partial<Item>) => {
    setActionLoading(true);
    try {
      const body = new FormData();
      body.append('name', data.name ?? '');
      await api.post('provider/items', body);
      fetchItems();
    } catch {
      // handle error
    } finally {
      setActionLoading(false);
    }
  };

  const handleDelete = async (id: number) => {
    try {
      await api.delete(`provider/items/${id}`);
      setItems(prev => prev.filter(i => i.id !== id));
    } catch { /* handle error */ }
  };

  if (loading) return <div className="py-16"><Loader size="md" /></div>;
  if (error) return <div className="py-16 text-center text-red-500">{error}</div>;

  return <div>{/* UI */}</div>;
}
```

---

## 2.5 Toast Notifications

```typescript
import toast from 'react-hot-toast';

toast.success('تم الحفظ بنجاح');       // عمليات مهمة فقط
toast.error('حدث خطأ');               // دائماً عند فشل الـ API
toast.loading('جاري التحميل...');      // أثناء العمليات
toast('رسالة معلوماتية');

// لا تستخدم toast لكل GET request — فقط عند الأخطاء
```

---

## 2.6 أنماط Endpoints الشائعة

| Operation | Endpoint |
|-----------|----------|
| Login | `POST auth/login` |
| Logout | `DELETE auth/logout` |
| List | `GET items?page=1&per_page=15` |
| Get one | `GET items/{id}` |
| Create | `POST items` |
| Update | `PUT items/{id}` |
| Delete | `DELETE items/{id}` |
| Approve | `POST items/{id}/approve` |
| Reject | `POST items/{id}/reject` |

---

---

# 3. مكونات الـ UI

## نظام التصميم — القواعد الأساسية

| القاعدة | التفصيل |
|---------|---------|
| **اللون الأساسي** | `bg-primary` / `#CD973F` (ذهبي) |
| **اللون الداكن** | `bg-secondary` / `#132E4E` للعناوين والأزرار المميزة |
| **الأيقونات** | [Remix Icons](https://remixicon.com/) — `ri-xxx-line` / `ri-xxx-fill` |
| **الترجمة** | `t('key')` من `useLocale()` لكل النصوص |
| **الـ Modal** | لا تضيف زرار X — يُغلق بالضغط على الخلفية |

---

## 3.1 Button

```tsx
import Button from '@/app/components/Button';
```

| Prop | Type | Default |
|------|------|---------|
| `variant` | `primary \| secondary \| danger \| success \| warning \| outline \| dark` | `primary` |
| `size` | `sm \| md \| lg` | `md` |
| `icon` | `string` (Remix Icon class) | - |
| `loading` | `boolean` | `false` |
| `disabled` | `boolean` | `false` |
| `type` | `button \| submit \| reset` | `button` |

| Variant | اللون | الاستخدام |
|---------|-------|-----------|
| `primary` | ذهبي | حفظ، إضافة، تأكيد |
| `secondary` | رمادي | إلغاء، رجوع |
| `dark` | داكن | أزرار header |
| `danger` | أحمر فاتح | حذف، رفض |
| `success` | أخضر فاتح | قبول، تفعيل |
| `warning` | كهرماني | تعطيل، تنبيه |
| `outline` | حدود ذهبية | ثانوي بارز |

| Size | Padding | Font |
|------|---------|------|
| `sm` | `px-3 py-1` | `12px` |
| `md` | `px-4 py-2` | `13px` |
| `lg` | `px-6 py-2.5` | `14px` |

```tsx
<Button variant="primary" icon="ri-add-line">إضافة جديد</Button>
<Button variant="danger" loading={isDeleting}>حذف</Button>
<Button variant="success" size="sm">تفعيل</Button>
<Button variant="warning" disabled>تعطيل</Button>
<Button variant="secondary" onClick={() => setShowModal(false)}>إلغاء</Button>
```

---

## 3.2 Modal

```tsx
import Modal from '@/app/components/Modal';
```

| Prop | Type | Default |
|------|------|---------|
| `isOpen` | `boolean` | - |
| `onClose` | `() => void` | - |
| `size` | `sm \| md \| lg` | `md` |

| Size | Max Width | الاستخدام |
|------|-----------|-----------|
| `sm` | 384px | تأكيد حذف، رسائل نجاح |
| `md` | 448px | تغيير كلمة مرور |
| `lg` | 672px | نماذج إضافة/تعديل، تفاصيل |

**مميزات:**
- Backdrop fade + content scale-95→100 (300ms)
- ضغط على الخلفية → `onClose`
- قفل body scroll عند الفتح
- Unmount نظيف بعد الـ transition

```tsx
// Modal صغير — تأكيد حذف
<Modal isOpen={showDelete} onClose={() => setShowDelete(false)} size="sm">
  <div className="p-8 text-center">
    <div className="w-14 h-14 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
      <i className="ri-delete-bin-line text-2xl text-red-600"></i>
    </div>
    <h3 className="text-lg font-bold text-secondary mb-2">تأكيد الحذف</h3>
    <p className="text-[13px] text-gray-600 mb-6">هل أنت متأكد من الحذف؟</p>
    <div className="flex gap-3 justify-center">
      <Button variant="secondary" onClick={() => setShowDelete(false)}>إلغاء</Button>
      <Button variant="danger" onClick={handleDelete} loading={isDeleting}>حذف</Button>
    </div>
  </div>
</Modal>

// Modal كبير — نموذج إضافة
<Modal isOpen={showAdd} onClose={() => setShowAdd(false)} size="lg">
  <div className="p-6">
    <h3 className="text-2xl font-bold text-secondary mb-6">إضافة جديد</h3>
    {/* حقول النموذج */}
    <div className="flex gap-3 justify-end mt-6">
      <Button variant="secondary" onClick={() => setShowAdd(false)}>إلغاء</Button>
      <Button variant="primary" type="submit" loading={isSubmitting}>حفظ</Button>
    </div>
  </div>
</Modal>

// Modal نجاح — نمط موحد
<Modal isOpen={showSuccess} onClose={() => setShowSuccess(false)} size="sm">
  <div className="px-12 py-10 text-center">
    <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center mx-auto mb-6">
      <i className="ri-check-line text-2xl text-white"></i>
    </div>
    <img src="/images/logo.png" alt="Logo" className="h-16 mx-auto mb-6" />
    <h3 className="text-xl font-bold text-secondary">{successMessage}</h3>
  </div>
</Modal>
```

---

## 3.3 Loader

```tsx
import Loader from '@/app/components/Loader';
```

| Prop | Type | Default |
|------|------|---------|
| `size` | `sm \| md \| lg` | `md` |
| `message` | `string` | - |

```tsx
{loading ? (
  <div className="py-16"><Loader size="md" /></div>
) : (
  <Content />
)}
```

---

## 3.4 PageTransition

```tsx
import PageTransition from '@/app/components/PageTransition';

// في dashboard layout.tsx
<PageTransition>{children}</PageTransition>
```

انتقال `framer-motion`: دخول `opacity 0→1, y 20→0` — خروج `opacity 1→0, y 0→-20` — `0.3s easeInOut`

---

## 3.5 UI Form Components

```tsx
import {
  Input, Textarea,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  DatePicker, Checkbox, RadioGroup, RadioGroupItem, Label
} from '@/app/components/ui';
```

### Input
```tsx
<Input label="اسم الشركة" type="text" value={name} onChange={(e) => setName(e.target.value)} />
<Input label="البريد" type="email" error="البريد غير صالح" required />
<Input label="كلمة المرور" type="password" helperText="8 أحرف على الأقل" />
```

### Textarea
```tsx
<Textarea label="الوصف" rows={4} value={desc} onChange={(e) => setDesc(e.target.value)} />
```

### Select (Radix UI)
```tsx
<Select value={value} onValueChange={setValue}>
  <SelectTrigger label="النشاط الرئيسي">
    <SelectValue placeholder="اختر النشاط" />
  </SelectTrigger>
  <SelectContent>
    <SelectItem value="1" dir="rtl">خيار 1</SelectItem>
    <SelectItem value="2" dir="rtl">خيار 2</SelectItem>
  </SelectContent>
</Select>
```

### DatePicker
```tsx
// مع Date object
<DatePicker label="تاريخ الميلاد" date={date} onDateChange={setDate} />

// مع string (yyyy-MM-dd)
<DatePicker label="من تاريخ" date={dateStr} onDateStringChange={setDateStr} />
```

### Checkbox & RadioGroup
```tsx
<Checkbox label="أوافق على الشروط" checked={agreed} onCheckedChange={setAgreed} />

<RadioGroup label="نوع الحساب" value={type} onValueChange={setType}>
  <RadioGroupItem value="fixed" label="مبلغ ثابت" />
  <RadioGroupItem value="percentage" label="نسبة مئوية" />
</RadioGroup>
```

---

---

# 4. shadcn/ui — كود المكونات

## 4.1 `components/ui/label.tsx`

```typescript
"use client"
import * as React from "react"
import * as LabelPrimitive from "@radix-ui/react-label"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/app/lib/utils"

const labelVariants = cva(
  "text-[13px] font-bold text-gray-700 leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
)

const Label = React.forwardRef<
  React.ElementRef<typeof LabelPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof LabelPrimitive.Root> &
    VariantProps<typeof labelVariants> & { required?: boolean }
>(({ className, required, children, ...props }, ref) => (
  <LabelPrimitive.Root
    ref={ref}
    className={cn(labelVariants(), className, required && "after:content-['*'] after:mr-1 after:text-red-500")}
    {...props}
  >
    {children}
  </LabelPrimitive.Root>
))
Label.displayName = LabelPrimitive.Root.displayName
export { Label }
```

---

## 4.2 `components/ui/input.tsx`

```typescript
"use client"
import * as React from "react"
import { cn } from "@/app/lib/utils"

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string; error?: string; helperText?: string;
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, label, error, helperText, required, ...props }, ref) => {
    const id = React.useId()
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-[13px] font-bold text-gray-700 mb-2">
            {label}{required && <span className="text-red-500 mr-1">*</span>}
          </label>
        )}
        <input
          type={type} id={id} ref={ref} required={required}
          className={cn(
            "w-full px-4 py-2 border rounded-lg transition-colors",
            "focus:ring-2 focus:ring-primary focus:border-transparent",
            "disabled:bg-gray-50 disabled:cursor-not-allowed",
            error ? "border-red-500" : "border-gray-300", className
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        {helperText && !error && <p className="mt-1 text-xs text-gray-500">{helperText}</p>}
      </div>
    )
  }
)
Input.displayName = "Input"
export { Input }
```

---

## 4.3 `components/ui/textarea.tsx`

```typescript
"use client"
import * as React from "react"
import { cn } from "@/app/lib/utils"

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string; error?: string; helperText?: string;
}

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, label, error, helperText, required, ...props }, ref) => {
    const id = React.useId()
    return (
      <div className="w-full">
        {label && (
          <label htmlFor={id} className="block text-[13px] font-bold text-gray-700 mb-2">
            {label}{required && <span className="text-red-500 mr-1">*</span>}
          </label>
        )}
        <textarea
          id={id} ref={ref} required={required}
          className={cn(
            "w-full px-4 py-2 border rounded-lg transition-colors resize-none",
            "focus:ring-2 focus:ring-primary focus:border-transparent",
            "disabled:bg-gray-50 disabled:cursor-not-allowed",
            error ? "border-red-500" : "border-gray-300", className
          )}
          {...props}
        />
        {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
        {helperText && !error && <p className="mt-1 text-xs text-gray-500">{helperText}</p>}
      </div>
    )
  }
)
Textarea.displayName = "Textarea"
export { Textarea }
```

---

## 4.4 `components/ui/select.tsx`

```typescript
"use client"
import * as React from "react"
import * as SelectPrimitive from "@radix-ui/react-select"
import { Check, ChevronDown } from "lucide-react"
import { cn } from "@/app/lib/utils"

const Select = SelectPrimitive.Root
const SelectGroup = SelectPrimitive.Group
const SelectValue = SelectPrimitive.Value

const SelectTrigger = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger> & { label?: string; error?: string }
>(({ className, children, label, error, ...props }, ref) => (
  <div className="w-full">
    {label && <label className="block text-[13px] font-bold text-gray-700 mb-2">{label}</label>}
    <SelectPrimitive.Trigger
      ref={ref}
      className={cn(
        "flex h-10 w-full items-center justify-between rounded-lg border px-4 py-2 text-[13px]",
        "focus:ring-2 focus:ring-primary focus:border-transparent",
        "disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1",
        error ? "border-red-500" : "border-gray-300", className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild><ChevronDown className="h-4 w-4 opacity-50" /></SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
    {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
  </div>
))
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName

const SelectContent = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(({ className, children, position = "popper", ...props }, ref) => (
  <SelectPrimitive.Portal>
    <SelectPrimitive.Content
      ref={ref} position={position}
      className={cn(
        "relative z-50 max-h-96 min-w-[8rem] overflow-hidden rounded-lg border border-gray-200 bg-white shadow-md",
        "data-[state=open]:animate-in data-[state=closed]:animate-out",
        "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
        position === "popper" && "data-[side=bottom]:translate-y-1",
        className
      )}
      {...props}
    >
      <SelectPrimitive.Viewport className={cn("p-1", position === "popper" && "h-[var(--radix-select-trigger-height)] w-full min-w-[var(--radix-select-trigger-width)]")}>
        {children}
      </SelectPrimitive.Viewport>
    </SelectPrimitive.Content>
  </SelectPrimitive.Portal>
))
SelectContent.displayName = SelectPrimitive.Content.displayName

const SelectItem = React.forwardRef<
  React.ElementRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => (
  <SelectPrimitive.Item
    ref={ref}
    className={cn(
      "relative flex w-full cursor-pointer select-none items-center rounded-md py-2 pr-8 pl-2 text-[13px] outline-none",
      "focus:bg-gray-100 data-[disabled]:pointer-events-none data-[disabled]:opacity-50", className
    )}
    {...props}
  >
    <span className="absolute right-2 flex h-3.5 w-3.5 items-center justify-center">
      <SelectPrimitive.ItemIndicator><Check className="h-4 w-4 text-primary" /></SelectPrimitive.ItemIndicator>
    </span>
    <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
  </SelectPrimitive.Item>
))
SelectItem.displayName = SelectPrimitive.Item.displayName

export { Select, SelectGroup, SelectValue, SelectTrigger, SelectContent, SelectItem }
```

---

## 4.5 `components/ui/checkbox.tsx`

```typescript
"use client"
import * as React from "react"
import * as CheckboxPrimitive from "@radix-ui/react-checkbox"
import { Check } from "lucide-react"
import { cn } from "@/app/lib/utils"

export interface CheckboxProps extends React.ComponentPropsWithoutRef<typeof CheckboxPrimitive.Root> {
  label?: string;
}

const Checkbox = React.forwardRef<React.ElementRef<typeof CheckboxPrimitive.Root>, CheckboxProps>(
  ({ className, label, id, ...props }, ref) => {
    const generatedId = React.useId()
    const checkboxId = id || generatedId
    return (
      <div className="flex items-center gap-2">
        <CheckboxPrimitive.Root
          ref={ref} id={checkboxId}
          className={cn(
            "peer h-5 w-5 shrink-0 rounded border border-gray-300",
            "focus:ring-2 focus:ring-primary focus:ring-offset-2",
            "disabled:cursor-not-allowed disabled:opacity-50",
            "data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=checked]:text-white",
            className
          )}
          {...props}
        >
          <CheckboxPrimitive.Indicator className="flex items-center justify-center text-current">
            <Check className="h-4 w-4" />
          </CheckboxPrimitive.Indicator>
        </CheckboxPrimitive.Root>
        {label && (
          <label htmlFor={checkboxId} className="text-[13px] font-medium text-gray-700 cursor-pointer select-none">
            {label}
          </label>
        )}
      </div>
    )
  }
)
Checkbox.displayName = CheckboxPrimitive.Root.displayName
export { Checkbox }
```

---

## 4.6 `components/ui/radio-group.tsx`

```typescript
"use client"
import * as React from "react"
import * as RadioGroupPrimitive from "@radix-ui/react-radio-group"
import { Circle } from "lucide-react"
import { cn } from "@/app/lib/utils"

const RadioGroup = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Root>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Root> & { label?: string }
>(({ className, label, ...props }, ref) => (
  <div className="w-full">
    {label && <label className="block text-[13px] font-bold text-gray-700 mb-2">{label}</label>}
    <RadioGroupPrimitive.Root ref={ref} className={cn("grid gap-2", className)} {...props} />
  </div>
))
RadioGroup.displayName = RadioGroupPrimitive.Root.displayName

const RadioGroupItem = React.forwardRef<
  React.ElementRef<typeof RadioGroupPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof RadioGroupPrimitive.Item> & { label?: string }
>(({ className, label, id, ...props }, ref) => {
  const generatedId = React.useId()
  const radioId = id || generatedId
  return (
    <div className="flex items-center gap-2">
      <RadioGroupPrimitive.Item
        ref={ref} id={radioId}
        className={cn(
          "aspect-square h-5 w-5 rounded-full border border-gray-300",
          "focus:ring-2 focus:ring-primary focus:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-50 data-[state=checked]:border-primary",
          className
        )}
        {...props}
      >
        <RadioGroupPrimitive.Indicator className="flex items-center justify-center">
          <Circle className="h-3 w-3 fill-primary text-primary" />
        </RadioGroupPrimitive.Indicator>
      </RadioGroupPrimitive.Item>
      {label && (
        <label htmlFor={radioId} className="text-[13px] font-medium text-gray-700 cursor-pointer select-none">
          {label}
        </label>
      )}
    </div>
  )
})
RadioGroupItem.displayName = RadioGroupPrimitive.Item.displayName
export { RadioGroup, RadioGroupItem }
```

---

## 4.7 `components/ui/popover.tsx`

```typescript
"use client"
import * as React from "react"
import * as PopoverPrimitive from "@radix-ui/react-popover"
import { cn } from "@/app/lib/utils"

const Popover = PopoverPrimitive.Root
const PopoverTrigger = PopoverPrimitive.Trigger

const PopoverContent = React.forwardRef<
  React.ElementRef<typeof PopoverPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof PopoverPrimitive.Content>
>(({ className, align = "center", sideOffset = 4, ...props }, ref) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      ref={ref} align={align} sideOffset={sideOffset}
      className={cn(
        "z-50 w-72 rounded-lg border border-gray-200 bg-white p-4 shadow-md outline-none",
        "data-[state=open]:animate-in data-[state=closed]:animate-out",
        "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
        className
      )}
      {...props}
    />
  </PopoverPrimitive.Portal>
))
PopoverContent.displayName = PopoverPrimitive.Content.displayName
export { Popover, PopoverTrigger, PopoverContent }
```

---

## 4.8 `components/ui/calendar.tsx`

```typescript
"use client"
import * as React from "react"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { DayPicker, ChevronProps } from "react-day-picker"
import { ar } from "date-fns/locale"
import { cn } from "@/app/lib/utils"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

function Calendar({ className, classNames, showOutsideDays = true, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={ar} dir="rtl" showOutsideDays={showOutsideDays}
      className={cn("p-3", className)}
      classNames={{
        months: "flex flex-col sm:flex-row gap-2",
        month: "flex flex-col gap-4",
        month_caption: "flex justify-center pt-1 relative items-center",
        caption_label: "text-[13px] font-medium text-gray-700",
        button_previous: cn("h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 absolute right-1"),
        button_next: cn("h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100 absolute left-1"),
        month_grid: "w-full border-collapse",
        weekdays: "flex",
        weekday: "text-gray-500 rounded-md w-9 font-normal text-[12px]",
        week: "flex w-full mt-2",
        day: cn("h-9 w-9 p-0 font-normal", "hover:bg-gray-100 rounded-md"),
        selected: "bg-primary text-white hover:bg-primary-hover",
        today: "bg-gray-100 text-gray-900",
        outside: "text-gray-400 opacity-50",
        disabled: "text-gray-400 opacity-50",
        ...classNames,
      }}
      components={{
        Chevron: ({ orientation }: ChevronProps) => {
          const Icon = orientation === "left" ? ChevronLeft : ChevronRight
          return <Icon className="h-4 w-4" />
        },
      }}
      {...props}
    />
  )
}
Calendar.displayName = "Calendar"
export { Calendar }
```

---

## 4.9 `components/ui/date-picker.tsx`

```typescript
"use client"
import * as React from "react"
import { format, parse } from "date-fns"
import { ar } from "date-fns/locale"
import { Calendar as CalendarIcon } from "lucide-react"
import { cn } from "@/app/lib/utils"
import Button from "@/app/components/Button"
import { Calendar } from "@/app/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/app/components/ui/popover"

export interface DatePickerProps {
  date?: Date | string; onDateChange?: (date: Date | undefined) => void;
  onDateStringChange?: (dateString: string) => void;
  label?: string; placeholder?: string; error?: string; disabled?: boolean; className?: string;
}

export function DatePicker({ date, onDateChange, onDateStringChange, label, placeholder = "اختر التاريخ", error, disabled, className }: DatePickerProps) {
  const dateObject = typeof date === 'string' && date
    ? parse(date, 'yyyy-MM-dd', new Date())
    : date as Date | undefined

  const handleDateChange = (newDate: Date | undefined) => {
    onDateChange?.(newDate)
    if (newDate && onDateStringChange) onDateStringChange(format(newDate, 'yyyy-MM-dd'))
  }

  return (
    <div className={cn("w-full", className)}>
      {label && <label className="block text-[13px] font-bold text-gray-700 mb-2">{label}</label>}
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            className={cn("w-full justify-start text-right font-normal", !date && "text-gray-400", error && "border-red-500")}
            disabled={disabled}
          >
            <CalendarIcon className="ml-2 h-4 w-4" />
            {dateObject ? format(dateObject, "PPP", { locale: ar }) : placeholder}
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-auto p-0" align="start">
          <Calendar mode="single" selected={dateObject} onSelect={handleDateChange} initialFocus />
        </PopoverContent>
      </Popover>
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  )
}
```

---

## 4.10 `components/ui/index.ts`

```typescript
export { Input } from "./input"
export { Textarea } from "./textarea"
export { Label } from "./label"
export { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./select"
export { Checkbox } from "./checkbox"
export { RadioGroup, RadioGroupItem } from "./radio-group"
export { DatePicker } from "./date-picker"
export { Calendar } from "./calendar"
export { Popover, PopoverContent, PopoverTrigger } from "./popover"
```

---

## 4.11 هيكل ملفات المكونات

```
app/
├── lib/
│   └── utils.ts           ← cn() helper
└── components/
    ├── Button.tsx
    ├── Modal.tsx
    ├── Loader.tsx
    ├── PageTransition.tsx
    └── ui/
        ├── index.ts
        ├── input.tsx
        ├── textarea.tsx
        ├── select.tsx
        ├── checkbox.tsx
        ├── radio-group.tsx
        ├── date-picker.tsx
        ├── calendar.tsx
        ├── popover.tsx
        └── label.tsx
```

---

---

# 5. اختبار الميزات

## 5.1 اختبار اللغة والاتجاه

- اختبر **العربية (RTL)** — اللغة الافتراضية
- اختبر **الإنجليزية (LTR)** — بدّل اللغة وتحقق
- كل النصوص تستخدم `t()` — لا نصوص مكتوبة بشكل ثابت
- التخطيط لا ينكسر في الاتجاهين
- **أي نص ثابت** → انقله فوراً لـ `locales/ar.json` و `locales/en.json`

## 5.2 اختبار الاستجابة

- موبايل (< 768px)
- تابلت (768px - 1024px)
- ديسكتوب (> 1024px)
- السايدبار يتصرف صح على الموبايل

## 5.3 اختبار الحالات

| الحالة | ما يجب التحقق منه |
|--------|-------------------|
| **Loading** | Spinner يظهر أثناء جلب البيانات |
| **Error** | رسالة خطأ واضحة عند فشل الـ API |
| **Empty** | رسالة "لا توجد بيانات" عند مصفوفة فارغة |
| **Success** | البيانات تُعرض صح |

## 5.4 اختبار النماذج

- **Validation**: حقول فارغة، صيغ غير صحيحة
- **Submit**: الزر يُعطّل أثناء الإرسال + loading
- **Success**: Modal/toast يظهر بعد النجاح
- **Error**: رسالة الخطأ تُعرض

## 5.5 اختبار الـ API

- الـ endpoint الصح يُستدعى
- الـ token يُرسل في الـ header
- `res.key === 'success'` يُتحقق منه
- أخطاء الـ API تُعالج

## 5.6 اختبار الـ UI

- الألوان من Tailwind classes (`bg-primary`, `text-primary`)
- الأيقونات من RemixIcon
- الـ Modal يُغلق بالضغط على الخلفية
- Hover states والـ transitions تعمل

## Checklist الاختبار

- [ ] Arabic (RTL) ✓
- [ ] English (LTR) ✓
- [ ] Mobile responsive ✓
- [ ] Loading state ✓
- [ ] Error state ✓
- [ ] Empty state ✓
- [ ] Form validation ✓
- [ ] API integration ✓
- [ ] No console errors ✓
- [ ] Colors من Tailwind classes ✓

---

---

# 6. أدوات قابلة للنقل

## ترتيب النقل لمشروع جديد

| الخطوة | الملف | ما يحتاج تعديل |
|--------|-------|----------------|
| 1 | `lib/config.ts` | الـ API URL |
| 2 | `lib/api-client.ts` | لا شيء |
| 3 | `lib/firebase.ts` | firebaseConfig + VAPID_KEY |
| 4 | `public/firebase-messaging-sw.js` | نفس firebaseConfig |
| 5 | `hooks/useApi.ts` | لا شيء |
| 6 | `hooks/usePageTitle.ts` | APP_NAME + routes |
| 7 | `hooks/useFCMForeground.ts` | لا شيء |
| 8 | `lib/utils.ts` | لا شيء |
| 9 | `app/components/` (كل المجلد) | لا شيء |
| 10 | `tailwind.config.js` | primary/secondary colors |
| 11 | `.env.local` | NEXT_PUBLIC_API_BASE_URL |

## ملاحظات مهمة

- عند login ناجح: `localStorage.setItem('token', token)` + `localStorage.setItem('user', JSON.stringify(user))`
- عند logout: `localStorage.removeItem('token')` + `localStorage.removeItem('user')`
- يمكن تغيير key الـ token بتمرير `tokenStorageKey` في الـ options
- `getFCMToken()` تُرجع `'web-device'` كـ fallback بدلاً من exception
- جميع مكونات الـ UI تدعم RTL بشكل افتراضي
- `dir="rtl"` في الـ root `<html>` مطلوب للـ RTL الكامل
