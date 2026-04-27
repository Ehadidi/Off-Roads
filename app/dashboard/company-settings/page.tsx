'use client';

import { useEffect, useState } from 'react';
import { useLocale } from '@/app/contexts/LocaleContext';
import { api } from '@/lib/api-client';
import Button from '@/app/components/Button';
import { Input } from '@/app/components/ui';
import toast from 'react-hot-toast';
import Modal from '@/app/components/Modal';


type ProfileLikeData = Record<string, unknown>;

interface ProviderProfileResponse {
  key?: string;
  data?: ProfileLikeData;
}

const getFirstString = (...values: unknown[]) => {
  const matched = values.find((value) => typeof value === 'string' || typeof value === 'number');
  return matched === undefined || matched === null ? undefined : String(matched);
};

const normalizePhoneForInput = (value: string) => {
  const digitsOnly = value.replace(/[^\d]/g, '');
  if (digitsOnly.startsWith('966')) {
    return digitsOnly.slice(3);
  }
  return digitsOnly;
};

export default function CompanySettings() {
  const { t, dir } = useLocale();

  const [phone, setPhone] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [email, setEmail] = useState('');
  const [managerName, setManagerName] = useState('');
  const [taxNumber, setTaxNumber] = useState('');
  const [commercialRegister, setCommercialRegister] = useState('');
  const [countryCode, setCountryCode] = useState('966');
  const [saving, setSaving] = useState(false);

  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [showSuccessModal, setShowSuccessModal] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [changingPassword, setChangingPassword] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    document.title = `OFF ROADS | ${t('companySettings.pageTitle')}`;
  }, [t]);

  useEffect(() => {
    let cancelled = false;

    const setFormValues = (profileData: ProfileLikeData) => {
      const profilePhone = getFirstString(profileData.phone, profileData.full_phone, profileData.mobile, profileData.phone_number);
      const profileCompanyName = getFirstString(profileData.name, profileData.company_name, profileData.companyName);
      const profileEmail = getFirstString(profileData.email);
      const profileManagerName = getFirstString(profileData.responsible_name, profileData.manager_name, profileData.managerName);
      const profileTaxNumber = getFirstString(profileData.tax_number, profileData.taxNumber);
      const profileCommercialRegister = getFirstString(
        profileData.commercial_registration_number,
        profileData.commercial_register,
        profileData.commercialRegister
      );
      const profileCountryCode = getFirstString(profileData.country_code);

      setPhone(profilePhone ? normalizePhoneForInput(profilePhone) : '');
      setCompanyName(profileCompanyName || '');
      setEmail(profileEmail || '');
      setManagerName(profileManagerName || '');
      setTaxNumber(profileTaxNumber || '');
      setCommercialRegister(profileCommercialRegister || '');
      setCountryCode(profileCountryCode || '966');
    };

    const loadProfile = async () => {
      try {
        const res = await api.get<ProviderProfileResponse>('provider/profile');
        if (cancelled || !res?.data) return;

        setFormValues(res.data);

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
            setFormValues(storedUser);
          }
        } catch {
          // Ignore invalid stored user payload and keep the form empty.
        }
      }
    };

    loadProfile();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleSaveContact = async () => {
    setSaving(true);
    try {
      const payload = {
        name: companyName,
        responsible_name: managerName,
        email,
        commercial_registration_number: commercialRegister,
        tax_number: taxNumber,
        phone: normalizePhoneForInput(phone),
        country_code: countryCode || '966',
      };
      await api.patch('provider/profile/update', payload);
      if (typeof window !== 'undefined') {
        try {
          const storedUserRaw = localStorage.getItem('user');
          const storedUser = storedUserRaw ? (JSON.parse(storedUserRaw) as ProfileLikeData) : {};
          const nextUser = {
            ...storedUser,
            phone: normalizePhoneForInput(phone),
            full_phone: phone ? `+${countryCode || '966'}${normalizePhoneForInput(phone)}` : '',
            country_code: countryCode || '966',
            name: companyName,
            email,
            responsible_name: managerName,
            tax_number: taxNumber,
            commercial_registration_number: commercialRegister,
          };
          localStorage.setItem('user', JSON.stringify(nextUser));
        } catch {
          // Ignore persistence errors; API data is already saved.
        }
      }
      setSuccessMessage(t('companySettings.saveSuccess'));
      setShowSuccessModal(true);
    } catch {
      toast.error(t('errors.fetchFailed'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword !== confirmPassword) {
      toast.error(t('companySettings.passwordMismatch'));
      return;
    }
    setChangingPassword(true);
    try {
      const payload = {
        current_password: currentPassword,
        password: newPassword,
        password_confirmation: confirmPassword,
      };
      await api.post('provider/change-password', payload);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowPasswordModal(false);
      setSuccessMessage(t('companySettings.passwordChanged'));
      setShowSuccessModal(true);
    } catch {
      toast.error(t('errors.fetchFailed'));
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-secondary mb-2">{t('companySettings.pageTitle')}</h1>
        <p className="text-gray-600">{t('companySettings.pageSubtitle')}</p>
      </div>

      <div className="bg-white rounded-lg shadow-md overflow-hidden">
        <div className="flex gap-2 p-4 border-b border-gray-100">
          <Button
            variant="primary"
            onClick={() => {}}
          >
            {t('companySettings.tabContact')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setShowPasswordModal(true)}
          >
            {t('companySettings.tabPassword')}
          </Button>
        </div>

        <div className="p-8">
          <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">{t('companySettings.phone')}</label>
                  <div className="flex items-center h-[50px] bg-gray-50 border border-gray-50 rounded-full overflow-hidden px-4" dir="ltr">
                    <span className="text-[13px] text-gray-600 flex items-center gap-1 border-r border-gray-300 pr-3 mr-2 shrink-0">
                      SA +966
                    </span>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={t('companySettings.phonePlaceholder')}
                      dir={dir}
                      className="flex-1 px-3 text-[13px] outline-none bg-transparent h-full"
                    />
                  </div>
                </div>
                <Input
                  className='text-[13px] h-[50px] bg-gray-50 border-gray-50 rounded-full'
                  label={t('companySettings.companyName')}
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder={t('companySettings.companyNamePlaceholder')}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  className='text-[13px] h-[50px] bg-gray-50 border-gray-50 rounded-full'
                  label={t('companySettings.email')}
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('companySettings.emailPlaceholder')}
                />
                <Input
                  className='text-[13px] h-[50px] bg-gray-50 border-gray-50 rounded-full'
                  label={t('companySettings.managerName')}
                  type="text"
                  value={managerName}
                  onChange={(e) => setManagerName(e.target.value)}
                  placeholder={t('companySettings.managerNamePlaceholder')}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Input
                  className='text-[13px] h-[50px] bg-gray-50 border-gray-50 rounded-full'
                  label={t('companySettings.commercialRegister')}
                  type="text"
                  value={commercialRegister}
                  onChange={(e) => setCommercialRegister(e.target.value)}
                  placeholder={t('companySettings.commercialRegisterPlaceholder')}
                />
                <Input
                  className='text-[13px] h-[50px] bg-gray-50 border-gray-50 rounded-full'
                  label={t('companySettings.taxNumber')}
                  type="text"
                  value={taxNumber}
                  onChange={(e) => setTaxNumber(e.target.value)}
                  placeholder={t('companySettings.taxNumberPlaceholder')}
                />
              </div>

              <div className="flex justify-center pt-4">
                <Button
                  variant="primary"
                  size="lg"
                  onClick={handleSaveContact}
                  disabled={saving}
                  loading={saving}
                >
                  {t('companySettings.confirm')}
                </Button>
              </div>
          </div>

        </div>
      </div>
      <Modal isOpen={showPasswordModal} onClose={() => setShowPasswordModal(false)} size="md">
          <div className="p-8">
            <h2 className="text-xl font-bold text-secondary text-center mb-6">{t('companySettings.tabPassword')}</h2>

            <div className="space-y-5">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 text-right">{t('companySettings.currentPassword')}</label>
                <div className="flex items-center h-[50px] bg-gray-50 border border-gray-200 rounded-full px-4 gap-2" dir="ltr">
                  <button type="button" onClick={() => setShowCurrent(!showCurrent)} className="text-gray-400 hover:text-gray-600 shrink-0">
                    <i className={`${showCurrent ? 'ri-eye-off-line' : 'ri-eye-line'} text-lg`}></i>
                  </button>
                  <input
                    type={showCurrent ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="••••••••"
                    dir={dir}
                    className="flex-1 text-[13px] outline-none bg-transparent h-full text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 text-right">{t('companySettings.newPassword')}</label>
                <div className="flex items-center h-[50px] bg-gray-50 border border-gray-200 rounded-full px-4 gap-2" dir="ltr">
                  <button type="button" onClick={() => setShowNew(!showNew)} className="text-gray-400 hover:text-gray-600 shrink-0">
                    <i className={`${showNew ? 'ri-eye-off-line' : 'ri-eye-line'} text-lg`}></i>
                  </button>
                  <input
                    type={showNew ? 'text' : 'password'}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="••••••••"
                    dir={dir}
                    className="flex-1 text-[13px] outline-none bg-transparent h-full text-right"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 text-right">{t('companySettings.confirmPassword')}</label>
                <div className="flex items-center h-[50px] bg-gray-50 border border-gray-200 rounded-full px-4 gap-2" dir="ltr">
                  <button type="button" onClick={() => setShowConfirm(!showConfirm)} className="text-gray-400 hover:text-gray-600 shrink-0">
                    <i className={`${showConfirm ? 'ri-eye-off-line' : 'ri-eye-line'} text-lg`}></i>
                  </button>
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="••••••••"
                    dir={dir}
                    className="flex-1 text-[13px] outline-none bg-transparent h-full text-right"
                  />
                </div>
              </div>
            </div>

            <button
              onClick={handleChangePassword}
              disabled={changingPassword}
              className="mt-8 w-full h-[52px] bg-primary hover:bg-primary-hover text-white font-bold text-[15px] rounded-xl transition-colors disabled:opacity-60"
            >
              {changingPassword ? '...' : t('companySettings.confirm')}
            </button>
          </div>
      </Modal>
      <Modal isOpen={showSuccessModal} onClose={() => setShowSuccessModal(false)} size="sm">
          <div className="p-10 flex flex-col items-center gap-4">
            <div className="w-14 h-14 bg-secondary rounded-full flex items-center justify-center">
              <i className="ri-check-line text-3xl text-white w-8 h-8 flex items-center justify-center"></i>
            </div>
            <img src="/images/logo.png" alt="OFF ROADS" className="h-14 object-contain" />
            <p className="text-xl font-bold text-secondary text-center">{successMessage}</p>
          </div>
      </Modal>
    </div>
  );
}
