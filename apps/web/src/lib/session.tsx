import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { UNAUTHORIZED_EVENT, api, cachedUser, clearSession, getToken, setSession } from "./api";
import type { SessionUser } from "./types";

type AuthContextValue = {
  user: SessionUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<SessionUser>;
  register: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    role?: "owner" | "agent";
    workspaceName?: string;
  }) => Promise<SessionUser>;
  registerTenant: (input: {
    name: string;
    email: string;
    phone: string;
    password: string;
    moveInDate?: string;
    preferredUnit?: string;
  }) => Promise<SessionUser>;
  refresh: () => Promise<SessionUser | null>;
  logout: () => void;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function landingFor(role: SessionUser["role"]): string {
  if (role === "tenant") return "/portal";
  if (role === "caretaker") return "/tasks";
  return "/app";
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<SessionUser | null>(() => (getToken() ? cachedUser<SessionUser>() : null));
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    let alive = true;
    api<SessionUser>("/auth/me")
      .then((profile) => {
        if (!alive) return;
        setUser(profile);
        setSession(getToken()!, profile);
      })
      .catch(() => {
        if (alive) {
          clearSession();
          setUser(null);
        }
      })
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const result = await api<{ token: string; user: SessionUser }>("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setSession(result.token, result.user);
    setUser(result.user);
    return result.user;
  }, []);

  const register = useCallback<AuthContextValue["register"]>(async (input) => {
    const result = await api<{ token: string; user: SessionUser }>("/auth/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
    setSession(result.token, result.user);
    setUser(result.user);
    return result.user;
  }, []);

  const registerTenant = useCallback<AuthContextValue["registerTenant"]>(async (input) => {
    const result = await api<{ token: string; user: SessionUser }>("/auth/tenant/register", {
      method: "POST",
      body: JSON.stringify(input),
    });
    setSession(result.token, result.user);
    setUser(result.user);
    return result.user;
  }, []);

  const refresh = useCallback(async () => {
    const token = getToken();
    if (!token) return null;
    const profile = await api<SessionUser>("/auth/me");
    setSession(token, profile);
    setUser(profile);
    return profile;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, registerTenant, refresh, logout }),
    [user, loading, login, register, registerTenant, refresh, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
