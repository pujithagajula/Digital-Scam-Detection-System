import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { getCurrentUser, login, logout, register } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState("loading");

  const refreshSession = useCallback(async () => {
    setStatus("loading");
    try {
      const response = await getCurrentUser();
      setUser(response.user);
      setStatus("authenticated");
    } catch (error) {
      setUser(null);
      if (error.status === 401) {
        setStatus("unauthenticated");
      } else {
        setStatus("error");
      }
    }
  }, []);

  useEffect(() => {
    refreshSession();
  }, [refreshSession]);

  const signIn = useCallback(async (credentials) => {
    const response = await login(credentials);
    setUser(response.user);
    setStatus("authenticated");
    return response;
  }, []);

  const signUp = useCallback(async (details) => {
    const response = await register(details);
    setUser(response.user);
    setStatus("authenticated");
    return response;
  }, []);

  const signOut = useCallback(async () => {
    await logout();
    setUser(null);
    setStatus("unauthenticated");
  }, []);

  const value = useMemo(
    () => ({ user, status, signIn, signUp, signOut, refreshSession }),
    [user, status, signIn, signUp, signOut, refreshSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider.");
  }
  return context;
}
