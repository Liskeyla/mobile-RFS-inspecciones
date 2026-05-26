import type { AppProfileId } from './types';

/** Solo navegador: evita que F5 borre la sesión demo del perfil en Expo Web. En nativo es no-op. */
const KEY = 'rfs_inspecciones_demo_profile_v1';

export function readWebStoredProfile(): AppProfileId | null {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return null;
    const raw = globalThis.sessionStorage.getItem(KEY);
    if (raw === 'rfs1' || raw === 'rfs3') return raw;
  } catch {
    /* modo privado, etc. */
  }
  return null;
}

export function writeWebStoredProfile(profile: AppProfileId | null) {
  try {
    if (typeof globalThis.sessionStorage === 'undefined') return;
    if (profile == null) globalThis.sessionStorage.removeItem(KEY);
    else globalThis.sessionStorage.setItem(KEY, profile);
  } catch {
    /* ignore */
  }
}

/** En web evita pérdida de perfil si el contexto llega tarde al montar pantallas dentro del stack. */
export function resolveDemoProfile(profileFromContext: AppProfileId | null): AppProfileId | null {
  return profileFromContext ?? readWebStoredProfile();
}
