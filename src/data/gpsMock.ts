/** Datos demo GPS — alineados al módulo web servicios-complementarios */

/** Técnicos disponibles para selección en formularios de campo GPS. */
export const GPS_TECHNICIANS = [
  'DPerez',
  'Caballero',
  'JMendoza',
  'LTorres',
  'ARamos',
  'MSalazar',
] as const;

export type GpsTechnician = (typeof GPS_TECHNICIANS)[number];

/** Torres disponibles para instalación / reparación GPS. */
export const GPS_TORRES = [
  'TORRE RFS 1',
  'TORRE RFS 2',
  'TORRE RFS 3',
  'TORRE RFS SUR',
] as const;

export type GpsTorre = (typeof GPS_TORRES)[number];

/** Marcas GPS oficiales del flujo de campo. */
export const GPS_BRANDS = ['LYNX', 'ORBCOMM', 'GLOBE TRACKER'] as const;

export type GpsBrand = (typeof GPS_BRANDS)[number];

export type GpsRevisionStatus =
  | 'Pendiente'
  | 'En revisión'
  | 'Observado'
  | 'Aprobado';

export type GpsRevisionQueueItem = {
  id: string;
  containerNumber: string;
  linea: string;
  maquina: string;
  marcaGps: string;
  estado: GpsRevisionStatus;
  fechaAsignacion: string;
  patio: string;
  modemSerial: string | null;
};

export type GpsContainer = {
  id: string;
  linea: string;
  patio: string;
  containerNumber: string;
  status: string;
  technology: string;
  createdAt: string;
  userRegistro: string;
  installationDate: string | null;
  technicianUser: string | null;
  modemSerial: string | null;
};

export type GpsModem = {
  id: string;
  serialNumber: string;
  tipo: 'GARANTIA' | 'COMPRA';
  linea: string;
  patio: string;
  containerNumber: string | null;
  createdAt: string;
  userRegistro: string;
  installedAt: string | null;
};

export type GpsWarranty = {
  id: string;
  containerNumber: string;
  linea: string;
  patio: string;
  nave: string | null;
  viaje: string | null;
  registeredAt: string;
  userRegistro: string;
};

export type GpsSpare = {
  id: string;
  sparePartName: string;
  serialNumber: string | null;
  responsible: 'Linea' | 'RFS';
  appliesWarranty: boolean;
  cost: number;
};

export type GpsRepair = {
  id: string;
  code: string;
  containerNumber: string;
  technicianName: string;
  patio: string;
  linea: string;
  repairDate: string;
  garantia: boolean;
  serieInstalada: string | null;
  totalGeneral: number;
  details: GpsSpare[];
  evidenceCount: number;
};

/** Cola exclusiva del proceso Revisión GPS (no incluye reparación ni instalación). */
export const GPS_REVISION_QUEUE: GpsRevisionQueueItem[] = [
  {
    id: 'rev-1',
    containerNumber: 'SEKU9119442',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'CARRIER',
    marcaGps: 'ORBCOMM',
    estado: 'Pendiente',
    fechaAsignacion: '2026-08-01 08:15',
    patio: 'RFS 1',
    modemSerial: '865167068181800',
  },
  {
    id: 'rev-2',
    containerNumber: 'SZLU5018540',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'THERMOKING',
    marcaGps: 'ORBCOMM',
    estado: 'En revisión',
    fechaAsignacion: '2026-08-01 09:40',
    patio: 'RFS 2',
    modemSerial: '865167068182901',
  },
  {
    id: 'rev-3',
    containerNumber: 'BMOU9897916',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'DAIKIN',
    marcaGps: 'LYNX',
    estado: 'Pendiente',
    fechaAsignacion: '2026-08-02 07:20',
    patio: 'RFS 1',
    modemSerial: '865167068184103',
  },
  {
    id: 'rev-4',
    containerNumber: 'ONEU4455123',
    linea: 'ONE',
    maquina: 'CARRIER',
    marcaGps: 'ORBCOMM',
    estado: 'Observado',
    fechaAsignacion: '2026-08-02 11:05',
    patio: 'RFS SUR',
    modemSerial: '865167068185204',
  },
  {
    id: 'rev-5',
    containerNumber: 'ONEY7788120',
    linea: 'ONE',
    maquina: 'STARCOOL',
    marcaGps: 'GLOBE TRACKER',
    estado: 'Pendiente',
    fechaAsignacion: '2026-08-03 06:50',
    patio: 'RFS 3',
    modemSerial: null,
  },
];

