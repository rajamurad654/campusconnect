import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { api } from "./api";

type User = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  misId: string;
  role: string;
  department?: string;
  profileImage?: string;
};

type AuthValue = {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  adminLogin: (email: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (u: User | null) => void;
};

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  // page refresh par token se user wapas lao (ab sessionStorage use ho raha hai)
  useEffect(() => {
    const token = sessionStorage.getItem("token");
    if (!token) {
      setLoading(false);
      return;
    }
    api<User>("/auth/me", { token })
      .then(setUser)
      .catch(() => sessionStorage.removeItem("token"))
      .finally(() => setLoading(false));
  }, []);

  async function signInWith(path: string, email: string, password: string) {
    const data = await api<{ token: string; user: User }>(path, {
      method: "POST",
      body: { email, password },
    });
    // Token save karein (ab sessionStorage mein)
    sessionStorage.setItem("token", data.token);
    setUser(data.user);
  }

  const login = (email: string, password: string) => signInWith("/auth/login", email, password);
  const adminLogin = (email: string, password: string) =>
    signInWith("/auth/admin/login", email, password);

  function logout() {
    // Logout par token hata dein
    sessionStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, logout, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}