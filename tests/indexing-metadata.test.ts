import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MIN_RECALLS_FOR_INDEXED_BRAND, MIN_RECALLS_FOR_INDEXED_MODEL } from '../src/lib/indexing';
import { brandPageMetadata, modelPageMetadata } from '../src/lib/page-metadata';
import { getSafetyGateDataset } from '../src/lib/safety-gate-service';
import type { Locale } from '../src/lib/site';

const NOINDEX = { index: false, follow: true };

function indexingTestWithLocale<T>(locale: Locale, run: () => T): T {
  const previous = process.env.RECALLS_LANG;
  process.env.RECALLS_LANG = locale;
  try {
    return run();
  } finally {
    if (previous === undefined) delete process.env.RECALLS_LANG;
    else process.env.RECALLS_LANG = previous;
  }
}

function indexingTestBrands() {
  const { brands } = getSafetyGateDataset();
  const small = brands.find(brand => brand.totalRecalls < MIN_RECALLS_FOR_INDEXED_BRAND);
  const large = brands.find(brand => brand.totalRecalls >= MIN_RECALLS_FOR_INDEXED_BRAND);
  assert.ok(small && large);
  return { small, large };
}

function indexingTestModels() {
  for (const brand of getSafetyGateDataset().brands) {
    const few = brand.models.find(model => model.recallsCount < MIN_RECALLS_FOR_INDEXED_MODEL);
    const many = brand.models.find(model => model.recallsCount >= MIN_RECALLS_FOR_INDEXED_MODEL);
    if (few && many) return { brand, few, many };
  }
  throw new Error('No hay marca con modelos de ambos tipos en los datos.');
}

test('marca con pocas campañas lleva noindex, follow; con 3 o más no lleva robots', () => {
  const { small, large } = indexingTestBrands();
  for (const locale of ['es', 'en', 'fr'] as const) {
    indexingTestWithLocale(locale, () => {
      assert.deepEqual(brandPageMetadata(small.brandSlug).robots, NOINDEX);
      assert.equal(brandPageMetadata(large.brandSlug).robots, undefined);
    });
  }
});

test('modelo en en: noindex si tiene menos de 3 campañas, indexable si tiene 3 o más', () => {
  const { brand, few, many } = indexingTestModels();
  indexingTestWithLocale('en', () => {
    assert.deepEqual(modelPageMetadata(brand.brandSlug, few.slug).robots, NOINDEX);
    assert.equal(modelPageMetadata(brand.brandSlug, many.slug).robots, undefined);
  });
});

test('modelo en es y fr: siempre noindex', () => {
  const { brand, many } = indexingTestModels();
  for (const locale of ['es', 'fr'] as const) {
    indexingTestWithLocale(locale, () => {
      assert.deepEqual(modelPageMetadata(brand.brandSlug, many.slug).robots, NOINDEX);
    });
  }
});
