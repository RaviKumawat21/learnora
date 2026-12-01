import { createContext, useContext } from "react";
import type { Session, User } from "@supabase/supabase-js";
import type { ProfileRow } from "@/types/database";

export interface AuthActionResult {
  error: string | null;
  needsEmailConfirmation?: boolean;
}

export interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileRow | null;
  isLoading: boolean;
  isConfigured: boolean;
  configError: string | null;
  signIn: (email: string, password: string) => Promise<AuthActionResult>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
  }) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
  requestPasswordReset: (email: string) => Promise<AuthActionResult>;
  refreshProfile: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

/**
 * Accesses the current Supabase authentication state and auth actions.
 */
export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
