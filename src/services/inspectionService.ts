import { API_BASE_URL, DATA_MODE } from '../config/env';
import {
  GateInServiceEntry,
  GateInServiceTypeKey,
  InspectionRecord,
  OperativeQueueItem,
  ReeferContainerListItem,
} from '../types/domain';

const LAVADO_SERVICE_TYPES: GateInServiceTypeKey[] = [
  'lavadoSimple',
  'lavadoRapido',
  'lavadoQuimicos',
];

function demoWashPhoto(seed: string): string {
  return `https://picsum.photos/seed/${encodeURIComponent(seed)}/400/300`;
}

/** En despacho el lavado ya fue ejecutado antes (Gate In / operaciones previas). */
export function normalizeDespachoGateInServices(
  services: GateInServiceEntry[],
  containerCode: string,
): GateInServiceEntry[] {
  const code = containerCode.toUpperCase();
  const filtered = services.map((s) => ({ ...s }));
  const hasWash = filtered.some((s) => LAVADO_SERVICE_TYPES.includes(s.serviceType));
  const withDefaultWash = hasWash
    ? filtered
    : [
        {
          id: `svc-lavado-${code}`,
          serviceType: 'lavadoRapido' as const,
        },
        ...filtered,
      ];

  return withDefaultWash.map((s) => {
    if (!LAVADO_SERVICE_TYPES.includes(s.serviceType)) return s;
    return {
      ...s,
      gateInPhotoUri: s.gateInPhotoUri ?? demoWashPhoto(`gi-wash-${code}`),
      dispatchPhotoUri: s.dispatchPhotoUri ?? demoWashPhoto(`wash-done-${code}`),
    };
  });
}

/** Lista mock — cola de inspección (demo; título en pantalla según RFS 1 / RFS 3). */
/** Cola demo — formato similar a «Contenedores operativos». */
export const MOCK_OPERATIVE_QUEUE: OperativeQueueItem[] = [
  { id: 'op1', containerCode: 'ONEU0863287', shippingLine: 'ONE', daysInStock: 22 },
  { id: 'op2', containerCode: 'TGBU9671010', shippingLine: 'ONE', daysInStock: 22 },
  { id: 'op3', containerCode: 'TRHU4889390', shippingLine: 'ONE', daysInStock: 54 },
  { id: 'op4', containerCode: 'TCNU7755241', shippingLine: 'ONE', daysInStock: 54 },
  { id: 'op5', containerCode: 'ONEU0948419', shippingLine: 'ONE', daysInStock: 108 },
  { id: 'op6', containerCode: 'KKFU8109022', shippingLine: 'ONE', daysInStock: 108 },
  { id: 'op7', containerCode: 'CAAU6304150', shippingLine: 'ONE', daysInStock: 109 },
  { id: 'op8', containerCode: 'KKFU7969190', shippingLine: 'ONE', daysInStock: 110 },
];

/** Cola demo — prueba de agua (RFS 3). */
export const MOCK_WATER_TEST_QUEUE: OperativeQueueItem[] = [
  { id: 'wa1', containerCode: 'MSCU4521890', shippingLine: 'MSC', daysInStock: 18 },
  { id: 'wa2', containerCode: 'HLCU7890123', shippingLine: 'HAPAG-LLOYD', daysInStock: 31 },
  { id: 'wa3', containerCode: 'CMAU3345678', shippingLine: 'CMA CGM', daysInStock: 45 },
  { id: 'wa4', containerCode: 'OOLU5567890', shippingLine: 'OOCL', daysInStock: 52 },
  { id: 'wa5', containerCode: 'EGLV9988776', shippingLine: 'EVERGREEN', daysInStock: 67 },
  { id: 'wa6', containerCode: 'YMLU2233445', shippingLine: 'YANG MING', daysInStock: 73 },
];