export function getGpsRevisionItem(id: string) {
  return GPS_REVISION_QUEUE.find((r) => r.id === id);
}

export type GpsRepairPriority = 'Alta' | 'Media' | 'Baja';

export type GpsRepairQueueStatus =
  | 'Pendiente'
  | 'En reparación'
  | 'Espera repuesto'
  | 'Finalizada';

export type GpsRepairQueueItem = {
  id: string;
  containerNumber: string;
  linea: string;
  maquina: string;
  marcaGps: string;
  estadoReparacion: GpsRepairQueueStatus;
  prioridad: GpsRepairPriority;
  repairId: string;
  fechaAsignacion: string;
};

/** Cola exclusiva del proceso Reparación GPS. */
export const GPS_REPAIR_QUEUE: GpsRepairQueueItem[] = [
  {
    id: 'rq-1',
    containerNumber: 'SZLU5002797',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'CARRIER',
    marcaGps: 'ORBCOMM',
    estadoReparacion: 'En reparación',
    prioridad: 'Alta',
    repairId: 'gr-1',
    fechaAsignacion: '2026-07-17 08:00',
  },
  {
    id: 'rq-2',
    containerNumber: 'SEKU9119442',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'THERMOKING',
    marcaGps: 'ORBCOMM',
    estadoReparacion: 'Pendiente',
    prioridad: 'Media',
    repairId: 'gr-2',
    fechaAsignacion: '2026-07-22 10:30',
  },
  {
    id: 'rq-3',
    containerNumber: 'BEAU9707861',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'DAIKIN',
    marcaGps: 'LYNX',
    estadoReparacion: 'Pendiente',
    prioridad: 'Alta',
    repairId: 'gr-3',
    fechaAsignacion: '2026-08-02 07:45',
  },
  {
    id: 'rq-4',
    containerNumber: 'ONEU4455123',
    linea: 'ONE',
    maquina: 'CARRIER',
    marcaGps: 'ORBCOMM',
    estadoReparacion: 'Espera repuesto',
    prioridad: 'Media',
    repairId: 'gr-4',
    fechaAsignacion: '2026-08-02 14:20',
  },
  {
    id: 'rq-5',
    containerNumber: 'ONEY3322198',
    linea: 'ONE',
    maquina: 'STARCOOL',
    marcaGps: 'GLOBE TRACKER',
    estadoReparacion: 'Pendiente',
    prioridad: 'Baja',
    repairId: 'gr-5',
    fechaAsignacion: '2026-08-03 06:10',
  },
];

export function getGpsRepairQueueItem(id: string) {
  return GPS_REPAIR_QUEUE.find((r) => r.id === id);
}

export type GpsInstallStatus =
  | 'Pendiente'
  | 'En instalación'
  | 'Validación'
  | 'Completada';

export type GpsInstallQueueItem = {
  id: string;
  containerNumber: string;
  linea: string;
  maquina: string;
  modelo: string;
  estado: GpsInstallStatus;
  fechaAsignacion: string;
  patio: string;
  marcaGps: string;
};

/** Cola exclusiva del proceso Instalación GPS. */
export const GPS_INSTALL_QUEUE: GpsInstallQueueItem[] = [
  {
    id: 'ins-1',
    containerNumber: 'BMOU9897916',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'CARRIER',
    modelo: 'ORBCOMM GT 1100',
    estado: 'Pendiente',
    fechaAsignacion: '2026-08-01 07:30',
    patio: 'RFS 1',
    marcaGps: 'ORBCOMM',
  },
  {
    id: 'ins-2',
    containerNumber: 'SEAU7727049',
    linea: 'SEABOARD MARINE LINE',
    maquina: 'THERMOKING',
    modelo: 'ORBCOMM GT 1100',
    estado: 'En instalación',
    fechaAsignacion: '2026-08-01 09:10',
    patio: 'RFS 2',
    marcaGps: 'ORBCOMM',
  },
  {
    id: 'ins-3',
    containerNumber: 'ONEY7788120',
    linea: 'ONE',
    maquina: 'STARCOOL',
    modelo: 'GLOBE TRACKER GT2',
    estado: 'Pendiente',
    fechaAsignacion: '2026-08-02 08:00',
    patio: 'RFS 3',
    marcaGps: 'GLOBE TRACKER',
  },
  {
    id: 'ins-4',
    containerNumber: 'ONEU9911220',
    linea: 'ONE',
    maquina: 'CARRIER',
    modelo: 'LYNX LT-200',
    estado: 'Validación',
    fechaAsignacion: '2026-08-02 13:25',
    patio: 'RFS SUR',
    marcaGps: 'LYNX',
  },
  {
    id: 'ins-5',
    containerNumber: 'ONEY5544331',
    linea: 'ONE',
    maquina: 'DAIKIN',
    modelo: 'LYNX LT-100',
    estado: 'Pendiente',
    fechaAsignacion: '2026-08-03 06:40',
    patio: 'RFS 1',
    marcaGps: 'LYNX',
  },
];

