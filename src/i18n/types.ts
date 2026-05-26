/** Idiomas soportados por la app. */
export type Lang = 'es' | 'en';

export const SUPPORTED_LANGS: readonly Lang[] = ['es', 'en'];

export const LANG_LABEL: Record<Lang, string> = {
  es: 'Español',
  en: 'English',
};