export const MOCK_REEFER_CONTAINERS: ReeferContainerListItem[] = [
  { id: '1', containerCode: 'SMLU5477924', shippingLine: 'SEABOARD MARINE', operationType: 'IMPORTACION' },
  { id: '2', containerCode: 'FSCU5734114', shippingLine: 'SEABOARD MARINE', operationType: 'IMPORTACION' },
  { id: '3', containerCode: 'LQWERTYU305', shippingLine: 'SEABOARD MARINE', operationType: 'IMPORTACION' },
  { id: '4', containerCode: 'QWERTYUI123', shippingLine: 'ONE', operationType: 'EXPORTACION' },
  { id: '5', containerCode: 'PLMKJNHG447', shippingLine: 'ONE', operationType: 'EXPORTACION' },
  { id: '6', containerCode: 'ASDFGHJK599', shippingLine: 'ONE', operationType: 'EXPORTACION' },
];

export async function listOperativeQueueContainers(): Promise<OperativeQueueItem[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 200));
    return [...MOCK_OPERATIVE_QUEUE];
  }
  const response = await fetch(`${API_BASE_URL}/reefer/operative-queue`);
  if (!response.ok) throw new Error('No se pudo obtener la cola operativa.');
  return response.json();
}

export async function listWaterTestQueueContainers(): Promise<OperativeQueueItem[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 200));
    return [...MOCK_WATER_TEST_QUEUE];
  }
  const response = await fetch(`${API_BASE_URL}/dry/water-test-queue`);
  if (!response.ok) throw new Error('No se pudo obtener la cola de prueba de agua.');
  return response.json();
}

export async function listReeferInspectionContainers(): Promise<ReeferContainerListItem[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 200));
    return [...MOCK_REEFER_CONTAINERS];
  }
  const response = await fetch(`${API_BASE_URL}/reefer/containers`);
  if (!response.ok) {
    throw new Error('No se pudo obtener la lista de contenedores.');
  }
  return response.json();
}

function buildMockRecord(containerCode: string): InspectionRecord {
  const item = MOCK_REEFER_CONTAINERS.find(
    (c) => c.containerCode.toUpperCase() === containerCode.toUpperCase(),
  );
  const line = item?.shippingLine ?? 'SEABOARD MARINE';
  const truncatedLine = line.length > 14 ? `${line.slice(0, 12)}..` : line;

  return {
    id: `insp-${containerCode}`,
    containerCode: item?.containerCode ?? containerCode,
    shippingLine: truncatedLine.toUpperCase().includes('SEABOARD')
      ? 'SEABOARD MARI..'
      : truncatedLine,
    maxGrossKg: '35000.0',
    maxPayloadKg: '30440.0',
    tareKg: '4560.0',
    manufactureYear: '2020',
    classYear: '',
    classStructural: '',
    classInterior: '',
    modeloMaquina: '',
    fechaFabMaquina: '2/12/2026',
    tipoRefrigerado: '',
    criterionSeaboard: 'CRITERIO DE INSPECCION SEABOARD MARINE',
    criterionOne: 'CRITERIO DE INSPECCION ONE',
    operationType: item?.operationType ?? 'IMPORTACION',
    operatividadEstructura: 'dano2',
    gateInDamages: [
      {
        id: 'gate-in-1',
        summary:
          'Rayón · Panel derecho · Estructura · Largo 12 cm · Ancho 2 cm · Cant. 1',
      },
      {
        id: 'gate-in-2',
        summary: 'Corrosión · Puerta · Puertas · Sellado',
      },
    ],
    gateInServices: [
      {
        id: 'svc-demo-1',
        serviceType: 'lavadoRapido',
        gateInPhotoUri: demoWashPhoto(`gi-wash-${containerCode.toUpperCase()}`),
        dispatchPhotoUri: demoWashPhoto(`wash-done-${containerCode.toUpperCase()}`),
      },
    ],
    turnoChoferCedula: '1712345678',
    turnoChoferNombre: 'CARLOS MENDOZA',
    turnoChoferPlaca: 'GHK-4521',
  };
}

/** Carga ficha de inspección para un código seleccionado en la lista Dry. */
export async function getInspectionRecord(
  containerCode: string,
): Promise<InspectionRecord> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 250));
    return buildMockRecord(containerCode);
  }

  const response = await fetch(
    `${API_BASE_URL}/reefer/inspections/by-container/${encodeURIComponent(containerCode)}`,
  );
  if (!response.ok) {
    throw new Error('No fue posible obtener la inspeccion.');
  }
  return response.json();
}
