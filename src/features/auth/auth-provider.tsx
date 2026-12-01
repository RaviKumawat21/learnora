import { type ReactNode, useCallback, useEffect, useMemo, useState } from "react";
import type { Session, User } from "@supabase/supabase-js";
import { type AuthActionResult, AuthContext } from "@/features/auth/use-auth";
import { formatAuthError } from "@/features/auth/auth-errors";
import { queryClient } from "@/lib/query-client";
import { getSupabaseClient, isSupabaseConfigured } from "@/lib/supabase/client";
import type { ProfileRow } from "@/types/database";

async function fetchUserProfile(userId: string): Promise<ProfileRow | null> {
  const supabase = getSupabaseClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("id, full_name, avatar_url, timezone, created_at, updated_at")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    return null;
  }
  return data;
}

/**
 * Manages Supabase Auth session lifecycle, profile loading, and sign-in/sign-up/sign-out flows.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<ProfileRow | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const configError = isSupabaseConfigured
    ? null
    : "Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to .env.local.";

  const refreshProfile = useCallback(async () => {
    if (!isSupabaseConfigured || !user) {
      setProfile(null);
      return;
    }
    const nextProfile = await fetchUserProfile(user.id);
    setProfile(nextProfile);
  }, [user]);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      return;
    }

    const supabase = getSupabaseClient();
    let mounted = true;

    async function hydrateSession() {
      try {
        const { data, error } = await supabase.auth.getSession();
        if (!mounted) return;
        if (error) {
          setSession(null);
          setUser(null);
          setProfile(null);
          return;
        }
        setSession(data.session);
        setUser(data.session?.user ?? null);
        if (data.session?.user) {
          const loadedProfile = await fetchUserProfile(data.session.user.id);
          if (mounted) setProfile(loadedProfile);
        }
      } finally {
        if (mounted) setIsLoading(false);
      }
    }

    void hydrateSession();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!mounted) return;
      setSession(nextSession);
      setUser(nextSession?.user ?? null);

      if (!nextSession?.user) {
        setProfile(null);
        queryClient.clear();
        return;
      }

      void fetchUserProfile(nextSession.user.id).then((loadedProfile) => {
        if (mounted) setProfile(loadedProfile);
      });
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const signIn = useCallback(async (email: string, password: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase is not configured." };
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return { error: error ? formatAuthError(error) : null };
  }, []);

  const signUp = useCallback(
    async ({
      email,
      password,
      fullName,
    }: {
      email: string;
      password: string;
      fullName: string;
    }): Promise<AuthActionResult> => {
      if (!isSupabaseConfigured) {
        return { error: "Supabase is not configured." };
      }
      const supabase = getSupabaseClient();
      const emailRedirectTo =
        typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;

      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo,
          data: {
            full_name: fullName,
          },
        },
      });

      if (error) {
        return { error: formatAuthError(error) };
      }

      return {
        error: null,
        needsEmailConfirmation: !data.session,
      };
    },
    [],
  );

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase is not configured." };
    }
    const supabase = getSupabaseClient();
    const { error } = await supabase.auth.signOut();
    if (!error) {
      queryClient.clear();
      setSession(null);
      setUser(null);
      setProfile(null);
    }
    return { error: error ? formatAuthError(error) : null };
  }, []);

  const requestPasswordReset = useCallback(async (email: string): Promise<AuthActionResult> => {
    if (!isSupabaseConfigured) {
      return { error: "Supabase is not configured." };
    }
    const supabase = getSupabaseClient();
    const redirectTo = typeof window !== "undefined" ? `${window.location.origin}/auth` : undefined;
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
    return { error: error ? formatAuthError(error) : null };
  }, []);

  const value = useMemo(
    () => ({
      session,
      user,
      profile,
      isLoading,
      isConfigured: isSupabaseConfigured,
      configError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      refreshProfile,
    }),
    [
      session,
      user,
      profile,
      isLoading,
      configError,
      signIn,
      signUp,
      signOut,
      requestPasswordReset,
      refreshProfile,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
