import type { CapturedPruebaVideo } from '../types/pruebaVideo';

export type PruebaInternaDraft = {
  luzVideo: CapturedPruebaVideo | null;
  luzComentarios: string;
  realizarPruebaAgua: boolean;
  aguaInternoVideo: CapturedPruebaVideo | null;
  aguaInternoComentarios: string;
};

export type PruebaExternaModuloDraft = {
  video: CapturedPruebaVideo | null;
  comentarios: string;
  agregarAguaInterna: boolean;
  aguaInternoVideo: CapturedPruebaVideo | null;
  aguaInternoComentarios: string;
};

const internaDrafts = new Map<string, PruebaInternaDraft>();
const externaDrafts = new Map<string, PruebaExternaModuloDraft>();

const EMPTY_INTERNA: PruebaInternaDraft = {
  luzVideo: null,
  luzComentarios: '',
  realizarPruebaAgua: false,
  aguaInternoVideo: null,
  aguaInternoComentarios: '',
};

const EMPTY_EXTERNA: PruebaExternaModuloDraft = {
  video: null,
  comentarios: '',
  agregarAguaInterna: false,
  aguaInternoVideo: null,
  aguaInternoComentarios: '',
};

function keyOf(containerCode: string) {
  return containerCode.trim().toUpperCase();
}

export function getPruebaInternaDraft(containerCode: string): PruebaInternaDraft {
  return internaDrafts.get(keyOf(containerCode)) ?? { ...EMPTY_INTERNA };
}

export function savePruebaInternaDraft(containerCode: string, draft: PruebaInternaDraft): void {
  internaDrafts.set(keyOf(containerCode), { ...draft });
}

export function clearPruebaInternaDraft(containerCode: string): void {
  internaDrafts.delete(keyOf(containerCode));
}

export function getPruebaExternaModuloDraft(containerCode: string): PruebaExternaModuloDraft {
  return externaDrafts.get(keyOf(containerCode)) ?? { ...EMPTY_EXTERNA };
}

export function savePruebaExternaModuloDraft(
  containerCode: string,
  draft: PruebaExternaModuloDraft,
): void {
  externaDrafts.set(keyOf(containerCode), { ...draft });
}

export function clearPruebaExternaModuloDraft(containerCode: string): void {
  externaDrafts.delete(keyOf(containerCode));
}
