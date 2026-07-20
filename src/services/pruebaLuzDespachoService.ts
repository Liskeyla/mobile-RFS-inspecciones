import {
  getMockPruebaLuzEstadoDespacho,
  isDemoPruebaLuzContenedor,
  mockSolicitarRevisionPruebaLuz,
  mockSubmitPruebaLuzDesdeDespacho,
} from './pruebaLuzDespachoMock';

const DMS_PRUEBA_LUZ_BASE =
  (typeof process !== 'undefined' && process.env?.EXPO_PUBLIC_DMS_PRUEBA_LUZ_URL) ||
  'http://localhost:3040';

export type PruebaLuzEstadoDespachoCodigo =
  | 'NO_REQUERIDA'
  | 'SIN_PRUEBA'
  | 'PENDIENTE'
  | 'APROBADO'
  | 'RECHAZADO';

export type PruebaLuzHistoricoItem = {
  id: string;
  intentoNumero: number;
  status: string;
  fechaRegistro: string;
  usuarioRegistro: string;
  motivoRechazo?: string;
};

export type PruebaLuzEstadoDespacho = {
  requierePruebaLuz: boolean;
  estado: PruebaLuzEstadoDespachoCodigo;
  intentoActual: number;
  historico: PruebaLuzHistoricoItem[];
  ultimoAprobadoId?: string;
  pendienteId?: string;
  rechazo?: {
    fecha: string;
    usuario: string;
    motivo: string;
    rowId: string;
  };
  revisionSolicitada: boolean;
  producto?: string;
  booking?: string;
  productoRequiereLuz?: boolean;
};

export type PruebaLuzDespachoSubmitInput = {
  contenedor: string;
  naviera: string;
  tipoContenedor: string;
  usuarioRegistro: string;
  comentariosInspector: string;
  videoUri?: string | null;
  producto?: string;
  booking?: string;
  esReefer?: boolean;
};

type UploadResult = {
  videoUrl: string;
  videoConMarcaDeAgua: boolean;
};

async function uploadVideoFile(
  file: Blob | { uri: string; type: string; name: string },
  contenedor: string,
): Promise<UploadResult> {
  const formData = new FormData();
  if (file instanceof Blob) {
    formData.append('video', file, `${contenedor}.webm`);
  } else {
    formData.append('video', file as unknown as Blob);
  }
  formData.append('contenedor', contenedor);

  const res = await fetch(`${DMS_PRUEBA_LUZ_BASE}/api/prueba-luz/videos/upload`, {
    method: 'POST',
    body: formData,
  });
  if (!res.ok) throw new Error('upload-failed');
  return (await res.json()) as UploadResult;
}

async function resolveVideoForSubmit(
  input: PruebaLuzDespachoSubmitInput,
): Promise<{ videoUrl: string; videoConMarcaDeAgua: boolean }> {
  if (!input.videoUri) {
    return { videoUrl: '/videos/prueba-luz-demo.mp4', videoConMarcaDeAgua: false };
  }

  const fechaRegistro = new Date().toISOString();

  if (typeof document !== 'undefined') {
    const { encodeVideoWithWatermark } = await import('../lib/encodeVideoWithWatermark');
    const watermarked = await encodeVideoWithWatermark({
      videoUrl: input.videoUri,
      contenedor: input.contenedor,
      fechaRegistro,
    });
    return uploadVideoFile(watermarked, input.contenedor);
  }

  const uploaded = await uploadVideoFile(
    {
      uri: input.videoUri,
      type: 'video/mp4',
      name: `${input.contenedor}.mp4`,
    },
    input.contenedor,
  );
  return { ...uploaded, videoConMarcaDeAgua: false };
}

export async function fetchPruebaLuzEstadoDespacho(params: {
  contenedor: string;
  producto?: string;
  booking?: string;
  esReefer?: boolean;
}): Promise<PruebaLuzEstadoDespacho | null> {
  const qs = new URLSearchParams({ contenedor: params.contenedor });
  if (params.producto) qs.set('producto', params.producto);
  if (params.booking) qs.set('booking', params.booking);
  if (params.esReefer) qs.set('esReefer', 'true');

  try {
    const res = await fetch(`${DMS_PRUEBA_LUZ_BASE}/api/prueba-luz/estado?${qs.toString()}`);
    if (res.ok) return (await res.json()) as PruebaLuzEstadoDespacho;
  } catch {
    /* DMS no disponible — fallback demo abajo */
  }
  return getMockPruebaLuzEstadoDespacho(params);
}

