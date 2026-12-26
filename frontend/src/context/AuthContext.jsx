import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("humehub_user")); } catch (_) { return null; }
  });

  function saveAuth(data) {
    localStorage.setItem("humehub_token", data.token);
    localStorage.setItem("humehub_user", JSON.stringify(data.user));
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem("humehub_token");
    localStorage.removeItem("humehub_user");
    setUser(null);
  }

  const value = useMemo(() => ({ user, saveAuth, logout }), [user]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
