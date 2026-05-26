import type { AppProfileId } from './types';

/**
 * Compara credenciales ignorando espacios: "RFS 3", "RFS3", "rfs  3" → "rfs3".
 * Muchos operadores escriben sin espacio y antes el login fallaba y quedaba efecto RFS 1.
 */
export function compactCredentialKey(raw: string): string {
  return raw.normalize('NFKC').trim().toLowerCase().replace(/\s+/g, '');
}

/** Usuario y contraseña iguales y válidos para la demo → perfil, si no `null`. */
export function matchDemoSignIn(usuario: string, contraseña: string): AppProfileId | null {
  const u = compactCredentialKey(usuario);
  const p = compactCredentialKey(contraseña);
  if (!u || u !== p) return null;
  if (u === 'rfs1') return 'rfs1';
  if (u === 'rfs3') return 'rfs3';
  return null;
}
