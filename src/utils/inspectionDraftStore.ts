import type { CapturedMedia } from '../types/media';
import type { GateInServiceEntry } from '../types/domain';

export type InspectionDamageDraft = { id: string; summary: string; photoUri?: string };

export type OtrosRowDraft = { id: string; componente: string };

export type ScratchSideDraft = 'izq' | 'der' | 'puerta';

/**
 * Copia local de la inspección en curso. Se guarda al perder el foco (p. ej. al abrir «Agregar daño»)
 * y se restaura al volver, para no perder fotos/datos si la pantalla se desmonta (web o ciertos stacks).
 */
export type InspectionUiDraft = {
  machineOn: Record<string, boolean>;
  otrosOn: Record<string, boolean>;
  tapLeftSello: boolean;
  tapRightSello: boolean;
  producto: string;
  mediaBySlot: Record<string, CapturedMedia[]>;
  sellosDraft: CapturedMedia[];
  scratchSide: ScratchSideDraft;
  scratchPaths: Record<ScratchSideDraft, string[]>;
  claseAno: string;
  claseEstructural: string;
  claseInterna: string;
  modeloMaquina: string;
  tipoRefrigerado: string;
  operatividad: string;
  otrosRows: OtrosRowDraft[];
  firmaPaths: string[];
  fabDateIso: string;
  damages: InspectionDamageDraft[];
  gateInServices: GateInServiceEntry[];
  /** Chofer mostrado: `turno` = datos del turno en ficha; otros = id de lista demo. */
  selectedChoferId: string;
  /** Año de fabricación (editable; puede corregir datos automáticos). */
  manufactureYearEdit?: string;
};

const drafts = new Map<string, InspectionUiDraft>();

export function takeInspectionDraft(key: string): InspectionUiDraft | undefined {
  const d = drafts.get(key);
  drafts.delete(key);
  return d;
}

/** Lee sin borrar — para caché de despacho que debe sobrevivir salir/volver. */
export function getInspectionDraft(key: string): InspectionUiDraft | undefined {
  return drafts.get(key);
}

export function clearInspectionDraft(key: string) {
  drafts.delete(key);
}

export function putInspectionDraft(key: string, draft: InspectionUiDraft) {
  drafts.set(key, draft);
}
