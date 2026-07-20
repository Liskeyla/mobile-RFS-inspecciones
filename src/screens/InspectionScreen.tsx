import Ionicons from '@expo/vector-icons/Ionicons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { ResizeMode, Video } from 'expo-av';
import type { Dispatch, ReactNode, SetStateAction } from 'react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { CONTAINER_REFERENCE_IMAGE_URI } from '../assets/containerReference';
import { getPointImage } from '../assets/pointImages';

import { useAuth } from '../auth/AuthContext';
import type { AppProfileId } from '../auth/types';
import { resolveDemoProfile } from '../auth/webProfileStorage';
import { getScratchImage } from '../assets/scratchImages';
import { useI18n } from '../i18n/I18nContext';
import { ConfirmDeleteModal } from '../components/ConfirmDeleteModal';
import { DispatchDespachoPanel } from '../components/DispatchDespachoPanel';
import { DriverSignaturePad } from '../components/DriverSignaturePad';
import type { MediaEvidenceColumn } from '../components/MediaEvidenceModal';
import { MediaEvidenceModal } from '../components/MediaEvidenceModal';
import { RootStackParamList } from '../navigation/AppNavigator';
import { SearchableSelectModal } from '../components/SearchableSelectModal';
import { SelectModal } from '../components/SelectModal';
import { SellosModal } from '../components/SellosModal';
import { ScratchInspectionModal, type ScratchSideKey } from '../components/ScratchInspectionModal';
import { capturePhoto, captureVideo } from '../services/mediaCapture';
import { getSeteoPhotoUris } from '../services/dispatchService';
import { getInspectionRecord, normalizeDespachoGateInServices } from '../services/inspectionService';
import { PruebaLuzDespachoPanel } from '../components/PruebaLuzDespachoPanel';
import {
  despachoPuedeContinuar,
  fetchPruebaLuzEstadoDespacho,
} from '../services/pruebaLuzDespachoService';
import type { CapturedMedia } from '../types/media';
import {
  GateInServiceEntry,
  GateInServiceTypeKey,
  InspectionRecord,
  MachinePartRow,
  ReeferEightPointRow,
  ReeferFrontSubRow,
} from '../types/domain';
import { getContainerProduct, setContainerProduct } from '../utils/productStore';
import {
  SLOT_DESPACHO_RESPALDO_FOTO,
  SLOT_DESPACHO_RESPALDO_VIDEO,
  SLOT_SELLOS,
  SLOT_VIDEO_GENERAL,
  slotBackupSegment,
  slotEight,
  slotFront,
  slotMachine,
  slotOtros,
  slotTap,
} from '../utils/slots';
import { putInspectionDraft, takeInspectionDraft, getInspectionDraft, clearInspectionDraft, type InspectionUiDraft } from '../utils/inspectionDraftStore';
import {
  CLASE_ABC,
  MODELO_MAQUINA_OPTS,
  OTROS_COMPONENTES_MAQ_OPTS,
  PLACEHOLDER_CLASE_LETRA,
  PLACEHOLDER_MODELO_MAQ,
  PLACEHOLDER_OTROS_COMP,
  PLACEHOLDER_TIPO_REF,
  TIPO_REFRIGERADO_OPTS,
} from './picklists';
import { PLACEHOLDER_PRODUCTO, PRODUCT_OPTIONS } from './productOptions';

type Props = NativeStackScreenProps<RootStackParamList, 'Inspeccion'>;

/**
 * Evita que la hidratación vuelva a vaciar daños/servicios al remontar la misma Inspección
 * (p. ej. al volver de Agregar daño), lo que borraba el daño recién fusionado.
 */
let lastGateInHydrateKey: string | null = null;

type PickTarget =
  | 'claseAno'
  | 'claseEst'
  | 'claseInt'
  | 'modeloMaq'
  | 'tipoRef'
  | 'operatividad'
  | null;

type EvidenceViewer = {
  headline: string;
  columns: MediaEvidenceColumn[];
  slotByColumnId: Record<string, string>;
};

type OtrosRow = { id: string; componente: string };

const SERVICE_TYPES_REEFER: readonly GateInServiceTypeKey[] = [
  'lavadoSimple',
  'lavadoRapido',
  'lavadoQuimicos',
];
const SERVICE_TYPES_DRY: readonly GateInServiceTypeKey[] = [
  ...SERVICE_TYPES_REEFER,
  'encartonado',
  'empapelado',
];

function gateInServiceTypesForProfile(isDryProfile: boolean): readonly GateInServiceTypeKey[] {
  return isDryProfile ? SERVICE_TYPES_DRY : SERVICE_TYPES_REEFER;
}

function isLavadoServiceType(serviceType: GateInServiceTypeKey): boolean {
  return (
    serviceType === 'lavadoSimple' ||
    serviceType === 'lavadoRapido' ||
    serviceType === 'lavadoQuimicos'
  );
}

function isGateInServiceTypeKey(s: string): s is GateInServiceTypeKey {
  return (SERVICE_TYPES_DRY as readonly string[]).includes(s);
}

function labelGateInServiceType(
  t: (key: string, params?: Record<string, string | number>) => string,
  key: GateInServiceTypeKey,
) {
  switch (key) {
    case 'lavadoSimple':
      return t('insp.servicio.lavadoSimple');
    case 'lavadoRapido':
      return t('insp.servicio.lavadoRapido');
    case 'lavadoQuimicos':
      return t('insp.servicio.lavadoQuimicos');
    case 'encartonado':
      return t('insp.servicio.encartonado');
    case 'empapelado':
      return t('insp.servicio.empapelado');
  }
}

function formatChoferLineFromParts(cedula: string, nombre: string, placa: string): string {
  const ced = (cedula ?? '').trim();
  const nom = (nombre ?? '').trim();
  const pla = (placa ?? '').trim();
  if (!ced && !nom && !pla) return '';
  const cedFmt = ced ? (ced.startsWith('#') ? ced : `#${ced}`) : '#—';
  const nomFmt = nom || '—';
  const plaFmt = pla || '—';
  return `${cedFmt} - ${nomFmt} - ${plaFmt}`;
}

type ChoferOpcion = { id: string; cedula: string; nombre: string; placa: string };

/** Alternativas demo si el chofer efectivo no coincide con el del turno (lista desplegable). */
const MOCK_CHOFER_OPCIONES_EXTRA: ChoferOpcion[] = [
  { id: 'ch-alt-1', cedula: '1729988877', nombre: 'MARÍA LÓPEZ', placa: 'ABC-1234' },
  { id: 'ch-alt-2', cedula: '1700112233', nombre: 'JUAN PÉREZ', placa: 'XYZ-9090' },
  { id: 'ch-alt-3', cedula: '1755566677', nombre: 'ROBERTO CASTILLO', placa: 'MNO-7788' },
];

