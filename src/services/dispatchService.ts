import { DATA_MODE } from '../config/env';
import type {
  DispatchBooking,
  DispatchContainerQueueItem,
  GateInDamageDisplayLine,
  GateInServiceDisplayLine,
  SeteoMachineConfig,
} from '../types/dispatch';

export const DEMO_PRUEBA_LUZ_BOOKING_ID = 'bk-demo-luz';
export const DEMO_PRUEBA_LUZ_DRY_BOOKING_ID = 'bk-demo-luz-dry';

export const DEMO_PRUEBA_LUZ_BOOKING_IDS = new Set([
  DEMO_PRUEBA_LUZ_BOOKING_ID,
  DEMO_PRUEBA_LUZ_DRY_BOOKING_ID,
]);

export const MOCK_DISPATCH_BOOKINGS: DispatchBooking[] = [
  {
    id: DEMO_PRUEBA_LUZ_BOOKING_ID,
    cliente: 'LIMBOMAR S.A. (demo Prueba de Luz)',
    booking: 'DEMO-LUZ-2026',
    naviera: 'ONE',
    patio: 'RFS 3',
    placa: 'DEMO-0001',
    producto: 'CAMARON',
    tipoContenedor: '40HC',
    sellos: '',
    contenedoresPreasignados: 4,
    numeroContenedores: 4,
  },
  {
    id: DEMO_PRUEBA_LUZ_DRY_BOOKING_ID,
    cliente: 'METALEX ECUADOR S.A. (demo Prueba de Luz)',
    booking: 'DEMO-LUZ-DRY-2026',
    naviera: 'ONE',
    patio: 'RFS 3',
    placa: 'DEMO-0002',
    producto: 'ALUMINIO',
    tipoContenedor: '40HC',
    sellos: '',
    contenedoresPreasignados: 1,
    numeroContenedores: 1,
  },
  {
    id: 'bk-1',
    cliente: 'SOCIEDAD NACIONAL DE GALAPAGOS C.A.',
    booking: 'GYEG15785600',
    naviera: 'ONE',
    patio: 'RFS 1',
    placa: 'GBP-5920',
    producto: 'CAMARON',
    tipoContenedor: '40RC',
    sellos: '',
    contenedoresPreasignados: 0,
    numeroContenedores: 1,
  },
  {
    id: 'bk-2',
    cliente: 'ORGANIC PRODUCT ECUADOR S.A.',
    booking: 'GYEG05962500',
    naviera: 'ONE',
    patio: 'RFS 1',
    placa: 'GBQ-1234',
    producto: 'VEGETALES',
    tipoContenedor: '40RC',
    sellos: '',
    contenedoresPreasignados: 0,
    numeroContenedores: 1,
  },
  {
    id: 'bk-3',
    cliente: 'PLACET INTERNATIONAL S.A.',
    booking: 'GYEG05034000',
    naviera: 'ONE',
    patio: 'RFS 1',
    placa: 'GBP-7890',
    producto: 'PLATANO',
    tipoContenedor: '40RH',
    sellos: '',
    contenedoresPreasignados: 0,
    numeroContenedores: 1,
  },
  {
    id: 'bk-4',
    cliente: 'LIMBOMAR S.A.',
    booking: 'GYEG03755700',
    naviera: 'ONE',
    patio: 'RFS 1',
    placa: 'GPG-0374',
    producto: 'CAMARON',
    tipoContenedor: '40RC',
    sellos: 'A0305496 - E36941C - EC98944',
    contenedoresPreasignados: 0,
    numeroContenedores: 1,
  },
  {
    id: 'bk-5',
    cliente: 'EXPORTADORA DEL PACIFICO',
    booking: 'GYEG03881200',
    naviera: 'ONE',
    patio: 'RFS 1',
    placa: 'ABC-1234',
    producto: 'BANANO',
    tipoContenedor: '40RC',
    sellos: 'E12345 - E67890',
    contenedoresPreasignados: 2,
    numeroContenedores: 4,
  },
];

