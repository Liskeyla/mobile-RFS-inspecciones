import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';

import { matchDemoSignIn } from './matchDemoSignIn';
import type { AppProfileId } from './types';
import { readWebStoredProfile, writeWebStoredProfile } from './webProfileStorage';

export type { AppProfileId } from './types';

type AuthContextValue = {
  profile: AppProfileId | null;
  isAuthenticated: boolean;
  /** Devuelve el perfil si las credenciales son válidas, si no `null`. */
  signIn: (usuario: string, contraseña: string) => AppProfileId | null;
  signOut: () => void;
};

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function normalizeRfsCredential(raw: string): string {
  return raw.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfileState] = useState<AppProfileId | null>(() => readWebStoredProfile());

  const commitProfile = useCallback((next: AppProfileId | null) => {
    setProfileState(next);
    writeWebStoredProfile(next);
  }, []);

  const signIn = useCallback((usuario: string, contraseña: string): AppProfileId | null => {
    const match = matchDemoSignIn(usuario, contraseña);
    if (!match) return null;
    commitProfile(match);
    return match;
  }, [commitProfile]);

  const signOut = useCallback(() => commitProfile(null), [commitProfile]);

  const value = useMemo<AuthContextValue>(
    () => ({
      profile,
      isAuthenticated: profile !== null,
      signIn,
      signOut,
    }),
    [profile, signIn, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
