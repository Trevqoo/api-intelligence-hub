import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { NextIntlClientProvider } from 'next-intl';
import { getLocale, getMessages } from 'next-intl/server';
import { ThemeProvider } from '@/components/providers/ThemeProvider';
import { ToastProvider } from '@/components/providers/ToastProvider';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || process.env.URL || 'http://127.0.0.1:3090'
  ),
  title: {
    default: 'API Intelligence Hub — Enterprise API Observability & Seller Intelligence',
    template: '%s · API Intelligence Hub',
  },
  description:
    'Transform complex API activity into clear intelligence. Monitor integrations, understand customer usage, detect anomalies, and simulate API policies from one platform.',
  icons: {
    icon: [
      { url: '/brand/favicon.svg', type: 'image/svg+xml' },
      { url: '/brand/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
      { url: '/brand/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
    ],
    apple: [{ url: '/brand/app-icon-192.png', sizes: '192x192', type: 'image/png' }],
  },
  openGraph: {
    title: 'API Intelligence Hub',
    description: 'Understand Every API Interaction. Act With Confidence.',
    images: [{ url: '/brand/og-image.png', width: 1200, height: 630, alt: 'API Intelligence Hub' }],
    type: 'website',
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale();
  const messages = await getMessages();

  return (
    <html lang={locale} className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-[var(--surface-bg)] font-sans text-[var(--text-primary)] antialiased">
        <NextIntlClientProvider locale={locale} messages={messages}>
          <ThemeProvider>
            <ToastProvider>{children}</ToastProvider>
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
