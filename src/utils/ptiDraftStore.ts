import { PTI_CONTAINER_TYPE_DEFAULT, PTI_TORRE_OPTS } from '../screens/ptiPicklists';

export type EstimacionColaTipo = 'pti-inicial' | 'pti-post-repair';

export type PtiInicioDraft = {
  containerCode: string;
  shippingLine: string;
  containerType: string;
  tower: string;
  startDateIso: string;
  dataLogName?: string;
  dataLogUri?: string;
  backupPhotoUris: string[];
};

export type PtiRegistroDraft = {
  containerCode: string;
  shippingLine: string;
  containerType: string;
  tower: string;
  modeloMaquina: string;
  serieUnidad: string;
  tecnologia: string;
  mesFabricacion: string;
  anioFabricacion: string;
  analisisDanos: string;
  tipoPti: string;
  estadoPti: string;
  nivel: string;
  comentarios: string;
  backupPhotoUris: string[];
  dataLogName?: string;
  dataLogUri?: string;
  registroConfirmedAt: string;
};

export type EstimacionQueueEntry = {
  containerCode: string;
  shippingLine: string;
  tower: string;
  colaTipo: EstimacionColaTipo;
};

export type PtiEstimacionDano = {
  id: string;
  aplica: string;
  componentesPartes: string;
  metodoReparacion: string;
  motivoDano: string;
  ubicacion: string;
  cantidad: string;
  serialOld: 'Sí' | 'No';
  serialOldValue: string;
  analisisObservacion: string;
  photoUris: string[];
  videoUri?: string;
};

export type PtiEstimacionDraft = {
  containerCode: string;
  colaTipo: EstimacionColaTipo;
  nivel: string;
  ajusteElectrico: boolean;
  dataLogName?: string;
  danos: PtiEstimacionDano[];
  confirmedAt?: string;
};

const inicioByContainer = new Map<string, PtiInicioDraft>();
const registroByContainer = new Map<string, PtiRegistroDraft>();
const postRepairInicioByContainer = new Map<string, PtiInicioDraft>();
const postRepairRegistroByContainer = new Map<string, PtiRegistroDraft>();
const estimacionCola: EstimacionQueueEntry[] = [];
const estimacionByContainer = new Map<string, PtiEstimacionDraft>();
const estimacionConfirmedKeys = new Set<string>();
let inicioDemoSeeded = false;
let postRepairInicioDemoSeeded = false;
let estimacionDemoSeeded = false;

/** Ubicación en patio (torre) antes de confirmar inicio PTI. */
export const CONTAINER_YARD_TOWER: Record<string, string> = {
  SMLU5477924: 'B6',
  FSCU5734114: 'T12',
  LQWERTYU305: 'E3',
  QWERTYUI123: 'A5',
  PLMKJNHG447: 'B2',
  ASDFGHJK599: 'T8',
};

export function getContainerYardTower(containerCode: string): string {
  return CONTAINER_YARD_TOWER[containerCode.toUpperCase()] ?? 'Sin torre';
}

export function savePtiInicioDraft(draft: PtiInicioDraft) {
  inicioByContainer.set(draft.containerCode.toUpperCase(), draft);
}

export function getPtiInicioDraft(containerCode: string): PtiInicioDraft | undefined {
  return inicioByContainer.get(containerCode.toUpperCase());
}

/** Precarga contenedores con inicio PTI confirmado para pruebas funcionales. */
export function ensureDemoPtiInicioForTesting() {
  seedDemoPtiInicioColaIfNeeded();
}

function seedDemoPtiInicioColaIfNeeded() {
  if (inicioDemoSeeded) return;
  inicioDemoSeeded = true;

  const haceHoras = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

  const demoInicio: PtiInicioDraft[] = [
    {
      containerCode: 'SMLU5477924',
      shippingLine: 'SEABOARD MARINE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'B6',
      startDateIso: haceHoras(2),
      dataLogName: 'datalog_smlu5477924.csv',
      backupPhotoUris: [],
    },
    {
      containerCode: 'FSCU5734114',
      shippingLine: 'SEABOARD MARINE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'T12',
      startDateIso: haceHoras(5),
      backupPhotoUris: [],
    },
    {
      containerCode: 'LQWERTYU305',
      shippingLine: 'SEABOARD MARINE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'E3',
      startDateIso: haceHoras(8),
      dataLogName: 'reefer_log_lqwertyu305.dat',
      backupPhotoUris: [],
    },
    {
      containerCode: 'QWERTYUI123',
      shippingLine: 'ONE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'A5',
      startDateIso: haceHoras(12),
      backupPhotoUris: [],
    },
    {
      containerCode: 'PLMKJNHG447',
      shippingLine: 'ONE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'B2',
      startDateIso: haceHoras(24),
      dataLogName: 'pti_plmkjnhg447.xlsx',
      backupPhotoUris: [],
    },
  ];

  for (const draft of demoInicio) {
    if (!inicioByContainer.has(draft.containerCode.toUpperCase())) {
      savePtiInicioDraft(draft);
    }
  }
}

