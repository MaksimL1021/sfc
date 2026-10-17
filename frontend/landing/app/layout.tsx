import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import localFont from 'next/font/local';

import { Header } from '@/components/layout/Header';
import { SiteFooter } from '@/components/layout/SiteFooter';
import { AuthProvider } from '@/lib/auth';

import './globals.css';

const inter = Inter({
  subsets: ['latin', 'cyrillic'],
  variable: '--font-inter',
  display: 'swap',
});

// Знаки логики (¬ ∧ ∨ ≡ ∈ и стрелки) из Noto Sans Math: в Inter ∧ ∨ ≡ ∈ нет вовсе,
// и браузер брал их из системного шрифта, разного на каждом устройстве и мельче букв.
// Файл урезан до этих девяти знаков (3 КБ), unicode-range не пускает шрифт на
// остальной текст. Подключается только в условиях задач и формулах (`--font-logic`
// в .condText и .tex), UI-стрелки «← К номеру» остаются в Inter.
// size-adjust подтягивает знак к росту букв Inter, ascent/descent-override держат
// высоту строки: свои метрики у Noto Sans Math выше, и строка с ∧ распиралась бы.
const logic = localFont({
  src: './fonts/logic-ops.woff2',
  variable: '--font-logic',
  display: 'swap',
  adjustFontFallback: false,
  declarations: [
    {
      prop: 'unicode-range',
      value: 'U+00AC, U+2190, U+2192, U+2194, U+21D2, U+2208, U+2227, U+2228, U+2261',
    },
    { prop: 'size-adjust', value: '112%' },
    { prop: 'ascent-override', value: '86%' },
    { prop: 'descent-override', value: '22%' },
  ],
});

export const metadata: Metadata = {
  title: 'SFC, подготовка к ЕГЭ по информатике',
  description: 'Авторские курсы для подготовки к ЕГЭ по информатике. Понимание вместо зубрёжки.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${inter.variable} ${logic.variable}`}>
      <body>
        <AuthProvider>
          <Header />
          <main>{children}</main>
          <SiteFooter />
        </AuthProvider>
      </body>
    </html>
  );
}