export async function solicitarRevisionPruebaLuz(
  contenedor: string,
  usuario: string,
): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(`${DMS_PRUEBA_LUZ_BASE}/api/prueba-luz/solicitar-revision`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ contenedor, usuario }),
    });
    const data = (await res.json()) as { ok?: boolean; message?: string; error?: string };
    if (!res.ok) {
      if (isDemoPruebaLuzContenedor(contenedor)) {
        const ok = mockSolicitarRevisionPruebaLuz(contenedor);
        return ok
          ? { ok: true, message: 'Revisión solicitada (datos demo locales).' }
          : { ok: false, message: 'No hay prueba pendiente para solicitar revisión.' };
      }
      return { ok: false, message: data.error ?? 'No se pudo solicitar la revisión.' };
    }
    return { ok: true, message: data.message ?? 'Revisión solicitada.' };
  } catch {
    /* sin DMS */
  }
  if (isDemoPruebaLuzContenedor(contenedor)) {
    const ok = mockSolicitarRevisionPruebaLuz(contenedor);
    return ok
      ? { ok: true, message: 'Revisión solicitada (datos demo locales).' }
      : { ok: false, message: 'No hay prueba pendiente para solicitar revisión.' };
  }
  return { ok: false, message: 'Sin conexión al DMS (puerto 3040).' };
}

export async function submitPruebaLuzDesdeDespacho(
  input: PruebaLuzDespachoSubmitInput,
): Promise<{ ok: boolean; message: string; intentoNumero?: number; autoAprobado?: boolean }> {
  const buildMessage = (intentoNumero: number | undefined) =>
    `Prueba de luz aprobada automáticamente (intento ${intentoNumero ?? '—'}). Puede continuar con el despacho.`;

  try {
    const { videoUrl, videoConMarcaDeAgua } = await resolveVideoForSubmit(input);

    const payload = {
      contenedor: input.contenedor,
      naviera: input.naviera,
      tipoContenedor: input.tipoContenedor,
      usuarioRegistro: input.usuarioRegistro,
      comentariosInspector: input.comentariosInspector.trim(),
      videoUrl,
      videoConMarcaDeAgua,
      producto: input.producto,
      booking: input.booking,
    };

    const res = await fetch(`${DMS_PRUEBA_LUZ_BASE}/api/prueba-luz/despacho`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      if (isDemoPruebaLuzContenedor(input.contenedor)) {
        const mock = mockSubmitPruebaLuzDesdeDespacho(
          input.contenedor,
          input.usuarioRegistro,
          input.videoUri,
        );
        if (mock.ok) {
          return {
            ok: true,
            intentoNumero: mock.intentoNumero,
            autoAprobado: true,
            message: buildMessage(mock.intentoNumero),
          };
        }
      }
      return {
        ok: false,
        message: 'No se pudo enviar al reporte DMS. Verifique que dms-prueba-luz esté en ejecución.',
      };
    }

    const row = (await res.json()) as { intentoNumero?: number; status?: string };
    return {
      ok: true,
      intentoNumero: row.intentoNumero,
      autoAprobado: true,
      message: buildMessage(row.intentoNumero),
    };
  } catch {
    if (isDemoPruebaLuzContenedor(input.contenedor)) {
      const mock = mockSubmitPruebaLuzDesdeDespacho(
        input.contenedor,
        input.usuarioRegistro,
        input.videoUri,
      );
      if (mock.ok) {
        return {
          ok: true,
          intentoNumero: mock.intentoNumero,
          autoAprobado: true,
          message: buildMessage(mock.intentoNumero),
        };
      }
    }
    return {
      ok: false,
      message:
        'Sin conexión al DMS (puerto 3040) o error al procesar el video. Inicie dms-prueba-luz e intente nuevamente.',
    };
  }
}

export function despachoPuedeContinuar(estado: PruebaLuzEstadoDespacho | null | undefined): boolean {
  if (!estado) return false;
  if (!estado.requierePruebaLuz) return true;
  return estado.estado === 'APROBADO';
}
