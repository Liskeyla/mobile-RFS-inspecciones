import type { AppProfileId } from './types';

/** Usuarios de demostración (sin backend). Usuario y contraseña son el mismo literal, p. ej. `RFS 1`. */
export type DemoUser = {
  profile: AppProfileId;
  /** Texto que puede escribir el operador (se normaliza: espacios, minúsculas). */
  credential: string;
  title: string;
  summary: string;
};

export const DEMO_USERS: readonly DemoUser[] = [
  {
    profile: 'rfs1',
    credential: 'rfs 1',
    title: 'RFS 1',
    summary: 'Inspecciones Reefer, checklist completo (8 puntos, frontal, máquina, tapa).',
  },
  {
    profile: 'rfs3',
    credential: 'rfs 3',
    title: 'RFS 3',
    summary:
      'Inspecciones Dry: 7 puntos (incluye Front Panel debajo de Rigth Panel; Plywood; sin bloque máquina ni tapa).',
  },
] as const;

export function getDemoUserByProfile(id: AppProfileId): DemoUser | undefined {
  return DEMO_USERS.find((u) => u.profile === id);
}