export function savePostRepairInicioDraft(draft: PtiInicioDraft) {
  postRepairInicioByContainer.set(draft.containerCode.toUpperCase(), draft);
}

export function getPostRepairInicioDraft(containerCode: string): PtiInicioDraft | undefined {
  return postRepairInicioByContainer.get(containerCode.toUpperCase());
}

export function buildDefaultPostRepairInicioDraft(
  containerCode: string,
  shippingLine: string,
): PtiInicioDraft {
  return buildDefaultPtiInicioDraft(containerCode, shippingLine);
}

export function savePostRepairRegistroDraft(draft: PtiRegistroDraft) {
  postRepairRegistroByContainer.set(draft.containerCode.toUpperCase(), draft);
}

export function getPostRepairRegistroDraft(containerCode: string): PtiRegistroDraft | undefined {
  return postRepairRegistroByContainer.get(containerCode.toUpperCase());
}

export function hasPostRepairRegistroDraft(containerCode: string): boolean {
  return postRepairRegistroByContainer.has(containerCode.toUpperCase());
}

/** Precarga inicio Post Repair para cola de registro (demo). */
export function ensureDemoPostRepairInicioForTesting() {
  seedDemoPostRepairInicioColaIfNeeded();
}

export function ensurePtiRegistroPrevioForPostRepair(containerCode: string) {
  seedDemoPtiRegistroPrevioForPostRepair();
  return getPtiRegistroDraft(containerCode);
}

function seedDemoPostRepairInicioColaIfNeeded() {
  if (postRepairInicioDemoSeeded) return;
  postRepairInicioDemoSeeded = true;

  const haceHoras = (h: number) => new Date(Date.now() - h * 60 * 60 * 1000).toISOString();

  const demo: PtiInicioDraft[] = [
    {
      containerCode: 'LQWERTYU305',
      shippingLine: 'SEABOARD MARINE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'A5',
      startDateIso: haceHoras(3),
      dataLogName: 'postrepair_lqwertyu305.log',
      backupPhotoUris: [],
    },
    {
      containerCode: 'QWERTYUI123',
      shippingLine: 'ONE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'B2',
      startDateIso: haceHoras(6),
      backupPhotoUris: [],
    },
  ];

  for (const draft of demo) {
    if (!postRepairInicioByContainer.has(draft.containerCode.toUpperCase())) {
      savePostRepairInicioDraft(draft);
    }
  }
  seedDemoPtiRegistroPrevioForPostRepair();
}

/** PTI estándar previo requerido para precargar Post Repair (demo). */
function seedDemoPtiRegistroPrevioForPostRepair() {
  const previo: PtiRegistroDraft[] = [
    {
      containerCode: 'LQWERTYU305',
      shippingLine: 'SEABOARD MARINE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'E3',
      modeloMaquina: 'Carrier',
      serieUnidad: 'CRR-8834521',
      tecnologia: 'Atmósfera Controlada',
      mesFabricacion: 'Marzo',
      anioFabricacion: '2019',
      analisisDanos: 'Fuga menor en sellos de compuerta',
      tipoPti: 'PTI LARGO',
      estadoPti: 'DM',
      nivel: 'PISO (NIVEL 1)',
      comentarios: 'Reparación de sellos pendiente',
      backupPhotoUris: [],
      registroConfirmedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      containerCode: 'QWERTYUI123',
      shippingLine: 'ONE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'A5',
      modeloMaquina: 'Thermoking',
      serieUnidad: 'TK-2291044',
      tecnologia: 'Estándar',
      mesFabricacion: 'Agosto',
      anioFabricacion: '2021',
      analisisDanos: 'Display HMI con falla intermitente',
      tipoPti: 'PTI CORTO',
      estadoPti: 'DM',
      nivel: '2 DE ALTO (NIVEL 2)',
      comentarios: 'Cambio de display programado',
      backupPhotoUris: [],
      registroConfirmedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      containerCode: 'ASDFGHJK599',
      shippingLine: 'ONE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'T8',
      modeloMaquina: 'Daikin',
      serieUnidad: 'DK-7712098',
      tecnologia: 'Estándar',
      mesFabricacion: 'Noviembre',
      anioFabricacion: '2018',
      analisisDanos: 'Corrosión en serpentín',
      tipoPti: 'PTI LARGO',
      estadoPti: 'DM',
      nivel: 'CUALQUIER NIVEL (NIVEL 3 O MAS)',
      comentarios: '',
      backupPhotoUris: [],
      registroConfirmedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    },
    {
      containerCode: 'PLMKJNHG447',
      shippingLine: 'ONE',
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: 'B2',
      modeloMaquina: 'Starcool',
      serieUnidad: 'SC-4401876',
      tecnologia: 'Atmósfera Controlada',
      mesFabricacion: 'Junio',
      anioFabricacion: '2020',
      analisisDanos: 'Motor ventilador con ruido anormal',
      tipoPti: 'PTI CA',
      estadoPti: 'DM',
      nivel: 'PISO (NIVEL 1)',
      comentarios: 'Revisión post taller',
      backupPhotoUris: [],
      registroConfirmedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    },
  ];

  for (const draft of previo) {
    if (!registroByContainer.has(draft.containerCode.toUpperCase())) {
      savePtiRegistroDraft(draft);
    }
  }
}

