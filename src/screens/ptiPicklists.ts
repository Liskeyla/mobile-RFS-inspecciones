/** Opciones de formulario PTI Reefer */

export const PTI_MODELO_MAQUINA_OPTS = ['Carrier', 'Daikin', 'Starcool', 'Thermoking'] as const;

export const PTI_TECNOLOGIA_OPTS = ['Atmósfera Controlada', 'Estándar'] as const;

export const PTI_MESES_OPTS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
] as const;

const currentYear = new Date().getFullYear();
export const PTI_ANIO_FAB_OPTS = Array.from({ length: currentYear - 1987 + 1 }, (_, i) =>
  String(currentYear - i),
);

export const PTI_TIPO_OPTS = ['PTI CORTO', 'PTI LARGO', 'PTI CA'] as const;

export const PTI_ESTADO_OPTS = ['OK', 'DM'] as const;

export const PTI_NIVEL_OPTS = [
  'PISO (NIVEL 1)',
  '2 DE ALTO (NIVEL 2)',
  'CUALQUIER NIVEL (NIVEL 3 O MAS)',
] as const;

export const PTI_TORRE_OPTS = [
  'B6', 'B5', 'B4', 'B3', 'B2', 'B1',
  'T12', 'T11', 'T10', 'T9', 'T8', 'T7', 'T6', 'T5', 'T4', 'T3', 'T2', 'T1',
  'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'E8',
  'A10', 'A9', 'A8', 'A7', 'A6', 'A5', 'A4', 'A3', 'A2', 'A1',
  'BA', 'TR', 'BE', 'BO',
] as const;

export const PTI_CONTAINER_TYPE_DEFAULT = "40' REEFER HC CONTAINER";

/** Componentes disponibles al registrar missing parts */
export const PTI_MISSING_COMPONENT_OPTS = [
  'Compresor',
  'Condensador',
  'Evaporador',
  'Ventilador',
  'Motor ventilador',
  'Tablero de control',
  'Display / HMI',
  'Sensor de temperatura',
  'Válvula solenoide',
  'Resistencia calefactora',
  'Filtro de aire',
  'Inversor',
  'Relé protector',
  'Presostato alta',
  'Presostato baja',
  'Cableado eléctrico',
  'Serpentín cobre',
  'Puerta de máquina',
  'Bisagra',
  'Sellos de compuerta',
] as const;
