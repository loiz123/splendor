import type { Metadata } from 'next';
import { Be_Vietnam_Pro, JetBrains_Mono } from 'next/font/google';
import '../globals.css';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { routing } from '@/i18n/routing';
import { Toaster } from 'react-hot-toast';
import { Analytics } from '@vercel/analytics/next';
import { ThemeProvider } from '@/providers/ThemeProvider';

const viSans = Be_Vietnam_Pro({
  variable: '--font-vi-sans',
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '500', '600', '700', '800', '900'],
});

const viMono = JetBrains_Mono({
  variable: '--font-vi-mono',
  subsets: ['vietnamese', 'latin'],
  weight: ['400', '600', '700'],
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://splendor.k1nz.top';

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'Metadata' });

  const alternateLanguages: Record<string, string> = {};
  for (const loc of routing.locales) {
    alternateLanguages[loc] = `${SITE_URL}/${loc}`;
  }

  return {
    title: {
      default: t('title'),
      template: `%s | ${t('title')}`,
    },
    description: t('description'),
    keywords: t('keywords'),
    metadataBase: new URL(SITE_URL),
    alternates: {
      canonical: `${SITE_URL}/${locale}`,
      languages: alternateLanguages,
    },
    openGraph: {
      title: t('ogTitle'),
      description: t('ogDescription'),
      url: `${SITE_URL}/${locale}`,
      siteName: locale === 'zh' ? '璀璨宝石 Splendor Online' : 'Splendor Online',
      locale: locale === 'vi' ? 'vi_VN' : locale === 'zh' ? 'zh_CN' : 'en_US',
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: t('ogTitle'),
      description: t('ogDescription'),
    },
    robots: {
      index: true,
      follow: true,
      googleBot: {
        index: true,
        follow: true,
        'max-video-preview': -1,
        'max-image-preview': 'large',
        'max-snippet': -1,
      },
    },
    other: {
      'msvalidate.01': 'C93DBE239EF6A1E5E47567D2D24A0A83',
      'mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-capable': 'yes',
      'apple-mobile-web-app-status-bar-style': 'default',
      'apple-mobile-web-app-title': locale === 'zh' ? '璀璨宝石' : 'Splendor',
    },
    icons: {
      icon: '/icon.svg',
      apple: '/icon.svg',
    },
  };
}

export default async function RootLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!routing.locales.includes(locale as any)) {
    notFound();
  }

  const messages = await getMessages();
  const t = await getTranslations({ locale, namespace: 'Metadata' });

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: locale === 'zh' ? '璀璨宝石 Splendor Online' : 'Splendor Online',
    description: t('description'),
    url: `${SITE_URL}/${locale}`,
    applicationCategory: 'GameApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    inLanguage: locale === 'vi' ? ['vi', 'en', 'zh-CN'] : locale === 'zh' ? ['zh-CN', 'en', 'vi'] : ['en', 'vi', 'zh-CN'],
    genre: locale === 'vi' ? 'Board Game Chiến Thuật' : locale === 'zh' ? '策略桌游' : 'Strategy Board Game',
  };

  return (
    <html lang={locale}>
      <head>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className={`${viSans.variable} ${viMono.variable} font-sans antialiased bg-slate-100 dark:bg-slate-900 text-slate-900 dark:text-slate-100`}>
        <NextIntlClientProvider messages={messages}>
          <ThemeProvider>
            <Toaster />
            {children}
            <Analytics />
          </ThemeProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