export const MOCK_DISPATCH_CONTAINERS: DispatchContainerQueueItem[] = [
  {
    id: 'dc-demo-1',
    containerCode: 'DEMOLUZ01',
    shippingLine: 'ONE',
    daysInStockMin: 45,
    daysInStockMax: 46,
    seteoStatus: 'EJECUTADO',
    bookingId: DEMO_PRUEBA_LUZ_BOOKING_ID,
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
    demoPruebaLuzLabel: 'Aprobada',
  },
  {
    id: 'dc-demo-2',
    containerCode: 'DEMOLUZ02',
    shippingLine: 'ONE',
    daysInStockMin: 32,
    daysInStockMax: 33,
    seteoStatus: 'EJECUTADO',
    bookingId: DEMO_PRUEBA_LUZ_BOOKING_ID,
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
    demoPruebaLuzLabel: 'Pendiente',
  },
  {
    id: 'dc-demo-3',
    containerCode: 'DEMOLUZ03',
    shippingLine: 'ONE',
    daysInStockMin: 28,
    daysInStockMax: 29,
    seteoStatus: 'EJECUTADO',
    bookingId: DEMO_PRUEBA_LUZ_BOOKING_ID,
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
    demoPruebaLuzLabel: 'Rechazada (2 intentos)',
  },
  {
    id: 'dc-demo-4',
    containerCode: 'DEMOLUZ04',
    shippingLine: 'ONE',
    daysInStockMin: 15,
    daysInStockMax: 16,
    seteoStatus: 'SIN_SETEO',
    bookingId: DEMO_PRUEBA_LUZ_BOOKING_ID,
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
    demoPruebaLuzLabel: 'Sin prueba',
  },
  {
    id: 'dc-demo-5',
    containerCode: 'DEMOLUZ05',
    shippingLine: 'ONE',
    daysInStockMin: 10,
    daysInStockMax: 11,
    seteoStatus: 'SIN_SETEO',
    bookingId: DEMO_PRUEBA_LUZ_DRY_BOOKING_ID,
    producto: 'ALUMINIO',
    tipoRefrigerado: 'DRY',
    demoPruebaLuzLabel: 'No requerida (RFS 3 dry)',
  },
  {
    id: 'dc-g1',
    containerCode: 'ONEU9123456',
    shippingLine: 'ONE',
    daysInStockMin: 45,
    daysInStockMax: 46,
    seteoStatus: 'EJECUTADO',
    bookingId: 'bk-1',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-g2',
    containerCode: 'TGHU8123456',
    shippingLine: 'ONE',
    daysInStockMin: 32,
    daysInStockMax: 33,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-2',
    producto: 'VEGETALES',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-g3',
    containerCode: 'HLXU7123456',
    shippingLine: 'ONE',
    daysInStockMin: 28,
    daysInStockMax: 29,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-3',
    producto: 'PLATANO',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-1',
    containerCode: 'IKSU2513308',
    shippingLine: 'ONE',
    daysInStockMin: 150,
    daysInStockMax: 151,
    seteoStatus: 'EJECUTADO',
    bookingId: 'bk-4',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-2',
    containerCode: 'TCLU1673051',
    shippingLine: 'ONE',
    daysInStockMin: 115,
    daysInStockMax: 116,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-4',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-3',
    containerCode: 'BEAU5519995',
    shippingLine: 'ONE',
    daysInStockMin: 129,
    daysInStockMax: 130,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-4',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-4',
    containerCode: 'TCNU4431450',
    shippingLine: 'ONE',
    daysInStockMin: 124,
    daysInStockMax: 125,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-4',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-5',
    containerCode: 'FFAU6219956',
    shippingLine: 'ONE',
    daysInStockMin: 123,
    daysInStockMax: 124,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-4',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-6',
    containerCode: 'ONEU9067486',
    shippingLine: 'ONE',
    daysInStockMin: 84,
    daysInStockMax: 85,
    seteoStatus: 'EJECUTADO',
    bookingId: 'bk-4',
    producto: 'CAMARON',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-7',
    containerCode: 'FBIU5279998',
    shippingLine: 'ONE',
    daysInStockMin: 91,
    daysInStockMax: 92,
    seteoStatus: 'EJECUTADO',
    bookingId: 'bk-5',
    producto: 'BANANO',
    tipoRefrigerado: 'CA',
  },
  {
    id: 'dc-8',
    containerCode: 'ONEU0523060',
    shippingLine: 'ONE',
    daysInStockMin: 129,
    daysInStockMax: 130,
    seteoStatus: 'SIN_SETEO',
    bookingId: 'bk-5',
    producto: 'BANANO',
    tipoRefrigerado: 'CA',
  },
];

