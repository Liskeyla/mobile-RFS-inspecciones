/** Flujo integral alineado a Operaciones GPS (orden de negocio). */
export const GPS_FLOW_STEPS = [
  { key: 'revision', label: 'Revisión' },
  { key: 'reparacion', label: 'Reparación' },
  { key: 'instalacion', label: 'Instalación' },
] as const;

export type GpsFlowStepKey = (typeof GPS_FLOW_STEPS)[number]['key'];
