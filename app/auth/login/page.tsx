'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/app/contexts/AuthContext';
import { useApi } from '@/hooks/useApi';
import { useLocale } from '@/app/contexts/LocaleContext';
import toast from 'react-hot-toast';
import Button from '@/app/components/Button';
import { Input } from '@/app/components/ui';
import { getFCMToken } from '@/lib/firebase';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const { api } = useApi();
  const { t } = useLocale();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    document.title = `OFF ROADS | ${t('pageTitles.login')}`;
  }, [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const deviceId = await getFCMToken();

      const formData = new FormData();
      formData.append('email', email);
      formData.append('password', password);
      console.log('Device ID:', deviceId);
      
      formData.append('device_id', deviceId);

      const res = await api.post<{ key: string; msg?: string; data?: { token: string; user?: any } }>('provider/login', formData);

      if (res.key === 'success' && res.data?.token) {
        toast.success(t('auth.loginSuccess'));
        login(res.data.user || { id: 1, name: email, email: email }, res.data.token, deviceId);
        router.push('/dashboard');
      } else {
        toast.error(res.msg || t('auth.loginError'));
      }
    } catch (err: any) {
      toast.error(err.message || t('auth.loginErrorGeneric'));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-secondary flex items-center justify-center p-4" dir="rtl">
      <div className="bg-white rounded-3xl shadow-2xl p-8 w-full max-w-sm">
        <div className="flex justify-center mb-8">
          <Image 
            src="https://static.readdy.ai/image/bdf2ab49f6243fb2a29b7dab4b761c4e/edcac6da3231d189f2bd3114e5d2d35d.png"
            alt="OFF ROADS Logo"
            width={100}
            height={40}
            className="object-contain"
          />
        </div>

        <div className="text-center mb-8">
          <h1 className="text-xl font-bold text-secondary mb-2">{t('auth.login')}</h1>
          <p className="text-gray-600 text-sm">{t('auth.welcome')}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('auth.email')}
            </label>
            <div className="relative">
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t('auth.emailPlaceholder')}
                required
                className="rounded-full pr-12"
              />
              <div className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400">
                <i className="ri-mail-line text-lg"></i>
              </div>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              {t('auth.password')}
            </label>
            <div className="relative">
              <Input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                required
                className="rounded-full pr-12"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                <i className={`${showPassword ? 'ri-eye-line' : 'ri-lock-line'} text-lg`}></i>
              </button>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isLoading}
            className="w-full bg-gradient-to-r from-primary to-primary-hover"
          >
            {isLoading ? (
              <div className="flex items-center justify-center gap-2">
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                <span>{t('common.loading')}</span>
              </div>
            ) : (
              t('auth.login')
            )}
          </Button>
        </form>

        <div className="mt-8 text-center text-xs text-gray-500">
          <p>{t('auth.copyright')}</p>
        </div>
      </div>
    </div>
  );
}
