import { test } from 'node:test';
import assert from 'node:assert/strict';
import sitemap from '../src/app/sitemap';
import { MIN_RECALLS_FOR_INDEXED_BRAND, MIN_RECALLS_FOR_INDEXED_MODEL } from '../src/lib/indexing';
import { getSafetyGateDataset } from '../src/lib/safety-gate-service';
import { BASE_PATHS, type Locale } from '../src/lib/site';

const SITEMAP_TEST_ORIGIN = 'https://ododex.com';
const SITEMAP_TEST_BRAND_SEGMENT = '/marca/';

function sitemapTestBuild(locale: Locale) {
  const previousLang = process.env.RECALLS_LANG;
  const previousUrl = process.env.NEXT_PUBLIC_SITE_URL;
  process.env.RECALLS_LANG = locale;
  process.env.NEXT_PUBLIC_SITE_URL = SITEMAP_TEST_ORIGIN;
  try {
    return { entries: sitemap(), absolute: (path: string) => `${SITEMAP_TEST_ORIGIN}${BASE_PATHS[locale]}${path}` };
  } finally {
    if (previousLang === undefined) delete process.env.RECALLS_LANG;
    else process.env.RECALLS_LANG = previousLang;
    if (previousUrl === undefined) delete process.env.NEXT_PUBLIC_SITE_URL;
    else process.env.NEXT_PUBLIC_SITE_URL = previousUrl;
  }
}

function sitemapTestIsModelUrl(url: string): boolean {
  const afterBrandSegment = url.split(SITEMAP_TEST_BRAND_SEGMENT)[1];
  return afterBrandSegment !== undefined && afterBrandSegment.includes('/');
}

for (const locale of ['es', 'en', 'fr'] as const) {
  test(`sitemap ${locale}: solo marcas indexables, con alternates`, () => {
    const { entries, absolute } = sitemapTestBuild(locale);
    const urls = new Set(entries.map(entry => entry.url));
    for (const brand of getSafetyGateDataset().brands) {
      const expected = brand.totalRecalls >= MIN_RECALLS_FOR_INDEXED_BRAND;
      assert.equal(urls.has(absolute(`/marca/${brand.brandSlug}`)), expected, brand.brandSlug);
    }
    const brandEntries = entries.filter(entry => !sitemapTestIsModelUrl(entry.url));
    assert.ok(brandEntries.every(entry => entry.alternates?.languages));
  });
}

test('sitemap es y fr: ninguna URL de modelo', () => {
  for (const locale of ['es', 'fr'] as const) {
    const { entries } = sitemapTestBuild(locale);
    assert.equal(entries.filter(entry => sitemapTestIsModelUrl(entry.url)).length, 0);
  }
});

test('sitemap en: solo modelos con 3 o más campañas y sin alternates', () => {
  const { entries, absolute } = sitemapTestBuild('en');
  const urls = new Set(entries.map(entry => entry.url));
  let expectedModels = 0;
  for (const brand of getSafetyGateDataset().brands) {
    if (brand.totalRecalls < MIN_RECALLS_FOR_INDEXED_BRAND) continue;
    for (const model of brand.models) {
      const expected = model.recallsCount >= MIN_RECALLS_FOR_INDEXED_MODEL;
      assert.equal(urls.has(absolute(`/marca/${brand.brandSlug}/${model.slug}`)), expected);
      if (expected) expectedModels += 1;
    }
  }
  assert.ok(expectedModels > 0, 'el dataset debe tener algún modelo indexable para que la prueba compruebe algo');
  const modelEntries = entries.filter(entry => sitemapTestIsModelUrl(entry.url));
  assert.equal(modelEntries.length, expectedModels);
  assert.ok(modelEntries.every(entry => entry.alternates === undefined));
});