const MOCK_SETEO_BY_CONTAINER: Record<string, SeteoMachineConfig> = {
  IKSU2513308: {
    temperaturaC: '13,50',
    temperaturaF: '56,30',
    humiditySetting: '0.00',
    ventilationSetting: '15cmh',
    o2Setting: '0.00',
    co2Setting: '0.00',
    nombreTecnico: 'jsantiana',
    filtrosCortinas: false,
  },
  TTNU8516120: {
    temperaturaC: '13,50',
    temperaturaF: '56,30',
    humiditySetting: '0.00',
    ventilationSetting: '15cmh',
    o2Setting: '0.00',
    co2Setting: '0.00',
    nombreTecnico: 'jsantiana',
    filtrosCortinas: false,
  },
  ONEU9067486: {
    temperaturaC: '-18',
    temperaturaF: '0',
    humiditySetting: '65.00',
    ventilationSetting: '25cmh',
    o2Setting: '5.00',
    co2Setting: '3.00',
    nombreTecnico: 'mlopez',
    filtrosCortinas: true,
  },
};

const MOCK_GATE_IN_DAMAGES: GateInDamageDisplayLine[] = [
  { id: 'gd-1', display: '// DHR // RP // DB3N // Ejecutado:', muted: true },
  { id: 'gd-2', display: '// PIC-A // SE-LINEAL // DB3N // Ejecutado:', muted: true },
  { id: 'gd-3', display: '// DHR // RP // DB3N // Ejecutado:', muted: true },
  { id: 'gd-4', display: '// PIC-A // SE-LINEAL // DB3N // Ejecutado:', muted: true },
  { id: 'gd-5', display: '// DHR // RP // DB3N // Ejecutado:', muted: true },
  { id: 'gd-6', display: '// PIC-A // SE-LINEAL // DB3N // Ejecutado:', muted: true },
  { id: 'gd-7', display: 'DMG-DAMAGED // CDS //  // mznn // Ejecutado:' },
  { id: 'gd-8', display: 'CT-CONTAMINATED // PPO //  // mznn // Ejecutado:' },
  { id: 'gd-9', display: 'MS-MISSING/LOST // EMI //  // mcnn // Ejecutado:' },
  { id: 'gd-10', display: 'MISSING - LOST // EMI //  // NULL // Ejecutado:' },
  { id: 'gd-11', display: 'REPAIR NECESSARY // PTI REGULAR // PTI // MZNN // Ejecutado:' },
];

const MOCK_GATE_IN_SERVICES: GateInServiceDisplayLine[] = [
  {
    id: 'gs-1',
    nombre: 'LAVADO ESPECIAL',
    ejecutado: true,
    washPhotoUris: ['https://picsum.photos/seed/lavado-despacho/400/300'],
  },
  { id: 'gs-2', nombre: 'REPOSICIÓN', ejecutado: false, washPhotoUris: [] },
  { id: 'gs-3', nombre: 'PTI CA', ejecutado: false, washPhotoUris: [] },
];

export async function listDispatchBookings(): Promise<DispatchBooking[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 150));
    return [...MOCK_DISPATCH_BOOKINGS];
  }
  throw new Error('API de booking despacho no configurada.');
}

export async function listDispatchContainers(
  bookingId?: string,
): Promise<DispatchContainerQueueItem[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 150));
    const all = [...MOCK_DISPATCH_CONTAINERS];
    if (!bookingId) return all;
    return all.filter((c) => c.bookingId === bookingId);
  }
  throw new Error('API de cola despacho no configurada.');
}

export async function getSeteoConfig(containerCode: string): Promise<SeteoMachineConfig | null> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 80));
    return MOCK_SETEO_BY_CONTAINER[containerCode.toUpperCase()] ?? null;
  }
  return null;
}

export async function getGateInDamagesDisplay(): Promise<GateInDamageDisplayLine[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 80));
    return [...MOCK_GATE_IN_DAMAGES];
  }
  return [];
}

export async function getGateInServicesDisplay(
  containerCode: string,
): Promise<GateInServiceDisplayLine[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 80));
    return MOCK_GATE_IN_SERVICES.map((s) => ({
      ...s,
      washPhotoUris:
        s.nombre.includes('LAVADO') && containerCode
          ? ['https://picsum.photos/seed/wash1/400/300']
          : [],
    }));
  }
  return [];
}

export function findDispatchBooking(id: string): DispatchBooking | undefined {
  return MOCK_DISPATCH_BOOKINGS.find((b) => b.id === id);
}

const MOCK_SETEO_PHOTOS: Record<string, string[]> = {
  IKSU2513308: [
    'https://picsum.photos/seed/seteo1/400/300',
    'https://picsum.photos/seed/seteo2/400/300',
  ],
  ONEU9067486: ['https://picsum.photos/seed/seteo3/400/300'],
};

export async function getSeteoPhotoUris(containerCode: string): Promise<string[]> {
  if (DATA_MODE === 'mock') {
    await new Promise((r) => setTimeout(r, 60));
    return MOCK_SETEO_PHOTOS[containerCode.toUpperCase()] ?? [];
  }
  return [];
}
