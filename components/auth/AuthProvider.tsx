"use client";

import React, { createContext, useCallback, useContext, useMemo, useState, useEffect } from "react";
import { usePathname } from "next/navigation";

export type SessionUser = {
  id: number;
  nama_panggilan: string;
  email: string;
  role: string; // "admin" | "user" dst
} | null;

type AuthContextValue = {
  user: SessionUser;
  role: string;
  isLoggedIn: boolean;
  ready: boolean;
  refreshMe: () => Promise<void>;
};

const AuthCtx = createContext<AuthContextValue>({
  user: null,
  role: "user",
  isLoggedIn: false,
  ready: false,
  refreshMe: async () => {},
});

export default function AuthProvider({
  initialUser,
  children,
}: {
  initialUser: SessionUser;
  children: React.ReactNode;
}) {
  const pathname = usePathname();

  const [user, setUser] = useState<SessionUser>(initialUser);
  const [ready, setReady] = useState<boolean>(Boolean(initialUser));

  const refreshMe = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      const json = await res.json().catch(() => ({}));
      setUser(json?.user ?? null);
    } catch {
      setUser(null);
    } finally {
      setReady(true);
    }
  }, []);

  // kalau initialUser null, ambil sekali saat mount
  useEffect(() => {
    if (!initialUser) refreshMe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // penting: setelah login (navigasi dari /auth ke halaman lain),
  // user di provider masih bisa null → maka refresh saat pathname berubah jika user null
  useEffect(() => {
    if (!user) refreshMe();
  }, [pathname, user, refreshMe]);

  const value = useMemo<AuthContextValue>(() => {
  const role = String(user?.role ?? "user").trim().toLowerCase();
  return {
    user,
    role,
    isLoggedIn: Boolean(user),
    ready,
    refreshMe,
  };
}, [user, ready, refreshMe]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}

export function useAuth() {
  return useContext(AuthCtx);
}