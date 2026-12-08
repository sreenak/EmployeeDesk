"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { clearToken, getToken, setToken, SIGNED_OUT_EVENT, type SessionUser } from "@/lib/session";

type Status = "loading" | "signed-in" | "signed-out";

interface AuthContextValue {
  status: Status;
  user: SessionUser | null;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside <AuthProvider>");
  return value;
}

/** The signed-in user; only call below <AuthGate>, which renders nothing else until there is one. */
export function useCurrentUser(): SessionUser {
  const { user } = useAuth();
  if (!user) throw new Error("useCurrentUser called while signed out");
  return user;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<Status>("loading");
  const [user, setUser] = useState<SessionUser | null>(null);

  const signedOut = useCallback(() => {
    clearToken();
    setUser(null);
    setStatus("signed-out");
    // Never show the next person data cached for the last one.
    queryClient.clear();
  }, [queryClient]);

  // Restore the session from a stored token on first load.
  useEffect(() => {
    if (!getToken()) {
      setStatus("signed-out");
      return;
    }
    let cancelled = false;
    api
      .me()
      .then(({ user }) => {
        if (cancelled) return;
        setUser(user);
        setStatus("signed-in");
      })
      .catch(() => !cancelled && signedOut());
    return () => {
      cancelled = true;
    };
  }, [signedOut]);

  useEffect(() => {
    window.addEventListener(SIGNED_OUT_EVENT, signedOut);
    return () => window.removeEventListener(SIGNED_OUT_EVENT, signedOut);
  }, [signedOut]);

  const signIn = useCallback(async (email: string, password: string) => {
    const result = await api.signIn(email, password);
    setToken(result.token);
    setUser(result.user);
    setStatus("signed-in");
  }, []);

  const signOut = useCallback(async () => {
    try {
      await api.signOut();
    } catch {
      // Already invalid on the server; signing out locally is what matters.
    }
    signedOut();
  }, [signedOut]);

  const value = useMemo(() => ({ status, user, signIn, signOut }), [status, user, signIn, signOut]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Shows /login to signed-out visitors and the app shell to signed-in ones,
 * redirecting between them and remembering where the user was headed.
 */
export function AuthGate({ shell, children }: { shell: (children: ReactNode) => ReactNode; children: ReactNode }) {
  const { status } = useAuth();
  const pathname = usePathname() ?? "/";
  const router = useRouter();
  const onLogin = pathname === "/login";

  useEffect(() => {
    if (status === "signed-out" && !onLogin) {
      const next = pathname + window.location.search;
      router.replace(next === "/" ? "/login" : `/login?next=${encodeURIComponent(next)}`);
    }
  }, [status, onLogin, pathname, router]);

  if (onLogin) return <>{children}</>;
  if (status !== "signed-in") return null;
  return <>{shell(children)}</>;
}
