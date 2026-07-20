/** Video capturado en módulos Prueba de Luz / Prueba de Agua. */
export type CapturedPruebaVideo = {
  uri: string;
  durationMs: number;
};

export type PruebaAguaExternaDraft = {
  video: CapturedPruebaVideo | null;
  comentarios: string;
};
