import type { MetadataRoute } from 'next';
import { routing } from '@/i18n/routing';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://splendor.k1nz.top';

export default function sitemap(): MetadataRoute.Sitemap {
  const entries: MetadataRoute.Sitemap = [];

  for (const locale of routing.locales) {
    const alternateLanguages: Record<string, string> = {};
    for (const altLocale of routing.locales) {
      alternateLanguages[altLocale] = `${SITE_URL}/${altLocale}`;
    }

    entries.push({
      url: `${SITE_URL}/${locale}`,
      lastModified: new Date(),
      changeFrequency: 'weekly',
      priority: 1.0,
      alternates: {
        languages: alternateLanguages,
      },
    });
  }

  return entries;
}
