import type { MetadataRoute } from 'next';
import { isBrandIndexable, isModelIndexable } from '../lib/indexing';
import { getSafetyGateDataset } from '../lib/safety-gate-service';
import { absoluteUrl, alternateUrls, getLocale } from '../lib/site';

export const dynamic = 'force-static';

const HOME_PRIORITY = 1.0;
const BRAND_PRIORITY = 0.8;
const MODEL_PRIORITY = 0.7;

function sitemapEntry(
  path: string,
  lastModified: Date,
  changeFrequency: 'weekly' | 'monthly' | 'yearly',
  priority: number,
  withAlternates: boolean = true
): MetadataRoute.Sitemap[number] {
  const entry = { url: absoluteUrl(path), lastModified, changeFrequency, priority };
  return withAlternates ? { ...entry, alternates: { languages: alternateUrls(path) } } : entry;
}

function sitemapDateOrFallback(date: string | undefined, fallback: Date): Date {
  return date ? new Date(date) : fallback;
}

/** Mapa del sitio con solo las URLs del idioma de esta compilación; el otro idioma lo publica su propio Worker. */
export default function sitemap(): MetadataRoute.Sitemap {
  const dataset = getSafetyGateDataset();
  const importedAt = new Date(dataset.importedAt);
  const locale = getLocale();
  const entries: MetadataRoute.Sitemap = [sitemapEntry('/', importedAt, 'weekly', HOME_PRIORITY)];

  for (const brand of dataset.brands) {
    if (!isBrandIndexable(brand.totalRecalls)) continue;
    const brandPath = `/marca/${brand.brandSlug}`;
    entries.push(sitemapEntry(brandPath, sitemapDateOrFallback(brand.lastRecallDate, importedAt), 'monthly', BRAND_PRIORITY));
    for (const model of brand.models) {
      if (!isModelIndexable(model.recallsCount, locale)) continue;
      // Sin alternates: sus equivalentes en los otros idiomas son noindex.
      entries.push(
        sitemapEntry(
          `${brandPath}/${model.slug}`,
          sitemapDateOrFallback(model.lastRecallDate, importedAt),
          'monthly',
          MODEL_PRIORITY,
          false
        )
      );
    }
  }

  return entries;
}