/** Contenedores elegibles para inicio PTI Post Repair (demo). */
export function listPostRepairInicioCandidates(): Array<{
  id: string;
  containerCode: string;
  shippingLine: string;
  yardTower: string;
}> {
  return [
    { id: 'pr1', containerCode: 'LQWERTYU305', shippingLine: 'SEABOARD MARINE', yardTower: 'A5' },
    { id: 'pr2', containerCode: 'QWERTYUI123', shippingLine: 'ONE', yardTower: 'B2' },
    { id: 'pr3', containerCode: 'ASDFGHJK599', shippingLine: 'ONE', yardTower: 'T8' },
    { id: 'pr4', containerCode: 'PLMKJNHG447', shippingLine: 'ONE', yardTower: 'B2' },
  ];
}

export function buildDefaultPtiInicioDraft(
  containerCode: string,
  shippingLine: string,
): PtiInicioDraft {
  return {
    containerCode,
    shippingLine,
    containerType: PTI_CONTAINER_TYPE_DEFAULT,
    tower: '',
    startDateIso: new Date().toISOString(),
    backupPhotoUris: [],
  };
}

export function savePtiRegistroDraft(draft: PtiRegistroDraft) {
  registroByContainer.set(draft.containerCode.toUpperCase(), draft);
}

export function getPtiRegistroDraft(containerCode: string): PtiRegistroDraft | undefined {
  return registroByContainer.get(containerCode.toUpperCase());
}

export function hasPtiRegistroDraft(containerCode: string): boolean {
  return registroByContainer.has(containerCode.toUpperCase());
}

function estimacionKey(containerCode: string, colaTipo: EstimacionColaTipo) {
  return `${colaTipo}:${containerCode.toUpperCase()}`;
}

export function markEstimacionConfirmada(containerCode: string, colaTipo: EstimacionColaTipo) {
  const key = containerCode.toUpperCase();
  estimacionConfirmedKeys.add(estimacionKey(containerCode, colaTipo));
  const draft = estimacionByContainer.get(key);
  if (draft) {
    saveEstimacionDraft({ ...draft, confirmedAt: new Date().toISOString() });
  }
}

export function isEstimacionConfirmada(containerCode: string, colaTipo: EstimacionColaTipo): boolean {
  return estimacionConfirmedKeys.has(estimacionKey(containerCode, colaTipo));
}

export function addToEstimacionCola(entry: EstimacionQueueEntry) {
  const key = entry.containerCode.toUpperCase();
  const idx = estimacionCola.findIndex(
    (e) => e.containerCode.toUpperCase() === key && e.colaTipo === entry.colaTipo,
  );
  if (idx >= 0) estimacionCola[idx] = entry;
  else estimacionCola.push(entry);
}

export function listEstimacionCola(colaTipo: EstimacionColaTipo): EstimacionQueueEntry[] {
  seedDemoEstimacionColaIfNeeded();
  return estimacionCola.filter((e) => e.colaTipo === colaTipo);
}

export function getEstimacionColaEntry(
  containerCode: string,
  colaTipo: EstimacionColaTipo,
): EstimacionQueueEntry | undefined {
  seedDemoEstimacionColaIfNeeded();
  return estimacionCola.find(
    (e) => e.containerCode.toUpperCase() === containerCode.toUpperCase() && e.colaTipo === colaTipo,
  );
}

