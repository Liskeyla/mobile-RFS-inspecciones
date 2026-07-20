import type { PruebaAguaExternaDraft } from '../types/pruebaVideo';

const drafts = new Map<string, PruebaAguaExternaDraft>();

const EMPTY: PruebaAguaExternaDraft = { video: null, comentarios: '' };

/** Borrador de prueba de agua externa — persiste al salir del flujo (segundo plano). */
export function getPruebaAguaExternaDraft(containerCode: string): PruebaAguaExternaDraft {
  return drafts.get(containerCode.toUpperCase()) ?? { ...EMPTY };
}

export function savePruebaAguaExternaDraft(
  containerCode: string,
  draft: PruebaAguaExternaDraft,
): void {
  drafts.set(containerCode.toUpperCase(), { ...draft });
}

export function clearPruebaAguaExternaDraft(containerCode: string): void {
  drafts.delete(containerCode.toUpperCase());
}

export function hasPruebaAguaExternaDraft(containerCode: string): boolean {
  const d = drafts.get(containerCode.toUpperCase());
  return Boolean(d?.video?.uri || d?.comentarios.trim());
}
