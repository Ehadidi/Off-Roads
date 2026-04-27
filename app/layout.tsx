import type { Metadata } from "next";
import localFont from 'next/font/local';
import "./globals.css";
import { AuthProvider } from './contexts/AuthContext';
import { LocaleProvider } from './contexts/LocaleContext';
import { Toaster } from 'react-hot-toast';

const expoArabic = localFont({
  src: [
    {
      path: '../public/fonts/Expo Arabic Light/Expo Arabic Light.ttf',
      weight: '300',
      style: 'normal',
    },
    {
      path: '../public/fonts/Expo Arabic Book/Expo Arabic Book.ttf',
      weight: '400',
      style: 'normal',
    },
    {
      path: '../public/fonts/Expo Arabic Medium/Expo Arabic Medium.ttf',
      weight: '500',
      style: 'normal',
    },
    {
      path: '../public/fonts/Expo Arabic Bold/Expo Arabic Bold.ttf',
      weight: '700',
      style: 'normal',
    },
  ],
  display: 'swap',
  variable: '--font-expo-arabic',
});

export const metadata: Metadata = {
  title: "OFF ROADS - Insurance Dashboard",
  description: "لوحة تحكم التأمين - OFF ROADS",
  icons: {
    icon: '/images/logo.ico',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning={true}>
      <body
        className={`${expoArabic.variable} font-sans antialiased`}
      >
        <AuthProvider>
          <LocaleProvider>
            <Toaster position="top-center" reverseOrder={false} />
            {children}
          </LocaleProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
