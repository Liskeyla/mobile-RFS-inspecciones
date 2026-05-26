export type DataMode = 'mock' | 'real';

export type ReeferContainerListItem = {
  id: string;
  containerCode: string;
  shippingLine: string;
  /** Importación vs exportación (p. ej. etiquetas DMS); en móvil no bloquea captura de puntos. */
  operationType?: 'IMPORTACION' | 'EXPORTACION';
};

/** Cola «operativa» — Prueba de luz / similar (incluye días en stock). */
export type OperativeQueueItem = {
  id: string;
  containerCode: string;
  shippingLine: string;
  daysInStock: number;
  /** Ej. Dry vs Reefer — solo muestra UI. */
  containerTypeShort?: string;
};

export type ReeferEightPointSide = 'both' | 'internoOnly' | 'externoOnly';

export type ReeferEightPointRow = {
  id: string;
  label: string;
  layout: ReeferEightPointSide;
};

export type ReeferFrontSubRow = {
  id: string;
  label: string;
  side: 'interno' | 'externo';
};

export type MachinePartRow = {
  id: string;
  label: string;
};

export type TapAccesoSide = 'left' | 'right';

/** Servicios registrados en Gate In (inspección) y evidencia en despacho. */
export type GateInServiceTypeKey =
  | 'lavadoSimple'
  | 'lavadoRapido'
  | 'lavadoQuimicos'
  | 'encartonado'
  | 'empapelado';

export type GateInServiceEntry = {
  id: string;
  serviceType: GateInServiceTypeKey;
  /** Foto al Gate In (cómo llegó el contenedor) — obligatoria al dar de alta en inspección. */
  gateInPhotoUri?: string;
  /** Foto del servicio realizado / estado en despacho. */
  dispatchPhotoUri?: string;
};

/** Detalle Reefer cargado desde mock o API. */
export type InspectionRecord = {
  id: string;
  containerCode: string;
  shippingLine: string;
  maxGrossKg: string;
  maxPayloadKg: string;
  tareKg: string;
  manufactureYear: string;
  classYear: string;
  classStructural: string;
  classInterior: string;
  modeloMaquina: string;
  fechaFabMaquina: string;
  tipoRefrigerado: string;
  criterionSeaboard: string;
  criterionOne: string;
  /** Si no viene del backend, se asume importación en mock. */
  operationType?: 'IMPORTACION' | 'EXPORTACION';
  /**
   * Inspección Gate In — clave interna: operativo | dano1 | dano2 | dano3.
   * En despacho se muestra solo lectura junto con `gateInDamages`.
   */
  operatividadEstructura?: string;
  /** Daños registrados en inspección; en despacho se listan sin permitir altas. */
  gateInDamages?: Array<{ id: string; summary: string }>;
  /** Servicios Gate In registrados en inspección; en despacho se precargan y se pueden ampliar. */
  gateInServices?: GateInServiceEntry[];
  /**
   * Datos del chofer asociados al turno (automático en ficha).
   * Presentación: `#Cédula - Nombre - Placa`.
   */
  turnoChoferCedula?: string;
  turnoChoferNombre?: string;
  turnoChoferPlaca?: string;
};
