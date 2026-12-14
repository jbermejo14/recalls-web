import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MIN_RECALLS_FOR_INDEXED_BRAND,
  MIN_RECALLS_FOR_INDEXED_MODEL,
  isBrandIndexable,
  isModelIndexable
} from '../src/lib/indexing';

const INDEXING_TEST_MANY_RECALLS = 10;

test('isBrandIndexable: límite exacto en el mínimo', () => {
  assert.equal(isBrandIndexable(MIN_RECALLS_FOR_INDEXED_BRAND - 1), false);
  assert.equal(isBrandIndexable(MIN_RECALLS_FOR_INDEXED_BRAND), true);
  assert.equal(isBrandIndexable(0), false);
});

test('isModelIndexable: límite exacto en inglés', () => {
  assert.equal(isModelIndexable(MIN_RECALLS_FOR_INDEXED_MODEL - 1, 'en'), false);
  assert.equal(isModelIndexable(MIN_RECALLS_FOR_INDEXED_MODEL, 'en'), true);
});

test('isModelIndexable: nunca en es ni fr', () => {
  assert.equal(isModelIndexable(INDEXING_TEST_MANY_RECALLS, 'es'), false);
  assert.equal(isModelIndexable(INDEXING_TEST_MANY_RECALLS, 'fr'), false);
  assert.equal(isModelIndexable(INDEXING_TEST_MANY_RECALLS, 'en'), true);
});
