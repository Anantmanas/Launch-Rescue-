"use client";

import * as React from "react";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
}

const AuthContext = React.createContext<AuthContextValue>({
  user: null,
  isAuthenticated: false,
  setUser: () => undefined,
});

interface AuthProviderProps {
  initialUser: User | null;
  children: React.ReactNode;
}

export function AuthProvider({ initialUser, children }: AuthProviderProps) {
  const [override, setOverride] = React.useState<{
    base: User | null;
    value: User | null;
  } | null>(null);

  const user = override && override.base === initialUser ? override.value : initialUser;

  const setUser = React.useCallback<React.Dispatch<React.SetStateAction<User | null>>>(
    (updater) => {
      setOverride((prev) => {
        const current =
          prev && prev.base === initialUser ? prev.value : initialUser;
        const next =
          typeof updater === "function" ? updater(current) : updater;
        return { base: initialUser, value: next };
      });
    },
    [initialUser],
  );

  const value = React.useMemo(
    () => ({ user, isAuthenticated: Boolean(user), setUser }),
    [user, setUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  return React.useContext(AuthContext);
}