export function getGpsInstallItem(id: string) {
  return GPS_INSTALL_QUEUE.find((r) => r.id === id);
}

export const GPS_CONTAINERS: GpsContainer[] = [
  {
    id: 'gc-1',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 1',
    containerNumber: 'BMOU9897916',
    status: 'Creado',
    technology: 'Cold Treatment',
    createdAt: '2026-02-04 18:42',
    userRegistro: 'lmacias',
    installationDate: null,
    technicianUser: null,
    modemSerial: null,
  },
  {
    id: 'gc-2',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 1',
    containerNumber: 'SEKU9119442',
    status: 'Instalado',
    technology: 'Cold Treatment',
    createdAt: '2026-05-10 09:00',
    userRegistro: 'lmacias',
    installationDate: '2026-06-15 10:20',
    technicianUser: 'CCaballero',
    modemSerial: '865167068181800',
  },
  {
    id: 'gc-3',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 2',
    containerNumber: 'SZLU5018540',
    status: 'Activo',
    technology: 'Cold Treatment',
    createdAt: '2026-06-20 11:15',
    userRegistro: 'operador1',
    installationDate: '2026-07-01 14:30',
    technicianUser: 'DPerez',
    modemSerial: '865167068182901',
  },
];

export const GPS_MODEMS: GpsModem[] = [
  {
    id: 'gm-1',
    serialNumber: '865167068181800',
    tipo: 'COMPRA',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 1',
    containerNumber: 'SEKU9119442',
    createdAt: '2026-03-01 09:00',
    userRegistro: 'lmacias',
    installedAt: '2026-06-15 10:20',
  },
  {
    id: 'gm-2',
    serialNumber: '865167068182901',
    tipo: 'GARANTIA',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 2',
    containerNumber: 'SZLU5018540',
    createdAt: '2026-04-10 12:00',
    userRegistro: 'operador1',
    installedAt: '2026-07-01 14:30',
  },
  {
    id: 'gm-3',
    serialNumber: '865167068183002',
    tipo: 'GARANTIA',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 1',
    containerNumber: null,
    createdAt: '2026-05-05 10:00',
    userRegistro: 'lmacias',
    installedAt: null,
  },
];

export const GPS_WARRANTY: GpsWarranty[] = [
  {
    id: 'gw-1',
    containerNumber: 'BEAU9707861',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 1',
    nave: 'SEABOARD GENESIS',
    viaje: '00019',
    registeredAt: '2026-02-04 10:58',
    userRegistro: 'lmacias',
  },
  {
    id: 'gw-2',
    containerNumber: 'SZLU5002797',
    linea: 'SEABOARD MARINE LINE',
    patio: 'RFS 1',
    nave: 'SEABOARD RANGER',
    viaje: '00012',
    registeredAt: '2026-07-10 09:30',
    userRegistro: 'lmacias',
  },
];

