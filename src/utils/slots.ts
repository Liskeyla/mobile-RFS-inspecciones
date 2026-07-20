/** Claves estable para agrupar evidencias por ubicación */

export function slotEight(pointId: string, side: 'interno' | 'externo') {
  return `eight:${pointId}:${side}`;
}

export function slotFront(subId: string) {
  return `front:${subId}`;
}

export function slotMachine(partId: string) {
  return `machine:${partId}`;
}

export function slotTap(side: 'left' | 'right') {
  return `tap:${side}`;
}

export const SLOT_BACKUP = 'backup-photo';
export const SLOT_VIDEO_GENERAL = 'video-general';
export const SLOT_SELLOS = 'sellos';
export const SLOT_DESPACHO_RESPALDO_FOTO = 'despacho-respaldo-foto';
export const SLOT_DESPACHO_RESPALDO_VIDEO = 'despacho-respaldo-video';

export function slotOtros(rowId: string) {
  return `otros:${rowId}`;
}

/**
 * Registro de documentación — segmentos por fila (Turno, ECA, Cédula, etc.).
 * Inspección vs despacho define el subconjunto en la pantalla de inspección.
 */
export function slotBackupSegment(segId: string) {
  return `backup-seg:${segId}`;
}
