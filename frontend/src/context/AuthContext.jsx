import { createContext, useContext, useMemo, useState } from "react";
import { session } from "../services/api";

const AuthContext = createContext(null);

/** Session is kept in sessionStorage so a page reload does not sign the user out. */
export function AuthProvider({ children }) {
  const [current, setCurrent] = useState(session.current);

  const value = useMemo(
    () => ({
      user: current?.user ?? null,
      isAdmin: current?.user?.role === "admin",
      isAuthenticated: Boolean(current?.token),
      setAuthSession: ({ user, token }) => {
        session.set({ user, token });
        setCurrent({ user, token });
      },
      clearAuthSession: () => {
        session.set(null);
        setCurrent(null);
      },
    }),
    [current],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