export let GPS_REPAIRS: GpsRepair[] = [
  {
    id: 'gr-1',
    code: 'REPGPS-2026-000121',
    containerNumber: 'SZLU5002797',
    technicianName: 'DPerez',
    patio: 'RFS 1',
    linea: 'SEABOARD MARINE LINE',
    repairDate: '2026-07-17 21:15',
    garantia: true,
    serieInstalada: '865167068183002',
    totalGeneral: 0,
    evidenceCount: 3,
    details: [
      {
        id: 'd1',
        sparePartName: 'MODEM',
        serialNumber: '865167068183002',
        responsible: 'Linea',
        appliesWarranty: true,
        cost: 0,
      },
      {
        id: 'd2',
        sparePartName: 'ANTENA',
        serialNumber: null,
        responsible: 'Linea',
        appliesWarranty: true,
        cost: 0,
      },
      {
        id: 'd3',
        sparePartName: 'CABLE CONEXIÓN',
        serialNumber: null,
        responsible: 'Linea',
        appliesWarranty: true,
        cost: 0,
      },
    ],
  },
  {
    id: 'gr-2',
    code: 'REPGPS-2026-000124',
    containerNumber: 'SEKU9119442',
    technicianName: 'Caballero',
    patio: 'RFS 1',
    linea: 'SEABOARD MARINE LINE',
    repairDate: '2026-07-22 16:00',
    garantia: false,
    serieInstalada: '865167068181800',
    totalGeneral: 185,
    evidenceCount: 1,
    details: [
      {
        id: 'd4',
        sparePartName: 'MODEM',
        serialNumber: '865167068181800',
        responsible: 'Linea',
        appliesWarranty: true,
        cost: 0,
      },
      {
        id: 'd5',
        sparePartName: 'ANTENA',
        serialNumber: null,
        responsible: 'Linea',
        appliesWarranty: false,
        cost: 95,
      },
      {
        id: 'd6',
        sparePartName: 'CABLE CONEXIÓN',
        serialNumber: null,
        responsible: 'Linea',
        appliesWarranty: false,
        cost: 90,
      },
    ],
  },
  {
    id: 'gr-3',
    code: 'REPGPS-2026-000130',
    containerNumber: 'BEAU9707861',
    technicianName: 'Pendiente',
    patio: 'RFS 1',
    linea: 'SEABOARD MARINE LINE',
    repairDate: '2026-08-02 07:45',
    garantia: true,
    serieInstalada: null,
    totalGeneral: 0,
    evidenceCount: 0,
    details: [],
  },
  {
    id: 'gr-4',
    code: 'REPGPS-2026-000131',
    containerNumber: 'ONEU4455123',
    technicianName: 'Pendiente',
    patio: 'RFS SUR',
    linea: 'ONE',
    repairDate: '2026-08-02 14:20',
    garantia: false,
    serieInstalada: null,
    totalGeneral: 0,
    evidenceCount: 0,
    details: [],
  },
  {
    id: 'gr-5',
    code: 'REPGPS-2026-000132',
    containerNumber: 'ONEY3322198',
    technicianName: 'Pendiente',
    patio: 'RFS 3',
    linea: 'ONE',
    repairDate: '2026-08-03 06:10',
    garantia: false,
    serieInstalada: null,
    totalGeneral: 0,
    evidenceCount: 0,
    details: [],
  },
];

export function getGpsRepair(id: string) {
  return GPS_REPAIRS.find((r) => r.id === id);
}

export function addGpsSpare(
  repairId: string,
  spare: Omit<GpsSpare, 'id'>
): GpsRepair | null {
  const repair = GPS_REPAIRS.find((r) => r.id === repairId);
  if (!repair) return null;
  const cost = spare.appliesWarranty ? 0 : spare.cost;
  const detail: GpsSpare = {
    id: `d-${Date.now()}`,
    ...spare,
    cost,
  };
  repair.details = [...repair.details, detail];
  repair.totalGeneral = repair.details.reduce((s, d) => s + d.cost, 0);
  if (spare.sparePartName === 'MODEM' && spare.serialNumber) {
    repair.serieInstalada = spare.serialNumber;
  }
  return repair;
}

export function createGpsRepair(input: {
  containerNumber: string;
  technicianName: string;
  patio: string;
  linea: string;
  garantia: boolean;
}): GpsRepair {
  const seq = GPS_REPAIRS.length + 125;
  const repair: GpsRepair = {
    id: `gr-${Date.now()}`,
    code: `REPGPS-2026-${String(seq).padStart(6, '0')}`,
    containerNumber: input.containerNumber.toUpperCase(),
    technicianName: input.technicianName,
    patio: input.patio,
    linea: input.linea,
    repairDate: new Date().toISOString().slice(0, 16).replace('T', ' '),
    garantia: input.garantia,
    serieInstalada: null,
    totalGeneral: 0,
    details: [],
    evidenceCount: 0,
  };
  GPS_REPAIRS = [repair, ...GPS_REPAIRS];
  return repair;
}

export function addGpsContainer(input: {
  containerNumber: string;
  linea: string;
  patio: string;
}): GpsContainer {
  const row: GpsContainer = {
    id: `gc-${Date.now()}`,
    linea: input.linea,
    patio: input.patio,
    containerNumber: input.containerNumber.toUpperCase(),
    status: 'Creado',
    technology: 'Cold Treatment',
    createdAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    userRegistro: 'movil',
    installationDate: null,
    technicianUser: null,
    modemSerial: null,
  };
  GPS_CONTAINERS.unshift(row);
  return row;
}
