import type {
  PruebaLuzEstadoDespacho,
  PruebaLuzEstadoDespachoCodigo,
} from './pruebaLuzDespachoService';

const DEMO_CODES = new Set(['DEMOLUZ01', 'DEMOLUZ02', 'DEMOLUZ03', 'DEMOLUZ04', 'DEMOLUZ05']);

const ALIMENTOS = new Set(['BANANO', 'ATUN', 'CAMARON', 'MANGO']);

function isoHoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600000).toISOString();
}

function productoRequierePruebaLuz(producto?: string): boolean {
  if (!producto) return false;
  return ALIMENTOS.has(producto.trim().toUpperCase());
}

type DemoRow = {
  id: string;
  intentoNumero: number;
  status: 'PENDIENTE' | 'APROBADO' | 'RECHAZADO';
  fechaRegistro: string;
  usuarioRegistro: string;
  motivoRechazo?: string;
  usuarioRechazo?: string;
  fechaRechazo?: string;
  revisionSolicitada?: boolean;
};

const demoRowsByContenedor: Record<string, DemoRow[]> = {
  DEMOLUZ01: [
    {
      id: 'pl-demo-aprobado',
      intentoNumero: 1,
      status: 'APROBADO',
      fechaRegistro: isoHoursAgo(2),
      usuarioRegistro: 'garitalis',
    },
  ],
  DEMOLUZ02: [
    {
      id: 'pl-demo-pendiente',
      intentoNumero: 1,
      status: 'PENDIENTE',
      fechaRegistro: isoHoursAgo(4),
      usuarioRegistro: 'operador1',
      revisionSolicitada: false,
    },
  ],
  DEMOLUZ03: [
    {
      id: 'pl-demo-rechazado-1',
      intentoNumero: 1,
      status: 'RECHAZADO',
      fechaRegistro: isoHoursAgo(48),
      usuarioRegistro: 'inspector.rfs',
      motivoRechazo: 'Sector evaporador con sombra — luz insuficiente',
      usuarioRechazo: 'apptelink',
      fechaRechazo: isoHoursAgo(48),
    },
    {
      id: 'pl-demo-rechazado-2',
      intentoNumero: 2,
      status: 'RECHAZADO',
      fechaRegistro: isoHoursAgo(6),
      usuarioRegistro: 'garitalis',
      motivoRechazo: 'Persiste sombra en panel posterior; regrabar con foco adicional',
      usuarioRechazo: 'supervisor.gye',
      fechaRechazo: isoHoursAgo(6),
    },
  ],
  DEMOLUZ04: [],
  DEMOLUZ05: [],
};

export function isDemoPruebaLuzContenedor(contenedor: string): boolean {
  return DEMO_CODES.has(contenedor.trim().toUpperCase());
}

function buildEstado(
  contenedor: string,
  opts: { producto?: string; booking?: string; esReefer?: boolean },
): PruebaLuzEstadoDespacho {
  const { producto, booking, esReefer } = opts;
  const requierePruebaLuz = !esReefer && productoRequierePruebaLuz(producto);

  if (!requierePruebaLuz) {
    return {
      requierePruebaLuz: false,
      estado: 'NO_REQUERIDA',
      intentoActual: 0,
      historico: [],
      revisionSolicitada: false,
      producto,
      booking,
      productoRequiereLuz: productoRequierePruebaLuz(producto),
    };
  }

  const rows = [...(demoRowsByContenedor[contenedor] ?? [])].sort(
    (a, b) => new Date(b.fechaRegistro).getTime() - new Date(a.fechaRegistro).getTime(),
  );

  const historico = rows.map((r) => ({
    id: r.id,
    intentoNumero: r.intentoNumero,
    status: r.status,
    fechaRegistro: r.fechaRegistro,
    usuarioRegistro: r.usuarioRegistro,
    motivoRechazo: r.motivoRechazo,
  }));

  const latest = rows[0];
  let estado: PruebaLuzEstadoDespachoCodigo = 'SIN_PRUEBA';
  if (latest?.status === 'PENDIENTE') estado = 'PENDIENTE';
  else if (latest?.status === 'APROBADO') estado = 'APROBADO';
  else if (latest?.status === 'RECHAZADO') estado = 'RECHAZADO';

  const ultimoAprobado = rows.find((r) => r.status === 'APROBADO');
  const pendiente = rows.find((r) => r.status === 'PENDIENTE');
  const ultimoRechazo = rows.find((r) => r.status === 'RECHAZADO');

  return {
    requierePruebaLuz: true,
    estado,
    intentoActual: rows.length > 0 ? Math.max(...rows.map((r) => r.intentoNumero)) : 0,
    historico,
    ultimoAprobadoId: ultimoAprobado?.id,
    pendienteId: pendiente?.id,
    rechazo:
      estado === 'RECHAZADO' && ultimoRechazo
        ? {
            fecha: ultimoRechazo.fechaRechazo ?? ultimoRechazo.fechaRegistro,
            usuario: ultimoRechazo.usuarioRechazo ?? '—',
            motivo: ultimoRechazo.motivoRechazo ?? '—',
            rowId: ultimoRechazo.id,
          }
        : undefined,
    revisionSolicitada: Boolean(pendiente?.revisionSolicitada),
    producto,
    booking,
    productoRequiereLuz: productoRequierePruebaLuz(producto),
  };
}

export function getMockPruebaLuzEstadoDespacho(params: {
  contenedor: string;
  producto?: string;
  booking?: string;
  esReefer?: boolean;
}): PruebaLuzEstadoDespacho | null {
  const code = params.contenedor.trim().toUpperCase();
  if (!DEMO_CODES.has(code)) return null;
  return buildEstado(code, params);
}

export function mockSolicitarRevisionPruebaLuz(contenedor: string): boolean {
  const code = contenedor.trim().toUpperCase();
  const rows = demoRowsByContenedor[code];
  if (!rows) return false;
  const pendiente = rows.find((r) => r.status === 'PENDIENTE');
  if (!pendiente) return false;
  pendiente.revisionSolicitada = true;
  return true;
}

export function mockSubmitPruebaLuzDesdeDespacho(
  contenedor: string,
  usuarioRegistro: string,
  _videoUri?: string | null,
): { ok: boolean; intentoNumero: number; autoAprobado: boolean } {
  const code = contenedor.trim().toUpperCase();
  if (!DEMO_CODES.has(code)) return { ok: false, intentoNumero: 0, autoAprobado: false };
  const rows = demoRowsByContenedor[code] ?? [];
  const intentoNumero = rows.length + 1;
  const row: DemoRow = {
    id: `pl-mock-${Date.now()}`,
    intentoNumero,
    status: 'APROBADO',
    fechaRegistro: new Date().toISOString(),
    usuarioRegistro,
    revisionSolicitada: false,
  };
  demoRowsByContenedor[code] = [row, ...rows];
  return { ok: true, intentoNumero, autoAprobado: true };
}
