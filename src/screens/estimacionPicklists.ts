/** Opciones del formulario de daño en estimación PTI */

export const ESTIMACION_APLICA_OPTS = ['Sí', 'No'] as const;

export const ESTIMACION_COMPONENTES_OPTS = [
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
  'Estructura lateral',
  'Panel frontal',
  'Piso interior',
  'Techo',
] as const;

export const ESTIMACION_METODO_REPARACION_OPTS = [
  'Reemplazo',
  'Soldadura',
  'Pintura',
  'Sellado',
  'Ajuste mecánico',
  'Reparación eléctrica',
  'Limpieza técnica',
  'Calibración',
] as const;

export const ESTIMACION_MOTIVO_DANO_OPTS = [
  'Desgaste',
  'Impacto',
  'Corrosión',
  'Falla eléctrica',
  'Fuga de refrigerante',
  'Mal uso',
  'Daño en transporte',
  'Falla de componente',
  'Oxidación',
] as const;