function newGateInServiceId() {
  return `svc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const BLUE = '#2C537A';
const BLUE_TILE = '#2B5A83';
const BG_CARD = '#F2F2F2';

/**
 * Nombres técnicos en inglés (NO se traducen al cambiar idioma — son
 * términos estandarizados ISO 6346 / inspección de contenedores).
 */
const EIGHT_POINTS: ReeferEightPointRow[] = [
  { id: 'rp', label: 'Right Panel', layout: 'both' },
  { id: 'lp', label: 'Left Panel', layout: 'both' },
  { id: 'tf', label: 'T-Floor', layout: 'internoOnly' },
  { id: 'sub', label: 'Subfloor', layout: 'externoOnly' },
  { id: 'door', label: 'Door Panel', layout: 'both' },
  { id: 'roof', label: 'Roof Panel', layout: 'both' },
];

/** En DMS web (reporte de fotos), importación puede ocultar puerta/laterales; en esta app siempre se capturan los 8 puntos. */
const RFS3_FRONT_PANEL_ROW: ReeferEightPointRow = {
  id: 'fpR3',
  label: 'Front Panel',
  layout: 'both',
};

const POINT_DEMO: Record<string, string> = {
  rp: 'Inspección del panel derecho del contenedor (vista exterior e interior conforme ISO).',
  lp: 'Inspección del panel izquierdo del contenedor (vista exterior e interior conforme ISO).',
  tf: 'Piso interior visible desde la zona de umbral — verifique limpieza, fisuras y fijaciones.',
  sub: 'Bastidor y subfloor — revise la parte inferior estructural y posibles deformaciones.',
  door: 'Hojas de puerta, bisagras, burletes y mecanismos de cierre.',
  roof: 'Cubierta / techo — impermeabilidad, corrosión y estado de refuerzos.',
  fpR3:
    'Front Panel (modo RFS 3): documente cara interna y externa del frontal con fotos y videos en cada lado.',
};

const POINT_DEMO_PLYWOOD =
  'Plywood / piso interior: compruebe integridad del entablado, humedad, astillas y apoyo en el perímetro.';

/** Sub-filas del Front Panel (Reefer). Claves i18n; resolución en render. */
const FRONT_SUBROWS: Array<ReeferFrontSubRow & { labelKey: string }> = [
  { id: 'usda', label: 'Puerto USDA Cerrado', labelKey: 'insp.front.usda', side: 'interno' },
  { id: 'cond', label: 'Conductos del Espejo', labelKey: 'insp.front.cond', side: 'interno' },
  { id: 'otras', label: 'Otras Fotos', labelKey: 'insp.front.otras', side: 'interno' },
  { id: 'ext', label: 'Externo Panel Frontal', labelKey: 'insp.front.ext', side: 'externo' },
];

const FRONT_POINT_DEMO: Record<string, string> = {
  usda:
    'Compruebe que el acceso USDA quede bien cerrado y sellado antes del embarque, sin obstrucciones.',
  cond: 'Conductos del espejo — verifique estado, recirculación y limpieza en la cara interna frontal.',
  otras: 'Registros fotográficos complementarios desde el frontal interno u otros puntos de detalle.',
  ext: 'Panel frontal exterior: corrosión, deformaciones y alineación estructural respecto al bastidor.',
};

const OPERATIVIDAD_KEYS = ['operativo', 'dano1', 'dano2', 'dano3'] as const;
type OperatividadKey = (typeof OPERATIVIDAD_KEYS)[number];

function isOperatividadKey(s: string): s is OperatividadKey {
  return (OPERATIVIDAD_KEYS as readonly string[]).includes(s);
}

function normalizeOperatividadKey(s: string | undefined): '' | OperatividadKey {
  if (!s) return '';
  return isOperatividadKey(s) ? s : '';
}

function labelOperatividad(
  t: (key: string, params?: Record<string, string | number>) => string,
  key: '' | OperatividadKey,
) {
  if (!key) return '';
  switch (key) {
    case 'operativo':
      return t('insp.operativ.operativo');
    case 'dano1':
      return t('insp.operativ.dano1');
    case 'dano2':
      return t('insp.operativ.dano2');
    case 'dano3':
      return t('insp.operativ.dano3');
  }
}

const MACHINE_PARTS: MachinePartRow[] = [
  { id: 'coil', label: 'Coil Condenser' },
  { id: 'plug', label: 'Plug' },
  { id: 'comp', label: 'Compresor - FC' },
  { id: 'cable', label: 'Cable' },
  { id: 'puerto', label: 'Puerto Panel' },
  { id: 'micro', label: 'Micro' },
];

/** En despacho no se captura el componente Micro (solo inspección). */
const MACHINE_PARTS_DISPATCH = MACHINE_PARTS.filter((m) => m.id !== 'micro');

/**
 * Registro de documentación — inspección: Turno, ECA, Cédula.
 * Despacho: Turno, Cédula, Carta de temperatura, Booking (ver `BACKUP_SEGMENTS_DESPACHO`).
 */
const BACKUP_SEGMENTS_INSPECCION: ReadonlyArray<{ id: string; labelKey: string }> = [
  { id: 'turno', labelKey: 'insp.backup.turno' },
  { id: 'eca', labelKey: 'insp.backup.eca' },
  { id: 'cedula', labelKey: 'insp.backup.cedula' },
];

const BACKUP_SEGMENTS_DESPACHO: ReadonlyArray<{ id: string; labelKey: string }> = [
  { id: 'turno', labelKey: 'insp.backup.turno' },
  { id: 'cedula', labelKey: 'insp.backup.cedula' },
  { id: 'cartaTemp', labelKey: 'insp.backup.cartaTemp' },
  { id: 'booking', labelKey: 'insp.backup.booking' },
];

function newMediaId() {
  return `m-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function formatEsDate(d: Date) {
  try {
    return d.toLocaleDateString('es-EC', { day: '2-digit', month: '2-digit', year: 'numeric' });
  } catch {
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }
}

function parseEsDateInput(s: string): Date | null {
  const t = s.trim();
  const m = t.match(/^(\d{1,2})[\\/\\-](\d{1,2})[\\/\\-](\d{2,4})$/);
  if (!m) return null;
  const d = Number(m[1]);
  const mo = Number(m[2]) - 1;
  let y = Number(m[3]);
  if (y < 100) y += 2000;
  const dt = new Date(y, mo, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function countPhotos(items: CapturedMedia[] | undefined) {
  return (items ?? []).filter((x) => x.kind === 'photo').length;
}

function countVideos(items: CapturedMedia[] | undefined) {
  return (items ?? []).filter((x) => x.kind === 'video').length;
}

const MAX_PHOTOS_PER_EVIDENCE_SLOT = 2;

/** Slots donde la regla de negocio pide máximo 2 fotos por componente/vista. */
function isInspectionEvidencePhotoSlot(slot: string) {
  return (
    slot.startsWith('eight:') ||
    slot.startsWith('front:') ||
    slot.startsWith('machine:') ||
    slot.startsWith('tap:') ||
    slot.startsWith('otros:')
  );
}

type TranslateFn = (key: string, params?: Record<string, string | number>) => string;

type InspectionEvidenceGap =
  | { kind: 'photos'; pointLabel: string; missing: number }
  | { kind: 'videoGeneral' };

/**
 * Completitud: 2 fotos por vista/componente obligatorias; video general obligatorio solo en Reefer (8 puntos).
 * En Dry (RFS3 / 7 puntos) el video general es opcional. Los videos por punto son opcionales.
 */
function isStructuralPointComplete(
  mediaBySlot: Record<string, CapturedMedia[]>,
  p: ReeferEightPointRow,
): boolean {
  const needI = p.layout === 'both' || p.layout === 'internoOnly';
  const needE = p.layout === 'both' || p.layout === 'externoOnly';
  if (needI && countPhotos(mediaBySlot[slotEight(p.id, 'interno')]) < MAX_PHOTOS_PER_EVIDENCE_SLOT) {
    return false;
  }
  if (needE && countPhotos(mediaBySlot[slotEight(p.id, 'externo')]) < MAX_PHOTOS_PER_EVIDENCE_SLOT) {
    return false;
  }
  return true;
}

function buildInspectionCompletion(args: {
  mediaBySlot: Record<string, CapturedMedia[]>;
  structuralPoints: ReeferEightPointRow[];
  machinePartsForUi: MachinePartRow[];
  rfs3LiteUi: boolean;
  t: TranslateFn;
}): {
  complete: boolean;
  gaps: InspectionEvidenceGap[];
  pointsTotal: number;
  pointsIncomplete: number;
} {
  const { mediaBySlot, structuralPoints, machinePartsForUi, rfs3LiteUi, t } = args;
  const gaps: InspectionEvidenceGap[] = [];
  const pointsTotal = rfs3LiteUi ? 7 : 8;
  let pointsIncomplete = 0;

  const pushIfNeedPhotos = (slot: string, whereLabel: string) => {
    const have = countPhotos(mediaBySlot[slot]);
    const missing = MAX_PHOTOS_PER_EVIDENCE_SLOT - have;
    if (missing > 0) {
      gaps.push({ kind: 'photos', pointLabel: whereLabel, missing });
    }
  };

  for (const p of structuralPoints) {
    if (!isStructuralPointComplete(mediaBySlot, p)) {
      pointsIncomplete += 1;
    }
    const needI = p.layout === 'both' || p.layout === 'internoOnly';
    const needE = p.layout === 'both' || p.layout === 'externoOnly';
    if (needI) {
      pushIfNeedPhotos(
        slotEight(p.id, 'interno'),
        `${p.label} — ${t('common.interno')}`,
      );
    }
    if (needE) {
      pushIfNeedPhotos(
        slotEight(p.id, 'externo'),
        `${p.label} — ${t('common.externo')}`,
      );
    }
  }

  /** Reefer (RFS 1): front panel, máquina, tapas y video general obligatorio. Dry: video general opcional. */
  const isReefer = !rfs3LiteUi;
  if (isReefer) {
    for (const sr of FRONT_SUBROWS) {
      pushIfNeedPhotos(
        slotFront(sr.id),
        `${t('insp.section.frontPanel')} — ${t(sr.labelKey)}`,
      );
    }
    for (const m of machinePartsForUi) {
      pushIfNeedPhotos(slotMachine(m.id), `${t('insp.section.machine')} — ${m.label}`);
    }
    pushIfNeedPhotos(slotTap('left'), `${t('insp.section.tap')} — ${t('insp.tap.rowLeft')}`);
    pushIfNeedPhotos(slotTap('right'), `${t('insp.section.tap')} — ${t('insp.tap.rowRight')}`);

    if (countVideos(mediaBySlot[SLOT_VIDEO_GENERAL]) < 1) {
      gaps.push({ kind: 'videoGeneral' });
    }
  }

  return {
    complete: gaps.length === 0,
    gaps,
    pointsTotal,
    pointsIncomplete,
  };
}

function formatInspectionEvidenceGaps(gaps: InspectionEvidenceGap[], t: TranslateFn): string[] {
  return gaps.map((g) => {
    if (g.kind === 'photos') {
      return t('insp.evidencia.faltaFotos', { n: g.missing, punto: g.pointLabel });
    }
    return t('insp.evidencia.faltaVideoGeneral');
  });
}

export function InspectionScreen({ route, navigation }: Props) {
  const { profile } = useAuth();
  const { t } = useI18n();
  const {
    containerCode,
    backupMode = 'inspeccion',
    demoProfile: demoProfileParam,
    dispatchProducto,
    dispatchTipoRefrigerado,
    dispatchBooking,
    dispatchSeteoStatus = 'SIN_SETEO',
  } = route.params;
  const isDespachoFlow = backupMode === 'despacho';
  /** En despacho el producto viene del booking, no del contenedor. */
  const despachoProducto = dispatchProducto?.trim() ?? '';
  const [record, setRecord] = useState<InspectionRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [machineOn, setMachineOn] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(MACHINE_PARTS.map((m) => [m.id, false])),
  );
  /** Parte presente (No/Sí) por cada fila de “Otros componentes de máquina”. */
  const [otrosOn, setOtrosOn] = useState<Record<string, boolean>>({});
  const [tapLeftSello, setTapLeftSello] = useState(false);
  const [tapRightSello, setTapRightSello] = useState(false);
  /** RFS 3 — producto destino de la unidad. Persiste en sessionStorage por contenedor. */
  const [producto, setProducto] = useState('');
  const [productPickerOpen, setProductPickerOpen] = useState(false);

  const [mediaBySlot, setMediaBySlot] = useState<Record<string, CapturedMedia[]>>({});

  const [sellosOpen, setSellosOpen] = useState(false);
  const [sellosDraft, setSellosDraft] = useState<CapturedMedia[]>([]);

  const [scratchOpen, setScratchOpen] = useState(false);
  const [scratchSide, setScratchSide] = useState<ScratchSideKey>('izq');
  const [scratchPaths, setScratchPaths] = useState<Record<ScratchSideKey, string[]>>({
    izq: [],
    der: [],
    puerta: [],
  });

  const [viewer, setViewer] = useState<EvidenceViewer | null>(null);
  const [fabPickerVisible, setFabPickerVisible] = useState(false);

  const [claseAno, setClaseAno] = useState('');
  const [claseEstructural, setClaseEstructural] = useState('');
  const [claseInterna, setClaseInterna] = useState('');
  const [modeloMaquina, setModeloMaquina] = useState('');
  const [tipoRefrigerado, setTipoRefrigerado] = useState('');
  const [operatividad, setOperatividad] = useState('');
  const [pickTarget, setPickTarget] = useState<PickTarget>(null);
  const [pickOtrosRowId, setPickOtrosRowId] = useState<string | null>(null);

  const [otrosRows, setOtrosRows] = useState<OtrosRow[]>(() => [{ id: 'otr-1', componente: '' }]);

  const [firmaPaths, setFirmaPaths] = useState<string[]>([]);

  const [fabDate, setFabDate] = useState<Date>(() => new Date());
  const [manufactureYearEdit, setManufactureYearEdit] = useState('');

  type DamageEntry = { id: string; summary: string; photoUri?: string };
  const [damages, setDamages] = useState<DamageEntry[]>([]);
  const [damagesModalOpen, setDamagesModalOpen] = useState(false);
  const [damagePendingDelete, setDamagePendingDelete] = useState<string | null>(null);
  const [pointInfoId, setPointInfoId] = useState<string | null>(null);
  const [videoGeneralOpen, setVideoGeneralOpen] = useState(false);

  const [gateInServices, setGateInServices] = useState<GateInServiceEntry[]>([]);
  const [serviceAddOpen, setServiceAddOpen] = useState(false);
  const [serviceTypePickOpen, setServiceTypePickOpen] = useState(false);
  const [serviceDraftType, setServiceDraftType] = useState<GateInServiceTypeKey | ''>('');
  const [serviceDraftPhotoUri, setServiceDraftPhotoUri] = useState<string | undefined>(undefined);
  const [servicePendingDelete, setServicePendingDelete] = useState<string | null>(null);
  const [selectedChoferId, setSelectedChoferId] = useState('turno');
  const [choferPickerOpen, setChoferPickerOpen] = useState(false);


  const draftSessionIdRef = useRef(
    `sess-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
  );
  /** Clave estable para despacho: sobrevive salir del módulo (Guardar y continuar). */
  const despachoCacheKey = useMemo(
    () => `${containerCode}|despacho|${dispatchBooking ?? 'nobooking'}`,
    [containerCode, dispatchBooking],
  );
  const inspectionDraftKey = useMemo(
    () =>
      isDespachoFlow
        ? despachoCacheKey
        : `${containerCode}|${backupMode}|${draftSessionIdRef.current}`,
    [backupMode, containerCode, despachoCacheKey, isDespachoFlow],
  );

  const uiSnapshotRef = useRef<InspectionUiDraft | null>(null);

  useEffect(() => {
    if (!record) return;
    uiSnapshotRef.current = {
      machineOn,
      otrosOn,
      tapLeftSello,
      tapRightSello,
      producto,
      mediaBySlot,
      sellosDraft,
      scratchSide,
      scratchPaths,
      claseAno,
      claseEstructural,
      claseInterna,
      modeloMaquina,
      tipoRefrigerado,
      operatividad,
      otrosRows,
      firmaPaths,
      fabDateIso: fabDate.toISOString(),
      damages,
      gateInServices,
      selectedChoferId,
      manufactureYearEdit,
    };
  }, [
    record,
    machineOn,
    otrosOn,
    tapLeftSello,
    tapRightSello,
    producto,
    mediaBySlot,
    sellosDraft,
    scratchSide,
    scratchPaths,
    claseAno,
    claseEstructural,
    claseInterna,
    modeloMaquina,
    tipoRefrigerado,
    operatividad,
    otrosRows,
    firmaPaths,
    fabDate,
    damages,
    gateInServices,
    selectedChoferId,
    manufactureYearEdit,
  ]);

  useFocusEffect(
    useCallback(() => {
      if (!record) return;
      const key = inspectionDraftKey;
      const rawAd = route.params.appendedDamage;

      const applySavedWithoutDamages = (saved: InspectionUiDraft) => {
        setMachineOn(saved.machineOn);
        setOtrosOn(saved.otrosOn);
        setTapLeftSello(saved.tapLeftSello);
        setTapRightSello(saved.tapRightSello);
        setProducto(isDespachoFlow && despachoProducto ? despachoProducto : saved.producto);
        setMediaBySlot(saved.mediaBySlot);
        setSellosDraft(saved.sellosDraft);
        setScratchSide(saved.scratchSide);
        setScratchPaths(saved.scratchPaths);
        setClaseAno(saved.claseAno);
        setClaseEstructural(saved.claseEstructural);
        setClaseInterna(saved.claseInterna);
        setModeloMaquina(saved.modeloMaquina);
        setTipoRefrigerado(saved.tipoRefrigerado);
        setOperatividad(saved.operatividad);
        setOtrosRows(saved.otrosRows);
        setFirmaPaths(saved.firmaPaths);
        const parsedFab = new Date(saved.fabDateIso);
        if (!Number.isNaN(parsedFab.getTime())) setFabDate(parsedFab);
        setGateInServices(
          isDespachoFlow && record
            ? normalizeDespachoGateInServices(saved.gateInServices, record.containerCode)
            : saved.gateInServices,
        );
        setSelectedChoferId(saved.selectedChoferId ?? 'turno');
        setManufactureYearEdit(saved.manufactureYearEdit ?? record.manufactureYear ?? '');
      };

      const applySavedFull = (saved: InspectionUiDraft) => {
        applySavedWithoutDamages(saved);
        setDamages(saved.damages);
      };

      const saved = isDespachoFlow ? getInspectionDraft(key) : takeInspectionDraft(key);

      if (saved) {
        if (rawAd && backupMode !== 'despacho') {
          applySavedWithoutDamages(saved);
          setDamages(() => {
            const next = [...saved.damages];
            if (!next.some((d) => d.id === rawAd.id)) next.push(rawAd);
            return next;
          });
        } else {
          applySavedFull(saved);
        }
      } else if (rawAd && backupMode !== 'despacho') {
        setDamages((prev) => (prev.some((d) => d.id === rawAd.id) ? prev : [...prev, rawAd]));
      }

      if (rawAd) {
        navigation.setParams({ appendedDamage: undefined });
      }

      return () => {
        queueMicrotask(() => {
          if (uiSnapshotRef.current) putInspectionDraft(key, uiSnapshotRef.current);
        });
      };
    }, [backupMode, inspectionDraftKey, navigation, record, route.params.appendedDamage, isDespachoFlow, despachoProducto]),
  );

  useEffect(() => {
    getInspectionRecord(containerCode)
      .then((r) => {
        setRecord(r);
        const parsed = parseEsDateInput(r.fechaFabMaquina);
        if (parsed) setFabDate(parsed);
        else {
          const y = Number(r.manufactureYear);
          if (Number.isFinite(y) && y > 1950) setFabDate(new Date(y, 0, 1));
        }
        const stored = getContainerProduct(r.containerCode);
        if (isDespachoFlow && despachoProducto) {
          setProducto(despachoProducto);
        } else if (stored) {
          setProducto(stored);
        }
        setManufactureYearEdit(r.manufactureYear ?? '');
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false));
  }, [containerCode, isDespachoFlow, despachoProducto]);

  useEffect(() => {
    setSelectedChoferId('turno');
  }, [containerCode]);

  useEffect(() => {
    if (!record || !isDespachoFlow) return;
    if (dispatchTipoRefrigerado) {
      setTipoRefrigerado(dispatchTipoRefrigerado);
    } else {
      setTipoRefrigerado((v) => v || record.tipoRefrigerado || 'CA');
    }
    if (despachoProducto) {
      setProducto(despachoProducto);
    }
  }, [record, isDespachoFlow, dispatchTipoRefrigerado, despachoProducto]);

  useEffect(() => {
    if (record?.containerCode) {
      navigation.setOptions({ title: record.containerCode });
    }
  }, [record?.containerCode, navigation]);

  /** Contexto + parámetro de ruta (clave en web) + sessionStorage vía resolveDemoProfile */
  const resolvedInspectionProfile =
    resolveDemoProfile(profile) ?? demoProfileParam ?? null;
  const rfs3LiteUi = resolvedInspectionProfile === 'rfs3';
  const despachoRfs1Ui = isDespachoFlow && !rfs3LiteUi;

  const structuralPoints = useMemo(() => {
    const mapped = EIGHT_POINTS.map((p) =>
      p.id === 'tf' && rfs3LiteUi ? { ...p, label: 'Plywood' } : p,
    );
    if (!rfs3LiteUi) return mapped;
    const i = mapped.findIndex((p) => p.id === 'rp');
    if (i < 0) return [...mapped, RFS3_FRONT_PANEL_ROW];
    return [...mapped.slice(0, i + 1), RFS3_FRONT_PANEL_ROW, ...mapped.slice(i + 1)];
  }, [rfs3LiteUi]);

  const machinePartsForUi = backupMode === 'despacho' ? MACHINE_PARTS_DISPATCH : MACHINE_PARTS;

  const backupSegmentsForUi = backupMode === 'despacho' ? BACKUP_SEGMENTS_DESPACHO : BACKUP_SEGMENTS_INSPECCION;

  const inspectionCompletion = useMemo(
    () =>
      buildInspectionCompletion({
        mediaBySlot,
        structuralPoints,
        machinePartsForUi,
        rfs3LiteUi,
        t,
      }),
    [mediaBySlot, structuralPoints, machinePartsForUi, rfs3LiteUi, t],
  );

  const completado8 = inspectionCompletion.complete;

  const choferOpciones = useMemo((): ChoferOpcion[] => {
    if (!record) return [];
    const turno: ChoferOpcion = {
      id: 'turno',
      cedula: record.turnoChoferCedula ?? '',
      nombre: record.turnoChoferNombre ?? '',
      placa: record.turnoChoferPlaca ?? '',
    };
    return [turno, ...MOCK_CHOFER_OPCIONES_EXTRA];
  }, [record]);

  const choferModalLabels = useMemo(
    () =>
      choferOpciones.map((o, i) =>
        i === 0
          ? `${t('insp.chofer.etiquetaTurno')}: ${
              formatChoferLineFromParts(o.cedula, o.nombre, o.placa) || t('insp.chofer.sinDatos')
            }`
          : formatChoferLineFromParts(o.cedula, o.nombre, o.placa) || t('insp.chofer.sinDatos'),
      ),
    [choferOpciones, t],
  );

  const datosChoferLine = useMemo(() => {
    const row =
      choferOpciones.find((o) => o.id === selectedChoferId) ?? choferOpciones.find((o) => o.id === 'turno');
    if (!row) return '';
    return formatChoferLineFromParts(row.cedula, row.nombre, row.placa);
  }, [choferOpciones, selectedChoferId]);

  useEffect(() => {
    if (choferOpciones.length > 0 && !choferOpciones.some((o) => o.id === selectedChoferId)) {
      setSelectedChoferId('turno');
    }
  }, [choferOpciones, selectedChoferId]);

  const operatividadLabelToKey = useMemo(() => {
    const m: Record<string, OperatividadKey> = {};
    for (const k of OPERATIVIDAD_KEYS) {
      m[t(`insp.operativ.${k}`)] = k;
    }
    return m;
  }, [t]);

  const pickMetaResolved = useMemo(() => {
    if (!pickTarget) return null;
    if (pickTarget === 'operatividad') {
      return {
        title: t('insp.field.operatividad'),
        hint: t('insp.placeholder.select'),
        options: OPERATIVIDAD_KEYS.map((k) => t(`insp.operativ.${k}`)),
      };
    }
    return getPickMeta(pickTarget);
  }, [pickTarget, t]);

  const serviceTypeOptions = useMemo(
    () => gateInServiceTypesForProfile(rfs3LiteUi).map((k) => labelGateInServiceType(t, k)),
    [t, rfs3LiteUi],
  );
  const serviceLabelToTypeKey = useMemo(() => {
    const m = new Map<string, GateInServiceTypeKey>();
    for (const k of gateInServiceTypesForProfile(rfs3LiteUi)) {
      m.set(labelGateInServiceType(t, k), k);
    }
    return m;
  }, [t, rfs3LiteUi]);

  useEffect(() => {
    if (!record?.containerCode) return;
    const key = `${record.containerCode}|${backupMode}`;
    if (backupMode === 'despacho') {
      lastGateInHydrateKey = key;
      setDamages(record.gateInDamages ?? []);
      setOperatividad('operativo');
      const rawSvcs = record.gateInServices ?? [];
      setGateInServices(
        normalizeDespachoGateInServices(
          rawSvcs.filter((s) => isGateInServiceTypeKey(s.serviceType)),
          record.containerCode,
        ),
      );
      return;
    }
    if (lastGateInHydrateKey === key) {
      return;
    }
    lastGateInHydrateKey = key;
    setDamages([]);
    setOperatividad('');
    setGateInServices([]);
  }, [record, backupMode]);

  /** Debe ir antes de cualquier return: si no, el número de hooks cambia entre “cargando” y “listo”. */
  useEffect(() => {
    setViewer((v) => {
      if (!v) return v;
      return {
        ...v,
        columns: v.columns.map((c) => ({
          ...c,
          items: [...(mediaBySlot[v.slotByColumnId[c.id]] ?? [])],
        })),
      };
    });
  }, [mediaBySlot]);

  const flowSubtitle = backupMode === 'despacho' ? t('insp.flow.dispatch') : t('insp.flow.inspection');
  const scratchLocked = backupMode === 'inspeccion';
  const claseInputsLocked = backupMode === 'despacho';

  const pointInfoTitle = useMemo(() => {
    if (!pointInfoId) return '';
    if (pointInfoId.startsWith('front:')) {
      const sid = pointInfoId.slice(6);
      const sub = FRONT_SUBROWS.find((s) => s.id === sid);
      return sub ? t(sub.labelKey) : 'Front Panel';
    }
    return structuralPoints.find((p) => p.id === pointInfoId)?.label ?? 'Punto de inspección';
  }, [pointInfoId, structuralPoints, t]);

  const pointInfoBody = useMemo(() => {
    if (!pointInfoId) return '';
    if (pointInfoId.startsWith('front:')) {
      const sid = pointInfoId.slice(6);
      return FRONT_POINT_DEMO[sid] ?? '';
    }
    if (pointInfoId === 'tf' && rfs3LiteUi) return POINT_DEMO_PLYWOOD;
    return POINT_DEMO[pointInfoId] ?? '';
  }, [pointInfoId, rfs3LiteUi]);

  const openSeteoPhotos = useCallback(async () => {
    const uris = await getSeteoPhotoUris(containerCode);
    if (uris.length === 0) {
      Alert.alert(t('despacho.servicios.sinFotos'));
      return;
    }
    setViewer({
      headline: t('despacho.verFotosSeteo'),
      columns: [
        {
          id: 'seteo',
          label: t('common.fotos'),
          items: uris.map((uri, i) => ({ id: `seteo-${i}`, uri, kind: 'photo' as const })),
        },
      ],
      slotByColumnId: {},
    });
  }, [containerCode, t]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color={BLUE} />
        <Text style={styles.muted}>Cargando inspección...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>{error}</Text>
      </View>
    );
  }

  if (!record) {
    return (
      <View style={styles.center}>
        <Text style={styles.muted}>Sin datos.</Text>
      </View>
    );
  }

  const appendMedia = (slot: string, item: CapturedMedia) => {
    setMediaBySlot((prev) => {
      const existing = [...(prev[slot] ?? [])];
      if (item.kind === 'photo') {
        if (
          isInspectionEvidencePhotoSlot(slot) &&
          countPhotos(existing) >= MAX_PHOTOS_PER_EVIDENCE_SLOT
        ) {
          queueMicrotask(() =>
            Alert.alert(t('insp.fotosMax.title'), t('insp.fotosMax.body')),
          );
          return prev;
        }
      }
      const list = [...existing, item];
      if (item.kind === 'photo' && isInspectionEvidencePhotoSlot(slot)) {
        const pics = countPhotos(list);
        if (pics === 1) {
          queueMicrotask(() =>
            Alert.alert(
              t('insp.fotosObligatorias.title'),
              t('insp.fotosObligatorias.body'),
            ),
          );
        }
      }
      return { ...prev, [slot]: list };
    });
  };

  const removeMedia = (slot: string, mediaId: string) => {
    setMediaBySlot((prev) => ({
      ...prev,
      [slot]: (prev[slot] ?? []).filter((m) => m.id !== mediaId),
    }));
  };

  const handleCapturePhoto = async (slot: string) => {
    const shot = await capturePhoto();
    if (!shot?.uri) return;
    appendMedia(slot, { id: newMediaId(), uri: shot.uri, kind: 'photo' });
  };

  const handleCaptureVideo = async (
    slot: string,
    rule: Parameters<typeof captureVideo>[0] = { kind: 'optional' },
  ) => {
    const vid = await captureVideo(rule);
    if (!vid?.uri) return;
    appendMedia(slot, {
      id: newMediaId(),
      uri: vid.uri,
      kind: 'video',
      durationMs: vid.durationMs,
    });
  };

  const openScratch = (side: ScratchSideKey) => {
    if (scratchLocked) {
      Alert.alert(t('insp.scratch.notAvailableTitle'), t('insp.scratch.notAvailableBody'));
      return;
    }
    setScratchSide(side);
    setScratchOpen(true);
  };

  const openEightViewer = (row: ReeferEightPointRow) => {
    const showI = row.layout === 'both' || row.layout === 'internoOnly';
    const showE = row.layout === 'both' || row.layout === 'externoOnly';
    const columns: MediaEvidenceColumn[] = [];
    const slotByColumnId: Record<string, string> = {};
    if (showI) {
      columns.push({
        id: 'interno',
        label: 'Interno',
        items: [...(mediaBySlot[slotEight(row.id, 'interno')] ?? [])],
      });
      slotByColumnId.interno = slotEight(row.id, 'interno');
    }
    if (showE) {
      columns.push({
        id: 'externo',
        label: 'Externo',
        items: [...(mediaBySlot[slotEight(row.id, 'externo')] ?? [])],
      });
      slotByColumnId.externo = slotEight(row.id, 'externo');
    }
    setViewer({ headline: row.label, columns, slotByColumnId });
  };

  const openFrontViewer = (sr: ReeferFrontSubRow & { labelKey?: string }) => {
    const slot = slotFront(sr.id);
    const colId = 'ev';
    const headline = sr.labelKey ? t(sr.labelKey) : sr.label;
    setViewer({
      headline,
      columns: [{ id: colId, label: t('common.evidencia'), items: [...(mediaBySlot[slot] ?? [])] }],
      slotByColumnId: { [colId]: slot },
    });
  };

  const openMachineViewer = (partId: string, label: string) => {
    const slot = slotMachine(partId);
    const colId = 'ev';
    setViewer({
      headline: label,
      columns: [{ id: colId, label: 'Evidencia', items: [...(mediaBySlot[slot] ?? [])] }],
      slotByColumnId: { [colId]: slot },
    });
  };

  const openTapViewer = (sideLabel: string, tapKey: 'left' | 'right') => {
    const slot = slotTap(tapKey);
    const colId = 'ev';
    setViewer({
      headline: `Tapa (${sideLabel})`,
      columns: [{ id: colId, label: 'Evidencia', items: [...(mediaBySlot[slot] ?? [])] }],
      slotByColumnId: { [colId]: slot },
    });
  };

  const openBackupSegmentViewer = (seg: { id: string; labelKey: string }) => {
    const slot = slotBackupSegment(seg.id);
    const colId = 'bk';
    setViewer({
      headline: `${t('insp.section.anexo')} · ${t(seg.labelKey)}`,
      columns: [{ id: colId, label: t('common.archivos'), items: [...(mediaBySlot[slot] ?? [])] }],
      slotByColumnId: { [colId]: slot },
    });
  };

  const viewerDelete = (colId: string, mediaId: string) => {
    if (!viewer) return;
    const slot = viewer.slotByColumnId[colId];
    if (!slot) return;
    removeMedia(slot, mediaId);
    setViewer((v) =>
      !v
        ? v
        : {
            ...v,
            columns: v.columns.map((c) =>
              c.id === colId ? { ...c, items: c.items.filter((m) => m.id !== mediaId) } : c,
            ),
          },
    );
  };

  const viewerRetakePhoto = async (colId: string, mediaId: string) => {
    if (!viewer) return;
    const slot = viewer.slotByColumnId[colId];
    if (!slot) return;
    removeMedia(slot, mediaId);
    await handleCapturePhoto(slot);
  };

  const viewerRetakeVideo = async (colId: string, mediaId: string) => {
    if (!viewer) return;
    const slot = viewer.slotByColumnId[colId];
    if (!slot) return;
    removeMedia(slot, mediaId);
    await handleCaptureVideo(slot);
  };

  const onPickValue = (value: string) => {
    switch (pickTarget) {
      case 'claseAno':
        setClaseAno(value);
        break;
      case 'claseEst':
        setClaseEstructural(value);
        break;
      case 'claseInt':
        setClaseInterna(value);
        break;
      case 'modeloMaq':
        setModeloMaquina(value);
        break;
      case 'tipoRef':
        setTipoRefrigerado(value);
        break;
      default:
        break;
    }
    setPickTarget(null);
  };

  const handleModalPick = (value: string) => {
    if (pickTarget === 'operatividad') {
      const key = operatividadLabelToKey[value];
      if (key) {
        setOperatividad(key);
        if (key === 'operativo') setDamages([]);
      }
      setPickTarget(null);
      return;
    }
    onPickValue(value);
  };

  const openServiceAddModal = () => {
    setServiceDraftType('');
    setServiceDraftPhotoUri(undefined);
    setServiceTypePickOpen(false);
    setServiceAddOpen(true);
  };

  const closeServiceAddModal = () => {
    setServiceAddOpen(false);
    setServiceTypePickOpen(false);
    setServiceDraftType('');
    setServiceDraftPhotoUri(undefined);
  };

  const confirmServiceAdd = () => {
    if (!serviceDraftType) {
      Alert.alert(t('insp.servicio.eligeTipo'), t('insp.placeholder.select'));
      return;
    }
    if (!serviceDraftPhotoUri) {
      Alert.alert(t('insp.fotosObligatorias.title'), t('insp.servicio.fotoRequerida'));
      return;
    }
    if (backupMode === 'inspeccion') {
      setGateInServices((prev) => [
        ...prev,
        {
          id: newGateInServiceId(),
          serviceType: serviceDraftType,
          gateInPhotoUri: serviceDraftPhotoUri,
        },
      ]);
    } else {
      setGateInServices((prev) => [
        ...prev,
        {
          id: newGateInServiceId(),
          serviceType: serviceDraftType,
          dispatchPhotoUri: serviceDraftPhotoUri,
        },
      ]);
    }
    closeServiceAddModal();
  };

  const captureServiceDraftPhoto = async () => {
    const shot = await capturePhoto();
    if (shot?.uri) setServiceDraftPhotoUri(shot.uri);
  };

  const captureDispatchPhotoForService = async (serviceId: string) => {
    const shot = await capturePhoto();
    if (!shot?.uri) return;
    setGateInServices((prev) =>
      prev.map((s) => (s.id === serviceId ? { ...s, dispatchPhotoUri: shot.uri } : s)),
    );
  };

  const addOtrosRow = () => {
    setOtrosRows((r) => [...r, { id: `otr-${Date.now()}`, componente: '' }]);
  };

  const onSelectProducto = (value: string) => {
    if (isDespachoFlow) return;
    setProducto(value);
    if (record?.containerCode) setContainerProduct(record.containerCode, value);
    setProductPickerOpen(false);
  };

  const openOtrosEvidenceViewer = (row: OtrosRow) => {
    const slot = slotOtros(row.id);
    const colId = 'ev';
    const labelPick = row.componente || '(Sin componente)';
    setViewer({
      headline: `${labelPick} · Evidencia`,
      columns: [{ id: colId, label: 'Evidencia', items: [...(mediaBySlot[slot] ?? [])] }],
      slotByColumnId: { [colId]: slot },
    });
  };

  const operKey = normalizeOperatividadKey(operatividad);
  const operElegida = operKey !== '';
  const operativoSel = operKey === 'operativo';
  const despachoDamagesReadonly = isDespachoFlow && !despachoRfs1Ui;
  const dañoPuedeAgregar = !isDespachoFlow || despachoRfs1Ui;
  const verDanosDisabled = damages.length === 0 || operativoSel;

  const showCompletionGapsAlert = (
    context: 'guardar' | 'confirmar' | 'completado' = 'guardar',
  ) => {
    if (inspectionCompletion.complete) return;
    const lines = formatInspectionEvidenceGaps(inspectionCompletion.gaps, t);
    const { pointsTotal, pointsIncomplete } = inspectionCompletion;

    let title = t('insp.evidencia.pendienteTitulo');
    let intro = t('insp.evidencia.guardarIntro', { n: pointsTotal });

    if (context === 'confirmar') {
      intro = isDespachoFlow
        ? t('insp.evidencia.confirmarIntroDespacho', { n: pointsTotal })
        : t('insp.evidencia.confirmarIntroInspeccion', { n: pointsTotal });
      if (pointsIncomplete > 0) {
        intro += `\n\n${t('insp.evidencia.confirmarFaltanPuntos', {
          faltan: pointsIncomplete,
          total: pointsTotal,
        })}`;
      }
    } else if (context === 'completado') {
      intro = t('insp.evidencia.completadoIntro', { n: pointsTotal });
    }

    const body = lines.length > 0 ? `${intro}\n\n${lines.join('\n')}` : intro;
    Alert.alert(title, body, [{ text: 'OK' }]);
  };

  const sellosDispatchSlot = (
    <>
      <Text style={styles.sectionTitleDispatch}>{t('despacho.section.sellos')}</Text>
      <PrimaryBtn
        label={t('insp.btn.agregarSello')}
        onPress={() => {
          setSellosDraft([...(mediaBySlot[SLOT_SELLOS] ?? [])]);
          setSellosOpen(true);
        }}
      />
    </>
  );

  const dispatchPanelBase = {
    containerCode: record.containerCode,
    isReefer: !rfs3LiteUi,
    producto: isDespachoFlow ? despachoProducto : producto,
    tipoRefrigerado,
    onTipoRefrigeradoChange: setTipoRefrigerado,
    seteoStatus: dispatchSeteoStatus,
    onVerFotosSeteo: () => void openSeteoPhotos(),
    sellosSlot: sellosDispatchSlot,
    productoEditable: false,
    onProductoPress: undefined,
  };

  const normalizeNavieraReporte = (line: string) => {
    const u = line.toUpperCase();
    if (u.includes('SEABOARD')) return 'SEABOARD';
    if (u.includes('ONE')) return 'ONE';
    return line;
  };

  return (
    <>
      <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
        <Text style={styles.headerCode}>{record.containerCode}</Text>
        <Text style={styles.headerTitle}>{t('insp.header.info')}</Text>
        <Text style={styles.headerSub}>ISO 9897 Standard documents · {flowSubtitle}</Text>

        <InfoStripe text={record.criterionSeaboard} />
        <InfoStripe text={record.criterionOne} />

        {despachoRfs1Ui ? (
          <>
            <SectionTitle title={t('insp.section.identificacion')} />
            <Row>
              <Field label={t('insp.field.codigo')} value={record.containerCode} />
              <Field label={t('insp.field.naviera')} value={record.shippingLine} />
            </Row>

            <SectionTitle title={t('insp.section.especs')} />
            <Row>
              <Field label={t('insp.field.maxGross')} value={record.maxGrossKg} />
              <Field label={t('insp.field.maxPayload')} value={record.maxPayloadKg} />
            </Row>
            <Row>
              <Field label={t('insp.field.tare')} value={record.tareKg} />
              <View style={styles.fieldWrap}>
                <Text style={styles.label}>{t('insp.field.year')}</Text>
                <TextInput
                  style={styles.input}
                  value={manufactureYearEdit}
                  onChangeText={(txt) =>
                    setManufactureYearEdit(txt.replace(/[^\d]/g, '').slice(0, 4))
                  }
                  keyboardType="number-pad"
                  maxLength={4}
                  placeholderTextColor="#94A3B8"
                  placeholder={record.manufactureYear}
                />
              </View>
            </Row>

            <Row>
              <SelectCell
                label={t('insp.field.modelo')}
                placeholder={PLACEHOLDER_MODELO_MAQ}
                value={modeloMaquina}
                disabled
                onPress={() => {}}
              />
              <SelectCell
                label={t('insp.field.tipoRef')}
                placeholder={PLACEHOLDER_TIPO_REF}
                value={tipoRefrigerado}
                disabled={false}
                onPress={() => setPickTarget('tipoRef')}
              />
            </Row>

            <DispatchDespachoPanel {...dispatchPanelBase} parts={['sellos']} />
          </>
        ) : isDespachoFlow ? (
          <>
            <DispatchDespachoPanel
              {...dispatchPanelBase}
              parts={['machine', 'sellos', 'gateInDamages']}
            />
            <SectionTitle title={t('insp.field.operatividad')} />
            <Text style={styles.claseLockedHint}>{t('insp.dano.dispatchOperReadonly')}</Text>
            <SelectCell
              label=""
              placeholder={t('insp.placeholder.select')}
              value={labelOperatividad(t, operKey)}
              disabled
              onPress={() => {}}
              fullWidth
            />
          </>
        ) : null}

        {!isDespachoFlow ? (
        <>
        <SectionTitle title={t('insp.section.identificacion')} />
        <Row>
          <Field label={t('insp.field.codigo')} value={record.containerCode} />
          <Field label={t('insp.field.naviera')} value={record.shippingLine} />
        </Row>

        <SectionTitle title={t('insp.section.especs')} />
        <Row>
          <Field label={t('insp.field.maxGross')} value={record.maxGrossKg} />
          <Field label={t('insp.field.maxPayload')} value={record.maxPayloadKg} />
        </Row>
        <Row>
          <Field label={t('insp.field.tare')} value={record.tareKg} />
          <View style={styles.fieldWrap}>
            <Text style={styles.label}>{t('insp.field.year')}</Text>
            <TextInput
              style={styles.input}
              value={manufactureYearEdit}
              onChangeText={(txt) => setManufactureYearEdit(txt.replace(/[^\d]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              placeholderTextColor="#94A3B8"
              placeholder={record.manufactureYear}
            />
            <Text style={styles.yearFieldHint}>{t('insp.field.yearEditableHint')}</Text>
          </View>
        </Row>

        <SectionTitle title={t('insp.section.clase')} />
        <Text style={styles.claseLockedHint}>
          {claseInputsLocked ? t('insp.clase.lockedHint') : t('insp.clase.editableHint')}
        </Text>
        <Row>
          <SelectCell
            label={t('insp.field.claseAno')}
            placeholder={PLACEHOLDER_CLASE_LETRA}
            value={claseAno}
            disabled={claseInputsLocked}
            onPress={() => setPickTarget('claseAno')}
          />
          <SelectCell
            label={t('insp.field.claseEst')}
            placeholder={PLACEHOLDER_CLASE_LETRA}
            value={claseEstructural}
            disabled={claseInputsLocked}
            onPress={() => setPickTarget('claseEst')}
          />
        </Row>
        <Row>
          <SelectCell
            label={t('insp.field.claseInt')}
            placeholder={PLACEHOLDER_CLASE_LETRA}
            value={claseInterna}
            disabled={claseInputsLocked}
            onPress={() => setPickTarget('claseInt')}
            fullWidth={rfs3LiteUi}
          />
          {rfs3LiteUi ? null : (
            <SelectCell
              label={t('insp.field.modelo')}
              placeholder={PLACEHOLDER_MODELO_MAQ}
              value={modeloMaquina}
              disabled={claseInputsLocked}
              onPress={() => setPickTarget('modeloMaq')}
            />
          )}
        </Row>
        {rfs3LiteUi ? null : (
          <Row>
            <View style={styles.fieldWrap}>
              <Text style={styles.label}>{t('insp.field.fecha')}</Text>
              <Pressable
                disabled={claseInputsLocked}
                style={[styles.selectLike, claseInputsLocked && styles.selectLocked]}
                onPress={() => {
                  if (!claseInputsLocked) setFabPickerVisible(true);
                }}
              >
                <Text style={styles.selectChosen}>{formatEsDate(fabDate)}</Text>
                <Ionicons name="calendar-outline" size={18} color="#94A3B8" />
              </Pressable>
            </View>
            <SelectCell
              label={t('insp.field.tipoRef')}
              placeholder={PLACEHOLDER_TIPO_REF}
              value={tipoRefrigerado}
              disabled={claseInputsLocked}
              onPress={() => setPickTarget('tipoRef')}
            />
          </Row>
        )}

        </>
        ) : null}

        <Text style={styles.sectionUnderline}>{t('insp.section.visual')}</Text>
        <SectionTitle plain title={t('insp.section.nomenclatura')} />
        <Text style={styles.legend}>{t('insp.legend.text')}</Text>

        <View style={styles.tabRowThree}>
          {(
            [
              ['izq', 'LADO IZQUIERDO'],
              ['der', 'LADO DERECHO'],
              ['puerta', 'PUERTA'],
            ] as const
          ).map(([key, label]) => {
            const k = key as ScratchSideKey;
            const ink = scratchPaths[k]?.length > 0;
            return (
              <Pressable
                key={key}
                onPress={() => openScratch(k)}
                style={[
                  styles.tabCol,
                  scratchLocked && styles.tabLocked,
                  ink && styles.tabDone,
                ]}
              >
                <Text style={[styles.tabText, ink && styles.tabTextDone]}>{label}</Text>
                <View style={styles.tabImageWrap}>
                  <Image
                    source={getScratchImage(k)}
                    style={styles.tabImage}
                    resizeMode="contain"
                  />
                </View>
              </Pressable>
            );
          })}
        </View>
        <Text style={styles.tabHint}>
          {scratchLocked ? t('insp.scratch.locked') : t('insp.scratch.editable')}
        </Text>

        <SectionTitle
          title={rfs3LiteUi ? t('insp.section.points7') : t('insp.section.points8')}
        />
        {structuralPoints.map((p) => (
          <EightPointCard
            key={p.id}
            row={p}
            profile={resolvedInspectionProfile}
            mediaBySlot={mediaBySlot}
            onOpenVer={() => openEightViewer(p)}
            onPhoto={(side) => void handleCapturePhoto(slotEight(p.id, side))}
            onVideo={(side) => void handleCaptureVideo(slotEight(p.id, side))}
          />
        ))}

        {!rfs3LiteUi ? (
          <>
            <FrontPanelBlock
              profile={resolvedInspectionProfile}
              mediaBySlot={mediaBySlot}
              onOpenVer={openFrontViewer}
              onPhoto={(id) => void handleCapturePhoto(slotFront(id))}
              onVideo={(id) => void handleCaptureVideo(slotFront(id))}
            />

            <MachineBlock
              machineParts={machinePartsForUi}
              machineOn={machineOn}
              setMachineOn={setMachineOn}
              mediaBySlot={mediaBySlot}
              onOpenMachineViewer={openMachineViewer}
              onMachinePhoto={(partId) => void handleCapturePhoto(slotMachine(partId))}
              otrosRows={otrosRows}
              otrosOn={otrosOn}
              setOtrosOn={setOtrosOn}
              onPickOtros={(rowId) => setPickOtrosRowId(rowId)}
              onOtrosPhoto={(rowId) => void handleCapturePhoto(slotOtros(rowId))}
              onOpenOtrosViewer={openOtrosEvidenceViewer}
              onAddOtros={addOtrosRow}
            />

            <SectionTitle title={t('insp.section.tap')} />
            <View style={styles.frontBlock}>
              <TapRow
                label="Left"
                sello={tapLeftSello}
                onSello={setTapLeftSello}
                media={mediaBySlot[slotTap('left')]}
                onOpenVer={() => openTapViewer('Left', 'left')}
                onPhoto={() => void handleCapturePhoto(slotTap('left'))}
                onVideo={() => void handleCaptureVideo(slotTap('left'))}
              />
              <TapRow
                label="Right"
                sello={tapRightSello}
                onSello={setTapRightSello}
                media={mediaBySlot[slotTap('right')]}
                onOpenVer={() => openTapViewer('Right', 'right')}
                onPhoto={() => void handleCapturePhoto(slotTap('right'))}
                onVideo={() => void handleCaptureVideo(slotTap('right'))}
              />
            </View>
          </>
        ) : null}

        <View style={styles.videoGeneral}>
          <Text style={styles.vgLabel}>Video General</Text>
          <PrimaryBtnSmall
            label={t('insp.btn.grabarVideo')}
            onPress={() => void handleCaptureVideo(SLOT_VIDEO_GENERAL)}
          />
          <VerBtn
            label={t('insp.btn.verVideo')}
            disabled={(mediaBySlot[SLOT_VIDEO_GENERAL] ?? []).filter((m) => m.kind === 'video').length === 0}
            onPress={() => setVideoGeneralOpen(true)}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.eliminar')}
            style={[
              styles.iconTile,
              (mediaBySlot[SLOT_VIDEO_GENERAL] ?? []).filter((m) => m.kind === 'video').length === 0 && { opacity: 0.4 },
            ]}
            disabled={(mediaBySlot[SLOT_VIDEO_GENERAL] ?? []).filter((m) => m.kind === 'video').length === 0}
            onPress={() => {
              setMediaBySlot((prev) => ({
                ...prev,
                [SLOT_VIDEO_GENERAL]: (prev[SLOT_VIDEO_GENERAL] ?? []).filter((m) => m.kind !== 'video'),
              }));
              setVideoGeneralOpen(false);
            }}
          >
            <Ionicons name="trash-outline" size={18} color="#fff" />
          </Pressable>
        </View>
        <Text style={styles.vgHint}>
          {rfs3LiteUi ? t('insp.video.opcional') : t('insp.video.obligatorioReefer')}
        </Text>
        <View style={styles.rowBetween}>
          <Text style={styles.boldSm}>
            {rfs3LiteUi ? t('insp.completado.7') : t('insp.completado.8')}
          </Text>
          <View style={styles.noSiWrap}>
            <Text style={styles.noSiTxt}>{t('common.no')}</Text>
            <Switch
              value={completado8}
              onValueChange={(value) => {
                if (value && !inspectionCompletion.complete) {
                  showCompletionGapsAlert('completado');
                }
              }}
            />
            <Text style={styles.noSiTxt}>{t('common.si')}</Text>
          </View>
        </View>

        {rfs3LiteUi && !despachoRfs1Ui && !isDespachoFlow ? (
          <View style={styles.fieldWrapFull}>
            <Text style={styles.label}>{t('insp.field.producto')}</Text>
            <Pressable
              disabled={claseInputsLocked}
              style={[styles.selectLike, claseInputsLocked && styles.selectLocked]}
              onPress={() => {
                if (!claseInputsLocked) setProductPickerOpen(true);
              }}
            >
              <Text style={producto ? styles.selectChosen : styles.placeholder}>
                {producto || PLACEHOLDER_PRODUCTO}
              </Text>
              <Ionicons
                name={claseInputsLocked ? 'lock-closed-outline' : 'chevron-down'}
                size={18}
                color="#94A3B8"
              />
            </Pressable>
            <Text style={styles.claseLockedHint}>
              {claseInputsLocked
                ? t('insp.producto.lockedHint')
                : t('insp.producto.editableHint')}
            </Text>
          </View>
        ) : null}

        {isDespachoFlow && despachoProducto ? (
          <View style={styles.fieldWrapFull}>
            <Field label={t('insp.field.producto')} value={despachoProducto} disabled />
          </View>
        ) : null}

        {despachoRfs1Ui ? (
          <DispatchDespachoPanel {...dispatchPanelBase} parts={['gateInDamages']} />
        ) : null}

        {!isDespachoFlow || despachoRfs1Ui ? (
        <>
        <SectionTitle title={t('insp.field.operatividad')} />
        <SelectCell
          label=""
          placeholder={t('insp.placeholder.select')}
          value={labelOperatividad(t, operKey)}
          disabled={false}
          onPress={() => setPickTarget('operatividad')}
          fullWidth
        />

        <SectionTitle
          title={
            despachoRfs1Ui ? t('insp.section.descripcionDanos') : t('insp.section.damages')
          }
        />
        <Text style={styles.boldSm}>{t('insp.dano.registrados', { n: damages.length })}</Text>
        {!operElegida ? (
          <Text style={styles.muted}>{t('insp.dano.eligeOperatividad')}</Text>
        ) : null}
        {despachoDamagesReadonly ? (
          <Text style={styles.claseLockedHint}>{t('insp.dano.dispatchListaInspeccion')}</Text>
        ) : null}
        <View style={styles.damageRegisteredBox}>
          {damages.length === 0 ? (
            <Text style={styles.textDark}>{t('insp.dano.sin')}</Text>
          ) : (
            damages.map((d) => (
              <View key={d.id} style={styles.damageLine}>
                {d.photoUri ? (
                  <Image
                    source={{ uri: d.photoUri }}
                    style={styles.damagePhotoThumb}
                    accessibilityIgnoresInvertColors
                  />
                ) : null}
                <Text style={[styles.textDark, styles.damageRowText]} numberOfLines={4}>
                  {d.summary}
                </Text>
                {!despachoDamagesReadonly && !operativoSel ? (
                  <Pressable
                    hitSlop={10}
                    onPress={() => setDamagePendingDelete(d.id)}
                    style={styles.trashFab}
                    accessibilityRole="button"
                    accessibilityLabel={t('common.eliminar')}
                  >
                    <Ionicons name="trash-outline" size={20} color="#B91C1C" />
                  </Pressable>
                ) : null}
              </View>
            ))
          )}
        </View>
        <View style={styles.rowBetween}>
          <VerBtn
            label={t('insp.btn.verDanos')}
            disabled={verDanosDisabled}
            onPress={() => setDamagesModalOpen(true)}
          />
          <PrimaryBtnSmall
            label={t('insp.btn.agregarDano')}
            disabled={!dañoPuedeAgregar}
            onPress={() =>
              navigation.navigate('AgregarDaño', {
                containerCode: record.containerCode,
                backupMode,
                demoProfile: resolvedInspectionProfile ?? undefined,
              })
            }
          />
        </View>

        </>
        ) : null}

        {despachoRfs1Ui ? (
          <DispatchDespachoPanel {...dispatchPanelBase} parts={['machine']} />
        ) : null}

        <SectionTitle title={t('insp.section.anexo')} />
        <View style={styles.backupTable}>
          {backupSegmentsForUi.map((seg, idx) => {
            const slot = slotBackupSegment(seg.id);
            const items = mediaBySlot[slot];
            const photos = countPhotos(items);
            const segLabel = t(seg.labelKey);
            return (
              <View
                key={seg.id}
                style={[styles.backupTableRow, idx === 0 && styles.backupTableRowFirst]}
              >
                <View style={styles.backupTableLabelCol}>
                  <Text style={styles.backupTableLabel}>{segLabel}</Text>
                  <Text style={styles.backupTableCount}>
                    {photos} {photos === 1 ? t('common.foto') : t('common.fotos')}
                  </Text>
                </View>
                <View style={styles.backupTableActions}>
                  <Pressable
                    style={styles.iconTile}
                    accessibilityRole="button"
                    accessibilityLabel={`${t('insp.btn.tomarFoto')} · ${segLabel}`}
                    onPress={() => void handleCapturePhoto(slot)}
                  >
                    <Ionicons name="camera" size={18} color="#fff" />
                  </Pressable>
                  <VerBtn
                    label={t('insp.btn.ver')}
                    disabled={photos === 0}
                    onPress={() => openBackupSegmentViewer(seg)}
                  />
                </View>
              </View>
            );
          })}
        </View>

        {despachoRfs1Ui ? (
          <>
            <SectionTitle title={t('insp.section.respaldoDespacho')} />
            <View style={styles.respaldoDespachoRow}>
              <PrimaryBtnSmall
                label={t('insp.btn.tomarFoto')}
                onPress={() => void handleCapturePhoto(SLOT_DESPACHO_RESPALDO_FOTO)}
              />
              <PrimaryBtnSmall
                label={t('insp.btn.grabarVideo')}
                onPress={() => void handleCaptureVideo(SLOT_DESPACHO_RESPALDO_VIDEO)}
              />
            </View>
          </>
        ) : null}

        <SectionTitle
          title={isDespachoFlow ? t('despacho.serviciosGateIn') : t('insp.section.services')}
        />
        <View style={styles.servicesPanel}>
          {gateInServices.length === 0 ? (
            <Text style={styles.servicesPanelEmpty}>{t('insp.servicio.listaVacia')}</Text>
          ) : (
            gateInServices.map((s, idx) => (
              <View key={s.id} style={styles.serviceRow}>
                <View style={styles.serviceRowHead}>
                  <View style={styles.serviceRowTitleWrap}>
                    <View style={styles.serviceIndexBadge}>
                      <Text style={styles.serviceIndexText}>{idx + 1}</Text>
                    </View>
                    <View style={styles.serviceRowTitleBlock}>
                      <Text style={styles.serviceRowTitle}>
                        {labelGateInServiceType(t, s.serviceType)}
                      </Text>
                      {isDespachoFlow && isLavadoServiceType(s.serviceType) ? (
                        <Text style={styles.serviceEjecutadoBadge}>
                          {t('despacho.ejecutado')}: {t('common.si')}
                        </Text>
                      ) : null}
                    </View>
                  </View>
                  {!isDespachoFlow ? (
                    <Pressable
                      hitSlop={10}
                      onPress={() => setServicePendingDelete(s.id)}
                      style={styles.trashFab}
                      accessibilityRole="button"
                      accessibilityLabel={t('insp.servicio.eliminarAccesible')}
                    >
                      <Ionicons name="trash-outline" size={20} color="#B91C1C" />
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.serviceRowPhotos}>
                  <View style={styles.servicePhotoCol}>
                    <Text style={styles.servicePhotoHint}>{t('insp.servicio.fotoGateIn')}</Text>
                    {s.gateInPhotoUri ? (
                      <Image source={{ uri: s.gateInPhotoUri }} style={styles.serviceThumb} />
                    ) : (
                      <View style={[styles.serviceThumb, styles.serviceThumbPlaceholder]} />
                    )}
                  </View>
                  {isDespachoFlow && s.dispatchPhotoUri ? (
                    <View style={styles.servicePhotoCol}>
                      <Text style={styles.servicePhotoHint}>{t('insp.servicio.fotoDespacho')}</Text>
                      <Image source={{ uri: s.dispatchPhotoUri }} style={styles.serviceThumb} />
                    </View>
                  ) : null}
                </View>
              </View>
            ))
          )}
        </View>
        {isDespachoFlow && rfs3LiteUi && record ? (
          <PruebaLuzDespachoPanel
            contenedor={record.containerCode}
            naviera={normalizeNavieraReporte(record.shippingLine)}
            tipoContenedor="40HC"
            usuarioRegistro={profile ?? 'inspector.rfs'}
            producto={despachoProducto}
            booking={dispatchBooking}
            esReefer={false}
          />
        ) : null}
        {!isDespachoFlow ? (
          <>
            <Text style={styles.lavados}>{t('insp.lavados')}</Text>
            <PrimaryBtn label={t('insp.btn.agregarLavado')} onPress={openServiceAddModal} />
          </>
        ) : null}

        <SectionTitle title={t('insp.section.observaciones')} />
        <TextInput
          placeholder={t('insp.placeholder.observaciones')}
          placeholderTextColor="#94A3B8"
          style={[styles.input, styles.textArea]}
        />

        {!isDespachoFlow || despachoRfs1Ui ? (
        <>
        <SectionTitle title={t('insp.section.datosChofer')} />
        <Text style={styles.claseLockedHint}>{t('insp.chofer.hintSeleccion')}</Text>
        <View style={styles.fieldWrapFull}>
          <SelectCell
            label=""
            placeholder={t('insp.chofer.placeholderElegir')}
            value={datosChoferLine || t('insp.chofer.sinDatos')}
            onPress={() => setChoferPickerOpen(true)}
            fullWidth
          />
        </View>

        <Text style={[styles.boldSm, { marginTop: 16 }]}>{t('insp.field.firma')}</Text>
        <DriverSignaturePad paths={firmaPaths} onChangePaths={setFirmaPaths} />
        </>
        ) : null}

        <Text style={styles.disclaimer}>{t('insp.disclaimer')}</Text>

        <View style={styles.footerRow}>
          <Pressable
            style={styles.footerLeft}
            onPress={() => {
              // Guardar borrador de lo capturado (no exige completar toda la evidencia).
              if (uiSnapshotRef.current) {
                putInspectionDraft(inspectionDraftKey, uiSnapshotRef.current);
              }
              Alert.alert(t('insp.guardar.title'), t('insp.guardar.body'), [
                {
                  text: 'OK',
                  onPress: () => {
                    if (isDespachoFlow) navigation.goBack();
                  },
                },
              ]);
            }}
          >
            <Text style={styles.footerLeftText}>{t('insp.btn.guardar')}</Text>
            <Ionicons name="save-outline" size={18} color="#fff" />
          </Pressable>
          <Pressable
            style={styles.footerRight}
            onPress={() => {
              if (!inspectionCompletion.complete) {
                showCompletionGapsAlert('confirmar');
                return;
              }
              if ((!isDespachoFlow || despachoRfs1Ui) && !operElegida) {
                Alert.alert(
                  t('insp.dano.operatividadRequeridaTitle'),
                  t('insp.dano.operatividadRequeridaBody'),
                );
                return;
              }
              if (isDespachoFlow && rfs3LiteUi) {
                void (async () => {
                  const estado = await fetchPruebaLuzEstadoDespacho({
                    contenedor: record.containerCode,
                    producto: despachoProducto,
                    booking: dispatchBooking,
                    esReefer: false,
                  });
                  if (!despachoPuedeContinuar(estado)) {
                    Alert.alert(
                      t('despacho.pruebaLuz.titulo'),
                      t('despacho.pruebaLuz.bloqueoDespacho'),
                    );
                    return;
                  }
                  // Confirmar = enviar el despacho.
                  if (uiSnapshotRef.current) {
                    putInspectionDraft(inspectionDraftKey, uiSnapshotRef.current);
                  }
                  Alert.alert(t('insp.confirmar.title'), t('insp.confirmar.body'), [
                    {
                      text: 'OK',
                      onPress: () => {
                        clearInspectionDraft(inspectionDraftKey);
                        navigation.goBack();
                      },
                    },
                  ]);
                })();
                return;
              }
              Alert.alert(t('insp.confirmar.title'), t('insp.confirmar.body'), [
                {
                  text: 'OK',
                  onPress: () => {
                    clearInspectionDraft(inspectionDraftKey);
                    navigation.navigate('InspeccionesDry', { backupMode });
                  },
                },
              ]);
            }}
          >
            <Text style={styles.footerRightText}>{t('insp.btn.confirmar')}</Text>
          </Pressable>
        </View>
      </ScrollView>

      <SelectModal
        visible={
          pickTarget !== null &&
          pickMetaResolved !== null &&
          (pickMetaResolved.options?.length ?? 0) > 0
        }
        title={pickMetaResolved?.title}
        placeholderHint={pickMetaResolved?.hint}
        options={pickMetaResolved?.options ?? []}
        onClose={() => setPickTarget(null)}
        onSelect={handleModalPick}
      />

      <Modal visible={serviceAddOpen} transparent animationType="fade" onRequestClose={closeServiceAddModal}>
        <View style={styles.serviceModalBackdrop}>
          <View style={styles.serviceModalCard}>
            <Text style={styles.serviceModalTitle}>
              {backupMode === 'despacho'
                ? t('insp.servicio.modalTitleDespacho')
                : t('insp.servicio.modalTitle')}
            </Text>
            <Text style={styles.label}>{t('insp.servicio.eligeTipo')}</Text>
            <View style={styles.serviceModalTypeRow}>
              <View style={styles.serviceModalSelectCol}>
                <SelectCell
                  label=""
                  placeholder={t('insp.placeholder.select')}
                  value={serviceDraftType ? labelGateInServiceType(t, serviceDraftType) : ''}
                  onPress={() => setServiceTypePickOpen(true)}
                  fullWidth
                />
              </View>
              <Pressable
                style={styles.serviceModalCamTile}
                accessibilityRole="button"
                accessibilityLabel={t('insp.btn.tomarFoto')}
                onPress={() => void captureServiceDraftPhoto()}
              >
                <Ionicons name="camera" size={22} color="#fff" />
              </Pressable>
            </View>
            <Text style={[styles.label, { marginTop: 14 }]}>
              {backupMode === 'despacho'
                ? t('insp.servicio.fotoDespacho')
                : t('insp.servicio.fotoGateIn')}
            </Text>
            <View style={styles.serviceModalPhotoRow}>
              {serviceDraftPhotoUri ? (
                <Image source={{ uri: serviceDraftPhotoUri }} style={styles.serviceDraftThumb} />
              ) : (
                <Text style={styles.serviceModalPhotoHint}>{t('insp.servicio.fotoPreviewHint')}</Text>
              )}
            </View>
            <View style={styles.serviceModalFooter}>
              <Pressable onPress={closeServiceAddModal} style={styles.serviceModalCancel}>
                <Text style={styles.serviceModalCancelText}>{t('common.cancelar')}</Text>
              </Pressable>
              <PrimaryBtnSmall label={t('insp.servicio.confirmar')} onPress={confirmServiceAdd} />
            </View>
          </View>
        </View>
      </Modal>

      <SelectModal
        visible={serviceTypePickOpen}
        title={t('insp.servicio.eligeTipo')}
        placeholderHint={t('insp.placeholder.select')}
        options={[...serviceTypeOptions]}
        onClose={() => setServiceTypePickOpen(false)}
        onSelect={(label) => {
          const k = serviceLabelToTypeKey.get(label);
          if (k) setServiceDraftType(k);
          setServiceTypePickOpen(false);
        }}
      />

      <SelectModal
        visible={choferPickerOpen}
        title={t('insp.chofer.elegirTitulo')}
        placeholderHint={t('insp.placeholder.select')}
        options={[...choferModalLabels]}
        onClose={() => setChoferPickerOpen(false)}
        onSelect={(label) => {
          const idx = choferModalLabels.indexOf(label);
          if (idx >= 0 && choferOpciones[idx]) setSelectedChoferId(choferOpciones[idx].id);
          setChoferPickerOpen(false);
        }}
      />

      <SelectModal
        visible={pickOtrosRowId !== null}
        title="Otros componentes de máquina"
        placeholderHint={PLACEHOLDER_OTROS_COMP}
        options={[...OTROS_COMPONENTES_MAQ_OPTS]}
        onClose={() => setPickOtrosRowId(null)}
        onSelect={(value) => {
          if (!pickOtrosRowId) return;
          setOtrosRows((rows) =>
            rows.map((r) => (r.id === pickOtrosRowId ? { ...r, componente: value } : r)),
          );
          setPickOtrosRowId(null);
        }}
      />

      <SearchableSelectModal
        visible={productPickerOpen}
        title="Producto"
        placeholderHint="Seleccione el producto al que sirve la unidad"
        searchPlaceholder="Buscar producto…"
        options={PRODUCT_OPTIONS}
        onClose={() => setProductPickerOpen(false)}
        onSelect={onSelectProducto}
      />

      {fabPickerVisible && Platform.OS === 'android' ? (
        <DateTimePicker
          value={fabDate}
          mode="date"
          display="default"
          onChange={(ev, date) => {
            setFabPickerVisible(false);
            if (ev.type === 'dismissed') return;
            if (date) setFabDate(date);
          }}
        />
      ) : null}

      {fabPickerVisible && Platform.OS === 'ios' ? (
        <Modal transparent animationType="fade" onRequestClose={() => setFabPickerVisible(false)}>
          <View style={styles.fabModalBackdrop}>
            <View style={styles.fabModalCard}>
              <DateTimePicker
                value={fabDate}
                mode="date"
                display="spinner"
                onChange={(_, date) => {
                  if (date) setFabDate(date);
                }}
              />
              <Pressable style={styles.fabModalOk} onPress={() => setFabPickerVisible(false)}>
                <Text style={styles.fabModalOkText}>{t('insp.btn.listo')}</Text>
              </Pressable>
            </View>
          </View>
        </Modal>
      ) : null}

      <SellosModal
        visible={sellosOpen}
        photos={sellosDraft}
        onChangePhotos={setSellosDraft}
        onClose={() => setSellosOpen(false)}
        onConfirm={() => {
          setMediaBySlot((prev) => ({ ...prev, [SLOT_SELLOS]: [...sellosDraft] }));
          setSellosOpen(false);
        }}
      />

      <ScratchInspectionModal
        visible={scratchOpen}
        side={scratchSide}
        pathsBySide={scratchPaths}
        onChangePathsForSide={(side, paths) =>
          setScratchPaths((prev) => ({ ...prev, [side]: paths }))
        }
        onClose={() => setScratchOpen(false)}
      />

      <Modal visible={pointInfoId !== null} transparent animationType="fade" onRequestClose={() => setPointInfoId(null)}>
        <View style={styles.infoBackdrop}>
          <Pressable style={styles.infoBackdropDismiss} onPress={() => setPointInfoId(null)} accessibilityLabel={t('common.cerrar')} />
          <View style={styles.infoCard}>
            <Text style={styles.infoModalTitle}>{pointInfoTitle}</Text>
            <ScrollView style={styles.infoScroll} keyboardShouldPersistTaps="handled">
              <Image
                source={{ uri: CONTAINER_REFERENCE_IMAGE_URI }}
                style={styles.infoRefImage}
                resizeMode="contain"
              />
              <Text style={[styles.refHighlight, { marginTop: 8 }]}>{pointInfoTitle}</Text>
              <Text style={styles.infoModalBody}>{pointInfoBody}</Text>
            </ScrollView>
            <Pressable style={styles.infoModalOk} onPress={() => setPointInfoId(null)}>
              <Text style={styles.infoModalOkText}>{t('common.cerrar')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={videoGeneralOpen} transparent animationType="fade" onRequestClose={() => setVideoGeneralOpen(false)}>
        <View style={styles.infoBackdrop}>
          <Pressable
            style={styles.infoBackdropDismiss}
            onPress={() => setVideoGeneralOpen(false)}
            accessibilityLabel={t('common.cerrar')}
          />
          <View style={styles.videoModalCard}>
            <Text style={styles.infoModalTitle}>Video General</Text>
            <View style={styles.videoPlayerWrap}>
              <Video
                source={{
                  uri:
                    [...(mediaBySlot[SLOT_VIDEO_GENERAL] ?? [])]
                      .filter((m) => m.kind === 'video')
                      .slice(-1)[0]?.uri ?? '',
                }}
                style={styles.videoPlayer}
                useNativeControls
                resizeMode={ResizeMode.CONTAIN}
                shouldPlay={false}
              />
            </View>
            <Pressable style={styles.infoModalOk} onPress={() => setVideoGeneralOpen(false)}>
              <Text style={styles.infoModalOkText}>{t('common.cerrar')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <Modal visible={damagesModalOpen} transparent animationType="fade" onRequestClose={() => setDamagesModalOpen(false)}>
        <View style={styles.infoBackdrop}>
          <Pressable style={styles.infoBackdropDismiss} onPress={() => setDamagesModalOpen(false)} accessibilityLabel={t('common.cerrar')} />
          <View style={styles.infoCard}>
            <Text style={styles.infoModalTitle}>
              {t('insp.btn.verDanos')} ({damages.length})
            </Text>
            <ScrollView style={styles.infoScroll} keyboardShouldPersistTaps="handled">
              {damages.length === 0 ? (
                <Text style={styles.infoModalBody}>{t('insp.dano.sin')}</Text>
              ) : (
                damages.map((d) => (
                  <View key={d.id} style={styles.damageModalRow}>
                    {d.photoUri ? (
                      <Image
                        source={{ uri: d.photoUri }}
                        style={styles.damageModalThumb}
                        accessibilityIgnoresInvertColors
                      />
                    ) : null}
                    <Text style={styles.damageModalLine}>• {d.summary}</Text>
                  </View>
                ))
              )}
            </ScrollView>
            <Pressable style={styles.infoModalOk} onPress={() => setDamagesModalOpen(false)}>
              <Text style={styles.infoModalOkText}>{t('common.cerrar')}</Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      <ConfirmDeleteModal
        visible={damagePendingDelete !== null}
        message="¿Eliminar este daño de la lista?"
        onEliminar={() => {
          if (damagePendingDelete) setDamages((prev) => prev.filter((x) => x.id !== damagePendingDelete));
          setDamagePendingDelete(null);
        }}
        onCancelar={() => setDamagePendingDelete(null)}
      />

      <ConfirmDeleteModal
        visible={servicePendingDelete !== null}
        message={t('insp.servicio.confirmarEliminar')}
        confirmLabel={t('insp.servicio.confirmar')}
        cancelLabel={t('common.cancelar')}
        onEliminar={() => {
          if (servicePendingDelete) {
            setGateInServices((prev) => prev.filter((x) => x.id !== servicePendingDelete));
          }
          setServicePendingDelete(null);
        }}
        onCancelar={() => setServicePendingDelete(null)}
      />

      {viewer ? (
        <MediaEvidenceModal
          visible
          headline={viewer.headline}
          subtitle={flowSubtitle}
          columns={viewer.columns}
          onClose={() => setViewer(null)}
          onDelete={(colId, mediaId) => viewerDelete(colId, mediaId)}
          onRetakePhoto={(colId, mediaId) => void viewerRetakePhoto(colId, mediaId)}
          onRetakeVideo={(colId, mediaId) => void viewerRetakeVideo(colId, mediaId)}
        />
      ) : null}

    </>
  );
}

function getPickMeta(
  target: NonNullable<PickTarget>,
): { title?: string; hint?: string; options: string[] } {
  switch (target) {
    case 'claseAno':
      return { title: 'Clase Año', hint: PLACEHOLDER_CLASE_LETRA, options: [...CLASE_ABC] };
    case 'claseEst':
      return { title: 'Clase Estructural', hint: PLACEHOLDER_CLASE_LETRA, options: [...CLASE_ABC] };
    case 'claseInt':
      return { title: 'Clase Interna', hint: PLACEHOLDER_CLASE_LETRA, options: [...CLASE_ABC] };
    case 'modeloMaq':
      return { title: 'Modelo máquina', hint: PLACEHOLDER_MODELO_MAQ, options: [...MODELO_MAQUINA_OPTS] };
    case 'tipoRef':
      return {
        title: 'Tipo refrigerado',
        hint: PLACEHOLDER_TIPO_REF,
        options: [...TIPO_REFRIGERADO_OPTS],
      };
    case 'operatividad':
      return { title: '', hint: '', options: [] };
    default:
      return { options: [] };
  }
}

function SelectCell({
  label,
  placeholder,
  value,
  onPress,
  fullWidth,
  disabled,
}: {
  label: string;
  placeholder: string;
  value: string;
  onPress: () => void;
  fullWidth?: boolean;
  disabled?: boolean;
}) {
  const locked = Boolean(disabled);
  return (
    <View style={[styles.fieldWrap, fullWidth && styles.fieldFull]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <Pressable
        disabled={locked}
        style={[styles.selectLike, locked && styles.selectLocked]}
        onPress={() => {
          if (locked) return;
          onPress();
        }}
      >
        <Text style={value ? styles.selectChosen : styles.placeholder}>{value || placeholder}</Text>
        <Ionicons name="chevron-down" size={18} color="#94A3B8" />
      </Pressable>
    </View>
  );
}

function SectionTitle({ title, plain }: { title: string; plain?: boolean }) {
  return <Text style={plain ? styles.sectionPlain : styles.sectionTitle}>{title}</Text>;
}

function Row({ children }: { children: ReactNode }) {
  return <View style={styles.row}>{children}</View>;
}

function InfoStripe({ text }: { text: string }) {
  return (
    <View style={styles.stripe}>
      <Text style={styles.stripeText}>{text}</Text>
      <Ionicons name="open-outline" size={16} color="#303030" />
    </View>
  );
}

function Field({
  label,
  value,
  disabled,
}: {
  label: string;
  value: string;
  disabled?: boolean;
}) {
  return (
    <View style={styles.fieldWrap}>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, disabled && styles.inputDisabled]}
        value={value}
        editable={false}
      />
    </View>
  );
}

function PrimaryBtn({
  label,
  icon,
  onPress,
}: {
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
}) {
  return (
    <Pressable
      style={styles.primaryBtn}
      onPress={onPress ?? (() => Alert.alert(label, 'Acción pendiente — enlace backend.'))}
    >
      {icon ? <Ionicons name={icon} size={18} color="#fff" style={{ marginRight: 8 }} /> : null}
      <Text style={styles.primaryBtnText}>{label}</Text>
    </Pressable>
  );
}

function PrimaryBtnSmall({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const locked = Boolean(disabled);
  return (
    <Pressable
      disabled={locked}
      style={[styles.primaryBtnSm, locked && styles.primaryBtnSmDisabled]}
      onPress={() => {
        if (!locked) onPress();
      }}
    >
      <Text style={styles.primaryBtnTextSm}>{label}</Text>
    </Pressable>
  );
}

function VerBtn({
  label = 'Ver',
  disabled,
  onPress,
}: {
  label?: string;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      disabled={disabled}
      style={[styles.verBtn, disabled && styles.verBtnDisabled]}
      onPress={onPress}
    >
      <Text style={styles.verBtnText}>{label}</Text>
    </Pressable>
  );
}

function VerBtnSmall({ onPress }: { onPress: () => void }) {
  return (
    <Pressable style={styles.verBtnSm} onPress={onPress}>
      <Text style={styles.verBtnSmText}>Ver</Text>
    </Pressable>
  );
}

function PointReferenceDiagram({
  pointId,
  profile,
}: {
  pointId: string;
  profile: AppProfileId | null;
}) {
  const source = getPointImage(pointId, profile);
  if (!source) return null;
  return (
    <View style={styles.pointRefDiagramWrap}>
      <Image source={source} style={styles.pointRefDiagramImg} resizeMode="contain" />
    </View>
  );
}

function EightPointCard({
  row,
  profile,
  mediaBySlot,
  onOpenVer,
  onPhoto,
  onVideo,
}: {
  row: ReeferEightPointRow;
  profile: AppProfileId | null;
  mediaBySlot: Record<string, CapturedMedia[]>;
  onOpenVer: () => void;
  onPhoto: (side: 'interno' | 'externo') => void;
  onVideo: (side: 'interno' | 'externo') => void;
}) {
  const { t } = useI18n();
  const showI = row.layout === 'both' || row.layout === 'internoOnly';
  const showE = row.layout === 'both' || row.layout === 'externoOnly';
  const mi = mediaBySlot[slotEight(row.id, 'interno')];
  const me = mediaBySlot[slotEight(row.id, 'externo')];
  const totalPhotos = countPhotos(mi) + countPhotos(me);
  const totalVideos = countVideos(mi) + countVideos(me);

  return (
    <View style={styles.pointCard}>
      <Text style={styles.pointTitle}>{row.label}</Text>
      <View style={styles.pointMainRow}>
        <PointReferenceDiagram pointId={row.id} profile={profile} />
        <View style={styles.ieMediaRow}>
          {showI ? (
            <View style={styles.ieCol}>
              <Text style={styles.ieTitle}>{t('common.interno')}</Text>
              <View style={styles.mediaBtnRowCompact}>
                <Pressable
                  style={styles.iconTileSm}
                  onPress={() => onPhoto('interno')}
                >
                  <Ionicons name="camera" size={16} color="#fff" />
                </Pressable>
                <Pressable
                  style={styles.iconTileSm}
                  onPress={() => onVideo('interno')}
                >
                  <Ionicons name="videocam" size={16} color="#fff" />
                </Pressable>
              </View>
              <Text style={styles.ieCount} numberOfLines={1}>
                {countPhotos(mi)}f · {countVideos(mi)}v
              </Text>
            </View>
          ) : null}
          {showE ? (
            <View style={[styles.ieCol, showI && styles.ieColSpacer]}>
              <Text style={styles.ieTitle}>{t('common.externo')}</Text>
              <View style={styles.mediaBtnRowCompact}>
                <Pressable
                  style={styles.iconTileSm}
                  onPress={() => onPhoto('externo')}
                >
                  <Ionicons name="camera" size={16} color="#fff" />
                </Pressable>
                <Pressable
                  style={styles.iconTileSm}
                  onPress={() => onVideo('externo')}
                >
                  <Ionicons name="videocam" size={16} color="#fff" />
                </Pressable>
              </View>
              <Text style={styles.ieCount} numberOfLines={1}>
                {countPhotos(me)}f · {countVideos(me)}v
              </Text>
            </View>
          ) : null}
        </View>
      </View>
      <View style={styles.totalRow}>
        <VerBtn label={t('insp.btn.ver')} onPress={onOpenVer} />
        <Text style={styles.archivosDark}>
          {t('common.total')}: {totalPhotos} {t('common.fotos')} · {totalVideos} {t('common.videos')}
        </Text>
      </View>
    </View>
  );
}

function FrontPanelBlock({
  profile,
  mediaBySlot,
  onOpenVer,
  onPhoto,
  onVideo,
}: {
  profile: AppProfileId | null;
  mediaBySlot: Record<string, CapturedMedia[]>;
  onOpenVer: (sr: ReeferFrontSubRow & { labelKey?: string }) => void;
  onPhoto: (id: string) => void;
  onVideo: (id: string) => void;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.frontBlock}>
      <Text style={[styles.pointTitle, { marginBottom: 8 }]}>Front Panel</Text>
      <PointReferenceDiagram pointId="fp" profile={profile} />
      {FRONT_SUBROWS.map((sr) => {
        const slot = slotFront(sr.id);
        const items = mediaBySlot[slot];
        const label = t(sr.labelKey);
        const fileCount = countPhotos(items) + countVideos(items);
        return (
          <View key={sr.id} style={styles.frontRow}>
            <View style={styles.frontMockRow}>
              <View style={styles.frontMockLabelCol}>
                <Text style={styles.frontMockLabel}>{label}</Text>
                <Text style={styles.frontMockSub}>
                  {fileCount} {t('common.archivos')}
                </Text>
                <View style={{ marginTop: 6 }}>
                  <VerBtnSmall onPress={() => onOpenVer(sr)} />
                </View>
              </View>

              <View style={styles.frontMockEvidenceCol}>
                <Text style={styles.frontMockSide}>
                  {sr.side === 'interno' ? t('common.interno') : t('common.externo')}
                </Text>
                <View style={styles.frontMockEvidenceBtns}>
                  <Pressable style={styles.iconTile} onPress={() => onPhoto(sr.id)}>
                    <Ionicons name="camera" size={18} color="#fff" />
                  </Pressable>
                  <Pressable style={styles.iconTile} onPress={() => onVideo(sr.id)}>
                    <Ionicons name="videocam" size={18} color="#fff" />
                  </Pressable>
                </View>
                <View style={styles.frontMockEvidenceCounts}>
                  <Text style={styles.frontMockEvidenceCount}>{countPhotos(items)}</Text>
                  <Text style={styles.frontMockEvidenceCount}>{countVideos(items)}</Text>
                </View>
              </View>
            </View>
          </View>
        );
      })}
    </View>
  );
}

function MachineBlock({
  machineParts,
  machineOn,
  setMachineOn,
  mediaBySlot,
  onOpenMachineViewer,
  onMachinePhoto,
  otrosRows,
  otrosOn,
  setOtrosOn,
  onPickOtros,
  onOtrosPhoto,
  onOpenOtrosViewer,
  onAddOtros,
}: {
  machineParts: MachinePartRow[];
  machineOn: Record<string, boolean>;
  setMachineOn: Dispatch<SetStateAction<Record<string, boolean>>>;
  mediaBySlot: Record<string, CapturedMedia[]>;
  onOpenMachineViewer: (partId: string, label: string) => void;
  onMachinePhoto: (partId: string) => void;
  otrosRows: OtrosRow[];
  otrosOn: Record<string, boolean>;
  setOtrosOn: Dispatch<SetStateAction<Record<string, boolean>>>;
  onPickOtros: (rowId: string) => void;
  onOtrosPhoto: (rowId: string) => void;
  onOpenOtrosViewer: (row: OtrosRow) => void;
  onAddOtros: () => void;
}) {
  const { t } = useI18n();
  return (
    <View style={styles.frontBlock}>
      <Text style={[styles.pointTitle, { marginBottom: 8 }]}>Machine</Text>
      {machineParts.map((m) => (
        <MachineLine
          key={m.id}
          label={m.label}
          value={machineOn[m.id] ?? false}
          media={mediaBySlot[slotMachine(m.id)]}
          onValueChange={(v) => setMachineOn((s) => ({ ...s, [m.id]: v }))}
          onOpenVer={() => onOpenMachineViewer(m.id, m.label)}
          onPhoto={() => onMachinePhoto(m.id)}
        />
      ))}

      <Text style={styles.subMachine}>Otros componentes de máquina</Text>
      {otrosRows.map((row) => {
        const slotItems = mediaBySlot[slotOtros(row.id)];
        const photos = countPhotos(slotItems);
        const partePresente = otrosOn[row.id] ?? false;
        return (
          <View key={row.id} style={styles.otrosBlock}>
            <SelectCell
              label=""
              placeholder={PLACEHOLDER_OTROS_COMP}
              value={row.componente}
              onPress={() => onPickOtros(row.id)}
              fullWidth
            />
            <View style={styles.machineMockRow}>
              <View style={styles.machineMockLabelCol}>
                <Text style={styles.machineMockSub}>
                  {photos} {photos === 1 ? t('common.foto') : t('common.fotos')}
                </Text>
                <VerBtnSmall onPress={() => onOpenOtrosViewer(row)} />
              </View>

              <View style={styles.machineMockSwitchCol}>
                <Text style={styles.machineMockHead}>{t('insp.machine.partePresente')}</Text>
                <View style={styles.noSiWrapCompact}>
                  <Text style={styles.noSiTxtDark}>{t('common.no')}</Text>
                  <Switch
                    value={partePresente}
                    onValueChange={(v) => setOtrosOn((s) => ({ ...s, [row.id]: v }))}
                  />
                  <Text style={styles.noSiTxtDark}>{t('common.si')}</Text>
                </View>
              </View>

              <View style={styles.machineMockEvidenceCol}>
                <Text style={styles.machineMockHead}>{t('common.evidencia')}</Text>
                <Pressable style={styles.iconTileSm} onPress={() => onOtrosPhoto(row.id)}>
                  <Ionicons name="camera" size={18} color="#fff" />
                </Pressable>
                <Text style={styles.machineMockEvidenceCount}>{photos}</Text>
              </View>
            </View>
          </View>
        );
      })}
      <Pressable onPress={onAddOtros}>
        <Text style={styles.linkBlue}>{t('insp.btn.addOtros')}</Text>
      </Pressable>
    </View>
  );
}

function MachineLine({
  label,
  value,
  media,
  onValueChange,
  onOpenVer,
  onPhoto,
}: {
  label: string;
  value: boolean;
  media?: CapturedMedia[];
  onValueChange: (v: boolean) => void;
  onOpenVer: () => void;
  onPhoto: () => void;
}) {
  const { t } = useI18n();
  const photos = countPhotos(media);
  return (
    <View style={styles.machineLine}>
      <View style={styles.machineMockRow}>
        <View style={styles.machineMockLabelCol}>
          <Text style={styles.machineMockLabel}>{label}</Text>
          <Text style={styles.machineMockSub}>
            {photos} {photos === 1 ? t('common.foto') : t('common.fotos')}
          </Text>
          <VerBtnSmall onPress={onOpenVer} />
        </View>

        <View style={styles.machineMockSwitchCol}>
          <Text style={styles.machineMockHead}>{t('insp.machine.partePresente')}</Text>
          <View style={styles.noSiWrapCompact}>
            <Text style={styles.noSiTxtDark}>{t('common.no')}</Text>
            <Switch value={value} onValueChange={onValueChange} />
            <Text style={styles.noSiTxtDark}>{t('common.si')}</Text>
          </View>
        </View>

        <View style={styles.machineMockEvidenceCol}>
          <Text style={styles.machineMockHead}>{t('common.evidencia')}</Text>
          <Pressable style={styles.iconTileSm} onPress={onPhoto}>
            <Ionicons name="camera" size={18} color="#fff" />
          </Pressable>
          <Text style={styles.machineMockEvidenceCount}>{photos}</Text>
        </View>
      </View>
    </View>
  );
}

function TapRow({
  label,
  sello,
  onSello,
  media,
  onOpenVer,
  onPhoto,
  onVideo,
}: {
  label: string;
  sello: boolean;
  onSello: (v: boolean) => void;
  media?: CapturedMedia[];
  onOpenVer: () => void;
  onPhoto: () => void;
  onVideo: () => void;
}) {
  const { t } = useI18n();
  const photos = countPhotos(media);
  const videos = countVideos(media);
  const archivos = photos + videos;
  return (
    <View style={styles.tapMockRow}>
      <View style={styles.tapMockLabelCol}>
        <Text style={styles.tapMockLabel}>{label}</Text>
        <Text style={styles.tapMockSub}>
          {archivos} {t('common.archivos')}
        </Text>
        <View style={{ marginTop: 6 }}>
          <VerBtnSmall onPress={onOpenVer} />
        </View>
      </View>

      <View style={styles.tapMockSelloCol}>
        <Text style={styles.tapMockHead}>{t('insp.tap.sellos')}</Text>
        <View style={styles.noSiWrapCompact}>
          <Text style={styles.noSiTxtDark}>{t('common.no')}</Text>
          <Switch value={sello} onValueChange={onSello} />
          <Text style={styles.noSiTxtDark}>{t('common.si')}</Text>
        </View>
      </View>

      <View style={styles.tapMockEvidenceCol}>
        <Text style={styles.tapMockHead}>{t('common.evidencia')}</Text>
        <View style={styles.tapMockEvidenceBtns}>
          <Pressable
            style={styles.iconTileSm}
            onPress={onPhoto}
            accessibilityRole="button"
            accessibilityLabel={`${t('insp.btn.tomarFoto')} ${label}`}
            hitSlop={8}
          >
            <Ionicons name="camera" size={18} color="#fff" />
          </Pressable>
          <Pressable
            style={styles.iconTileSm}
            onPress={onVideo}
            accessibilityRole="button"
            accessibilityLabel={`${t('insp.btn.grabarVideo')} ${label}`}
            hitSlop={8}
          >
            <Ionicons name="videocam" size={18} color="#fff" />
          </Pressable>
        </View>
        <View style={styles.tapMockEvidenceCounts}>
          <Text style={styles.tapMockEvidenceCount}>{photos}</Text>
          <Text style={styles.tapMockEvidenceCount}>{videos}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#fff' },
  content: { paddingHorizontal: 10, paddingBottom: 36 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  muted: { color: '#64748B', fontSize: 13 },
  errorText: { color: '#b91c1c', fontSize: 14, paddingHorizontal: 24, textAlign: 'center' },
  headerCode: { textAlign: 'center', fontSize: 20, fontWeight: '800', color: BLUE, marginTop: 10 },
  headerTitle: { textAlign: 'center', fontSize: 15, fontWeight: '700', color: '#111', marginTop: 6 },
  headerSub: { textAlign: 'center', fontSize: 12, color: '#686868', marginTop: 4 },
  stripe: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#F2F2F2',
    borderRadius: 8,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#000',
    paddingVertical: 9,
    marginTop: 10,
    paddingHorizontal: 10,
  },
  stripeText: { fontSize: 11.5, fontWeight: '600', color: '#303030', flexShrink: 1, textAlign: 'center' },
  sectionTitle: { marginTop: 18, marginBottom: 8, fontSize: 15, fontWeight: '700', color: '#111' },
  sectionTitleDispatch: {
    marginTop: 20,
    marginBottom: 10,
    fontSize: 15,
    fontWeight: '800',
    color: '#0D9488',
  },
  respaldoDespachoRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  sectionPlain: { marginTop: 10, marginBottom: 4, fontSize: 13, color: '#6C7278', fontWeight: '600' },
  sectionUnderline: {
    marginTop: 14,
    fontSize: 15,
    fontWeight: '700',
    color: BLUE,
    textDecorationLine: 'underline',
  },
  legend: { fontSize: 11, color: '#334155', lineHeight: 18, marginBottom: 10 },
  legendBold: { fontWeight: '800', color: '#111' },
  row: { flexDirection: 'row', gap: 10 },
  fieldWrap: { flex: 1, marginBottom: 8 },
  fieldWrapFull: { width: '100%', marginBottom: 8 },
  fieldFull: { width: '100%', flex: undefined },
  label: { fontSize: 12, color: '#6C7278', marginBottom: 6 },
  selectChosen: { fontSize: 14, color: '#111', flex: 1 },
  input: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    minHeight: 42,
    paddingHorizontal: 10,
    fontSize: 14,
    color: '#111',
    backgroundColor: '#fff',
  },
  inputDisabled: {
    backgroundColor: '#F1F5F9',
    color: '#64748B',
    borderColor: '#CBD5E1',
  },
  yearFieldHint: { fontSize: 11, color: '#64748B', marginTop: 6, lineHeight: 15 },
  placeholder: { color: '#A8A8A8', fontSize: 14, flex: 1 },
  selectLike: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    minHeight: 42,
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9FAFB',
  },
  selectLocked: { opacity: 0.55 },
  claseLockedHint: { fontSize: 12, color: '#475569', marginBottom: 8 },
  primaryBtn: {
    marginTop: 12,
    backgroundColor: BLUE,
    borderRadius: 10,
    minHeight: 42,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  primaryBtnSm: {
    backgroundColor: BLUE,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
    alignSelf: 'flex-start',
  },
  primaryBtnSmDisabled: { opacity: 0.42 },
  primaryBtnTextSm: { color: '#fff', fontWeight: '600', fontSize: 13 },
  tabRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 10 },
  tabRowThree: { flexDirection: 'row', gap: 8, marginTop: 10 },
  tabCol: {
    flex: 1,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: BLUE,
    borderWidth: 1,
    borderColor: BLUE,
    minWidth: 0,
    alignItems: 'center',
  },
  tab: {
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: BLUE,
    borderWidth: 1,
    borderColor: BLUE,
    minWidth: 108,
    alignItems: 'center',
  },
  tabLocked: { opacity: 0.55 },
  tabImageWrap: {
    marginTop: 8,
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    width: '100%',
    aspectRatio: 96 / 58,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
  },
  tabImage: { width: '100%', height: '100%' },
  tabDone: { borderColor: '#065F46', backgroundColor: '#134E6F' },
  tabText: { fontSize: 11, fontWeight: '700', color: '#fff', textAlign: 'center' },
  tabTextDone: { color: '#ECFDF5' },
  tabHint: { fontSize: 11, color: '#94A3B8', marginTop: 6, marginBottom: 4 },
  pointCard: {
    backgroundColor: BG_CARD,
    borderRadius: 12,
    padding: 12,
    marginBottom: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  pointCardMuted: {
    opacity: 0.58,
    borderColor: '#CBD5E1',
  },
  pointLockedHint: {
    fontSize: 11,
    color: '#64748B',
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  frontBlock: {
    backgroundColor: BG_CARD,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  pointHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  pointTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  pointTitleFlex: {
    flex: 1,
    minWidth: 140,
    fontSize: 15,
    fontWeight: '700',
    color: '#111',
  },
  mediaBtnRowInline: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  mediaBtnRowCompact: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  iconTileGap: { marginLeft: 4 },
  pointTitle: { fontSize: 15, fontWeight: '700', color: '#111' },
  sideBadgeRow: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  sideBadge: {
    fontSize: 10.5,
    fontWeight: '700',
    color: BLUE,
    backgroundColor: '#E7EEF7',
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  pointSubRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    flexWrap: 'wrap',
    gap: 8,
  },
  archivos: { fontSize: 11, color: '#94A3B8', fontWeight: '600' },
  archivosDark: { fontSize: 12, color: '#111', fontWeight: '600', marginTop: 4 },
  verBtn: {
    backgroundColor: BLUE_TILE,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  verBtnDisabled: { opacity: 0.45 },
  verBtnText: { color: '#fff', fontSize: 12, fontWeight: '700' },
  verBtnSm: {
    alignSelf: 'flex-start',
    backgroundColor: BLUE_TILE,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
    marginTop: 2,
  },
  verBtnSmText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  pointTitleWithInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
    flexWrap: 'wrap',
  },
  pointTitleNextToI: {
    flexShrink: 1,
    fontSize: 15,
    fontWeight: '700',
    color: '#111',
  },
  pointRefDiagramWrap: {
    width: 92,
    height: 92,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CBD5E1',
    marginBottom: 10,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    overflow: 'hidden',
  },
  pointRefDiagramImg: {
    width: '100%',
    height: '100%',
  },
  pointMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
  },
  ieMediaRow: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'nowrap',
    alignItems: 'flex-start',
    justifyContent: 'flex-end',
    gap: 6,
    marginTop: 2,
    marginBottom: 6,
    alignSelf: 'stretch',
    minWidth: 0,
  },
  ieMediaRowDisabled: { opacity: 0.72 },
  totalRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 12,
    flexWrap: 'wrap',
  },
  ieCol: { flex: 1, minWidth: 0, alignItems: 'flex-end' },
  ieColSpacer: {
    paddingLeft: 6,
    marginLeft: 2,
    borderLeftWidth: StyleSheet.hairlineWidth,
    borderLeftColor: '#CBD5E1',
  },
  ieTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#111',
    marginBottom: 6,
    textAlign: 'right',
    width: '100%',
  },
  ieTitleRight: { fontSize: 12, fontWeight: '800', color: '#111', textAlign: 'right', width: '100%' },
  frontMockRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 6,
    width: '100%',
  },
  frontMockLabelCol: { flexGrow: 1, flexBasis: '42%', minWidth: 110 },
  frontMockLabel: { fontSize: 14, color: '#111', fontWeight: '700' },
  frontMockSub: { fontSize: 11, color: '#94A3B8', marginTop: 6, fontWeight: '600' },
  frontMockEvidenceCol: { flexBasis: '34%', minWidth: 96, alignItems: 'flex-end' },
  frontMockSide: { fontSize: 12, fontWeight: '800', color: '#111', textAlign: 'right', width: '100%' },
  frontMockEvidenceBtns: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 6 },
  frontMockEvidenceCounts: {
    marginTop: 6,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
  },
  frontMockEvidenceCount: { fontSize: 12, color: '#64748B', fontWeight: '700' },
  ieCount: { fontSize: 11, fontWeight: '600', color: '#475569', marginTop: 4, textAlign: 'right', width: '100%' },
  tapMockRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'flex-start',
    rowGap: 12,
    columnGap: 10,
    paddingVertical: 10,
    paddingHorizontal: 2,
    width: '100%',
    flexWrap: 'wrap',
  },
  tapMockLabelCol: {
    flexGrow: 1,
    flexShrink: 1,
    flexBasis: 110,
    minWidth: 90,
    alignItems: 'flex-start',
  },
  tapMockLabel: { fontSize: 13, color: '#111', fontWeight: '700' },
  tapMockSub: { fontSize: 10.5, color: '#94A3B8', marginTop: 6, fontWeight: '600' },
  tapMockSelloCol: {
    flexGrow: 0,
    flexShrink: 0,
    flexBasis: 96,
    width: 96,
    alignItems: 'center',
    justifyContent: 'flex-start',
    paddingTop: 0,
  },
  tapMockEvidenceCol: {
    flexShrink: 0,
    flexGrow: 0,
    flexBasis: 96,
    width: 96,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  tapMockHead: { fontSize: 12.5, fontWeight: '800', color: '#111', marginBottom: 6 },
  tapMockEvidenceBtns: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  tapMockEvidenceCounts: {
    marginTop: 6,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  tapMockEvidenceCount: { fontSize: 12, color: '#64748B', fontWeight: '700' },
  machineMockRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: 6,
    paddingVertical: 8,
    width: '100%',
  },
  machineMockLabelCol: { flexGrow: 1, flexBasis: '42%', minWidth: 118 },
  machineMockLabel: { fontSize: 14, color: '#111', fontWeight: '700' },
  machineMockSub: { fontSize: 11, color: '#94A3B8', marginTop: 6, fontWeight: '600' },
  machineMockSwitchCol: { flexBasis: '28%', minWidth: 92, alignItems: 'center' },
  machineMockEvidenceCol: { flexBasis: '26%', minWidth: 88, alignItems: 'center' },
  machineMockHead: { fontSize: 12, fontWeight: '800', color: '#111', marginBottom: 6 },
  machineMockEvidenceBtns: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  machineMockEvidenceCounts: {
    marginTop: 6,
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 6,
  },
  machineMockEvidenceCount: { fontSize: 12, color: '#64748B', fontWeight: '700' },
  noSiWrapCompact: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  iconTileSm: {
    width: 36,
    height: 34,
    borderRadius: 6,
    backgroundColor: BLUE_TILE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconTileSmDisabled: {
    backgroundColor: '#94A3B8',
    opacity: 0.92,
  },
  backupTable: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    backgroundColor: '#FAFAFA',
    overflow: 'hidden',
    marginBottom: 8,
  },
  backupTableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#E2E8F0',
    flexWrap: 'wrap',
  },
  backupTableRowFirst: { borderTopWidth: 0 },
  backupTableLabelCol: { flex: 1, minWidth: 110 },
  backupTableLabel: { fontSize: 14, fontWeight: '700', color: '#111' },
  backupTableCount: { fontSize: 11, color: '#64748B', marginTop: 2, fontWeight: '600' },
  backupTableActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tapaTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    marginBottom: 4,
  },
  tapaInlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    flexWrap: 'wrap',
  },
  tapaSelloInline: { fontSize: 13, fontWeight: '800', color: '#111' },
  tapaControlsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
    marginTop: 6,
  },
  tapaSelloBlock: { flex: 1, alignItems: 'flex-start' },
  tapaSelloHeading: {
    marginTop: 8,
    width: '100%',
    textAlign: 'center',
    fontSize: 13,
    fontWeight: '800',
    color: '#111',
  },
  tapaSwitchCenter: { width: '100%', alignItems: 'center', marginTop: 6, marginBottom: 4 },
  machineFirstRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    marginBottom: 4,
    justifyContent: 'space-between',
  },
  machineTitleCompact: {
    flex: 1,
    minWidth: 100,
    fontSize: 14,
    fontWeight: '700',
    color: '#111',
  },
  pointMediaOuter: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start' },
  pointMediaCol: { alignItems: 'flex-start', flexGrow: 1 },
  miniLab: { fontSize: 11, fontWeight: '600', color: '#475569' },
  iconRowSmall: { flexDirection: 'row', gap: 10, alignItems: 'center', marginTop: 8 },
  iconTile: {
    width: 40,
    height: 38,
    borderRadius: 6,
    backgroundColor: BLUE_TILE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  zeroPair: { fontSize: 11, color: '#64748B', marginTop: 6, letterSpacing: 8 },
  zero: { fontSize: 11, color: '#64748B', marginTop: 4 },
  frontRow: {
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CBD5E1',
    marginTop: 6,
  },
  frontRowLabel: { fontSize: 14, fontWeight: '700', marginBottom: 6 },
  frontRowBtns: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  machineLine: {
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: '#CBD5E1',
    marginTop: 4,
  },
  otrosRow: { marginBottom: 8 },
  otrosBlock: { marginBottom: 12 },
  otrosEvidenceTop: { alignItems: 'flex-end', marginTop: 6, marginBottom: 4 },
  machineLabel: { fontSize: 14, fontWeight: '700', marginBottom: 8 },
  machineRowInner: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  evidenceCount: { fontSize: 11, color: '#64748B', marginTop: 6 },
  subMachine: { fontSize: 14, fontWeight: '700', color: '#111', marginTop: 12, marginBottom: 6 },
  textDark: { color: '#111', fontSize: 13 },
  damageRegisteredBox: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    backgroundColor: '#FAFAFA',
    marginBottom: 8,
  },
  damageLine: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E2E8F0',
  },
  trashFab: { padding: 6 },
  damagePhotoThumb: {
    width: 52,
    height: 52,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  damageRowText: { flex: 1, minWidth: 0 },
  damageModalRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 12 },
  damageModalThumb: {
    width: 44,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#E2E8F0',
  },
  damageModalLine: { flex: 1, fontSize: 13, color: '#111', lineHeight: 18 },
  evidenciaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
    flexWrap: 'wrap',
    marginTop: 8,
  },
  evidLabel: { fontSize: 13, fontWeight: '700', marginRight: 4 },
  linkBlue: { color: BLUE, fontWeight: '600', fontSize: 14, marginTop: 10, marginBottom: 10 },
  videoGeneral: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 8,
  },
  vgLabel: { fontSize: 14, fontWeight: '700', textAlign: 'right', flexGrow: 1 },
  videoModalCard: {
    width: '90%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 14,
  },
  videoPlayerWrap: { width: '100%', borderRadius: 10, overflow: 'hidden', backgroundColor: '#111', marginTop: 10 },
  videoPlayer: { width: '100%', height: 240 },
  vgHint: { fontSize: 11.5, color: '#64748B', marginTop: 8, marginBottom: 2 },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 6,
    flexWrap: 'wrap',
    gap: 8,
  },
  boldSm: { fontSize: 14, fontWeight: '700', color: '#111' },
  noSiWrap: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  noSiTxt: { fontSize: 12, color: '#64748B', fontWeight: '600' },
  noSiTxtDark: { fontSize: 12, color: '#111', fontWeight: '600' },
  textAreaMuted: {
    borderWidth: 1.5,
    borderColor: '#E2E8F0',
    borderRadius: 10,
    padding: 12,
    minHeight: 80,
    color: '#94A3B8',
    backgroundColor: '#fff',
    marginBottom: 10,
  },
  textArea: { minHeight: 100, textAlignVertical: 'top', paddingTop: 12 },
  lavados: { fontSize: 14, fontWeight: '700', marginTop: 16, marginBottom: 8 },
  servicesPanel: {
    marginTop: 10,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  servicesPanelHint: {
    fontSize: 13,
    color: '#64748B',
    lineHeight: 20,
    marginBottom: 12,
  },
  servicesListSubheading: {
    fontSize: 13,
    fontWeight: '800',
    color: '#1e293b',
    letterSpacing: 0.3,
    marginBottom: 10,
  },
  servicesPanelEmpty: {
    fontSize: 13,
    color: '#94A3B8',
    fontStyle: 'italic',
  },
  serviceRowTitleWrap: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1, minWidth: 0 },
  serviceIndexBadge: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: BLUE,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  serviceIndexText: { color: '#fff', fontSize: 12, fontWeight: '800' },
  disclaimer: {
    fontSize: 11,
    color: '#64748B',
    lineHeight: 16,
    marginTop: 6,
    marginBottom: 16,
    textAlign: 'center',
  },
  footerRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  footerLeft: {
    flex: 1,
    backgroundColor: '#1E3F6B',
    borderRadius: 10,
    minHeight: 48,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 6,
  },
  footerLeftText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 10.5,
    textAlign: 'center',
    flexShrink: 1,
  },
  footerRight: {
    flex: 1,
    backgroundColor: '#0D9488',
    borderRadius: 10,
    minHeight: 48,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  footerRightText: {
    color: '#fff',
    fontWeight: '800',
    fontSize: 10.5,
    textAlign: 'center',
  },
  fabModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'flex-end',
    paddingBottom: 20,
  },
  fabModalCard: {
    backgroundColor: '#fff',
    paddingTop: 8,
    borderTopLeftRadius: 14,
    borderTopRightRadius: 14,
  },
  fabModalOk: {
    alignSelf: 'stretch',
    marginHorizontal: 16,
    marginBottom: 14,
    backgroundColor: '#1B3F6B',
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabModalOkText: { color: '#fff', fontWeight: '800' },
  infoBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    padding: 22,
  },
  infoBackdropDismiss: StyleSheet.absoluteFillObject,
  infoCard: {
    zIndex: 1,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 16,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  infoModalTitle: { fontSize: 17, fontWeight: '800', color: '#111', marginBottom: 10 },
  infoScroll: { maxHeight: 440 },
  infoRefImage: { width: '100%', height: 200, backgroundColor: '#f1f5f9', borderRadius: 8 },
  refHighlight: { fontSize: 13, fontWeight: '800', color: '#0f172a', marginBottom: 6 },
  infoModalBody: { fontSize: 14, color: '#334155', lineHeight: 21 },
  infoModalOk: {
    marginTop: 14,
    backgroundColor: BLUE_TILE,
    borderRadius: 10,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoModalOkText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  serviceModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15,23,42,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  serviceModalCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: '#fff',
    borderRadius: 14,
    padding: 18,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: '#E2E8F0',
  },
  serviceModalTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: '#111',
    marginBottom: 14,
    textAlign: 'center',
  },
  serviceModalTypeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  serviceModalSelectCol: { flex: 1, minWidth: 0 },
  serviceModalCamTile: {
    width: 44,
    height: 42,
    borderRadius: 8,
    backgroundColor: BLUE_TILE,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  serviceModalPhotoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 6,
  },
  serviceDraftThumb: { width: 80, height: 80, borderRadius: 10, backgroundColor: '#E2E8F0' },
  serviceModalPhotoHint: { fontSize: 13, color: '#94A3B8', flex: 1 },
  serviceModalFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 20,
    gap: 12,
  },
  serviceModalCancel: { paddingVertical: 10, paddingHorizontal: 4 },
  serviceModalCancelText: { color: BLUE, fontWeight: '700', fontSize: 14 },
  serviceRow: {
    backgroundColor: BG_CARD,
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  serviceRowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 10,
  },
  serviceRowTitle: { fontSize: 15, fontWeight: '700', color: '#111', flex: 1 },
  serviceRowTitleBlock: { flex: 1 },
  serviceEjecutadoBadge: { fontSize: 12, fontWeight: '600', color: '#64748B', marginTop: 2 },
  serviceRowPhotos: { flexDirection: 'row', flexWrap: 'wrap', gap: 16, alignItems: 'flex-start' },
  servicePhotoCol: { alignItems: 'center', gap: 6, maxWidth: 140 },
  serviceThumb: { width: 72, height: 72, borderRadius: 10, backgroundColor: '#CBD5E1' },
  serviceThumbPlaceholder: { borderWidth: 1, borderColor: '#CBD5E1', borderStyle: 'dashed' },
  servicePhotoHint: { fontSize: 10.5, color: '#64748B', textAlign: 'center', lineHeight: 14 },
});
