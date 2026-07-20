export type DispatchBooking = {
  id: string;
  cliente: string;
  booking: string;
  naviera: string;
  patio: string;
  placa: string;
  producto: string;
  tipoContenedor: string;
  sellos: string;
  contenedoresPreasignados: number;
  numeroContenedores: number;
};

export type DispatchContainerQueueItem = {
  id: string;
  containerCode: string;
  shippingLine: string;
  daysInStockMin: number;
  daysInStockMax: number;
  seteoStatus: 'EJECUTADO' | 'SIN_SETEO';
  bookingId: string;
  producto: string;
  tipoRefrigerado: string;
  /** Etiqueta visible en cola demo de Prueba de Luz (booking DEMO-LUZ-2026). */
  demoPruebaLuzLabel?: string;
};

export type SeteoMachineConfig = {
  temperaturaC: string;
  temperaturaF: string;
  humiditySetting: string;
  ventilationSetting: string;
  o2Setting: string;
  co2Setting: string;
  nombreTecnico: string;
  filtrosCortinas: boolean;
};

/** Línea de daño tal como viene del Gate In (solo lectura en despacho). */
export type GateInDamageDisplayLine = {
  id: string;
  /** Texto completo con separadores // */
  display: string;
  muted?: boolean;
};

export type GateInServiceDisplayLine = {
  id: string;
  nombre: string;
  ejecutado: boolean;
  /** Fotos del lavado registradas en otra app */
  washPhotoUris: string[];
};
