import type { Locale } from './site';

/** Campañas mínimas para que la página de una marca sea indexable. */
export const MIN_RECALLS_FOR_INDEXED_BRAND = 3;
/** Campañas mínimas para que la página de un modelo sea indexable (solo en inglés). */
export const MIN_RECALLS_FOR_INDEXED_MODEL = 3;
/** Único idioma en el que se indexan fichas de modelo: el texto de Safety Gate está en inglés. */
export const MODEL_INDEXED_LOCALE: Locale = 'en';

/** true si la página de una marca con `totalRecalls` campañas debe indexarse. */
export function isBrandIndexable(totalRecalls: number): boolean {
  return totalRecalls >= MIN_RECALLS_FOR_INDEXED_BRAND;
}

/** true si la ficha de un modelo con `recallsCount` campañas debe indexarse en `locale`. */
export function isModelIndexable(recallsCount: number, locale: Locale): boolean {
  return locale === MODEL_INDEXED_LOCALE && recallsCount >= MIN_RECALLS_FOR_INDEXED_MODEL;
}