export function getOrCreateEstimacionDraft(
  containerCode: string,
  colaTipo: EstimacionColaTipo,
): PtiEstimacionDraft {
  const key = containerCode.toUpperCase();
  const existing = estimacionByContainer.get(key);
  if (existing) return existing;
  const registro = getPtiRegistroDraft(containerCode);
  const draft: PtiEstimacionDraft = {
    containerCode,
    colaTipo,
    nivel: registro?.nivel ?? '',
    ajusteElectrico: false,
    dataLogName: registro?.dataLogName,
    danos: [],
  };
  estimacionByContainer.set(key, draft);
  return draft;
}

export function saveEstimacionDraft(draft: PtiEstimacionDraft) {
  estimacionByContainer.set(draft.containerCode.toUpperCase(), draft);
}

export function getEstimacionDraft(containerCode: string): PtiEstimacionDraft | undefined {
  return estimacionByContainer.get(containerCode.toUpperCase());
}

export function addEstimacionDano(containerCode: string, dano: PtiEstimacionDano) {
  const draft = getEstimacionDraft(containerCode) ?? getOrCreateEstimacionDraft(containerCode, 'pti-inicial');
  draft.danos = [...draft.danos, dano];
  saveEstimacionDraft(draft);
}

/** Demo: contenedores de ejemplo en colas si aún no hay registros DM confirmados. */
function seedDemoEstimacionColaIfNeeded() {
  if (estimacionDemoSeeded || estimacionCola.length > 0) return;
  estimacionDemoSeeded = true;

  const demoInicial: Array<{ code: string; line: string; tower: string }> = [
    { code: 'BMOU9884687', line: 'SEABOARD MARINE LINE', tower: 'B6' },
    { code: 'SMLU5477924', line: 'SEABOARD MARINE', tower: 'T12' },
    { code: 'FSCU5734114', line: 'SEABOARD MARINE', tower: 'E3' },
  ];
  const demoPostRepair: Array<{ code: string; line: string; tower: string }> = [
    { code: 'LQWERTYU305', line: 'SEABOARD MARINE', tower: 'A5' },
    { code: 'QWERTYUI123', line: 'ONE', tower: 'B2' },
  ];

  for (const item of demoInicial) {
    savePtiRegistroDraft({
      containerCode: item.code,
      shippingLine: item.line,
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: item.tower,
      modeloMaquina: 'Carrier',
      serieUnidad: 'CRR-0000001',
      tecnologia: 'Estándar',
      mesFabricacion: 'Enero',
      anioFabricacion: '2020',
      analisisDanos: 'al e809',
      tipoPti: 'PTI LARGO',
      estadoPti: 'DM',
      nivel: '',
      comentarios: '',
      backupPhotoUris: [],
      registroConfirmedAt: new Date().toISOString(),
    });
    addToEstimacionCola({
      containerCode: item.code,
      shippingLine: item.line,
      tower: item.tower,
      colaTipo: 'pti-inicial',
    });
    if (item.code === 'BMOU9884687') {
      markEstimacionConfirmada(item.code, 'pti-inicial');
    }
  }

  for (const item of demoPostRepair) {
    savePtiRegistroDraft({
      containerCode: item.code,
      shippingLine: item.line,
      containerType: PTI_CONTAINER_TYPE_DEFAULT,
      tower: item.tower,
      modeloMaquina: item.code === 'LQWERTYU305' ? 'Carrier' : 'Thermoking',
      serieUnidad: item.code === 'LQWERTYU305' ? 'CRR-8834521' : 'TK-2291044',
      tecnologia: item.code === 'LQWERTYU305' ? 'Atmósfera Controlada' : 'Estándar',
      mesFabricacion: 'Marzo',
      anioFabricacion: '2019',
      analisisDanos: 'Reparación post-mantenimiento',
      tipoPti: 'PTI CORTO',
      estadoPti: 'DM',
      nivel: 'PISO (NIVEL 1)',
      comentarios: '',
      backupPhotoUris: [],
      registroConfirmedAt: new Date().toISOString(),
    });
    addToEstimacionCola({
      containerCode: item.code,
      shippingLine: item.line,
      tower: item.tower,
      colaTipo: 'pti-post-repair',
    });
  }
}

export function groupByTorre<T extends { tower: string }>(entries: T[]) {
  const grouped = new Map<string, T[]>();
  for (const tower of PTI_TORRE_OPTS) {
    const items = entries.filter((e) => e.tower === tower);
    if (items.length) grouped.set(tower, items);
  }
  const otros = entries.filter(
    (e) => !e.tower || !PTI_TORRE_OPTS.includes(e.tower as (typeof PTI_TORRE_OPTS)[number]),
  );
  if (otros.length) grouped.set('Sin torre', otros);
  return grouped;
}

export function groupColaByTorre(entries: EstimacionQueueEntry[]) {
  return groupByTorre(entries);
}
