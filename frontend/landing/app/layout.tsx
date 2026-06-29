import type { Metadata } from 'next';
import { Inter } from 'next/font/google';

import { Footer } from '@/components/layout/Footer';
import { Header } from '@/components/layout/Header';
import { StateToggle } from '@/components/dev/StateToggle';
import { AuthProvider } from '@/lib/auth';

import './globals.css';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'SFC — подготовка к ЕГЭ по информатике',
  description:
    'Авторские курсы для подготовки к ЕГЭ по информатике. Понимание вместо зубрёжки.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={inter.variable}>
      <body>
        <AuthProvider>
          <Header />
          <main>{children}</main>
          <Footer />
          <StateToggle />
        </AuthProvider>
      </body>
    </html>
  );
}
