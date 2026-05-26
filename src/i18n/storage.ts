import type { Lang } from './types';

const KEY = 'rfs_inspecciones_language_v1';

/** Lectura segura desde sessionStorage (web). En nativo siempre retorna null. */
export function readWebLang(): Lang | null {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return null;
    const raw = globalThis.sessionStorage.getItem(KEY);
    if (raw === 'es' || raw === 'en') return raw;
  } catch {
    /* modo privado / cookies bloqueadas */
  }
  return null;
}

export function writeWebLang(lang: Lang) {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return;
    globalThis.sessionStorage.setItem(KEY, lang);
  } catch {
    /* ignorar */
  }
}
