"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  ReactNode,
  useCallback,
} from "react";
import { api, errorMessage } from "./api";

export interface User {
  id: string;
  firstName: string;
  lastName?: string | null;
  email: string;
  phone: string;
  roleId: string;
  role: string;
  createdAt?: string;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (
    email: string,
    password: string,
  ) => Promise<{ success: boolean; error?: string }>;
  signup: (data: {
    firstName: string;
    lastName?: string;
    email: string;
    phone: string;
    password: string;
  }) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

/** User as the API (or old localStorage) may send it; role can be a name or { name } */
type RawUser = Omit<User, "role" | "lastName"> & {
  lastName?: string | null;
  role?: string | { name?: string } | null;
};

function normalizeUser(raw: RawUser): User {
  const roleName =
    typeof raw.role === "object" && raw.role !== null
      ? raw.role.name
      : raw.role;

  return {
    id: raw.id,
    firstName: raw.firstName,
    lastName: raw.lastName ?? null,
    email: raw.email,
    phone: raw.phone,
    roleId: raw.roleId,
    role: roleName ?? "customer",
    createdAt: raw.createdAt,
  };
}

function persistSession(
  user: User,
  accessToken: string,
  refreshToken: string,
) {
  localStorage.setItem("oltimo_user", JSON.stringify(user));
  localStorage.setItem("oltimo_token", accessToken);
  localStorage.setItem("oltimo_refresh_token", refreshToken);
}

function clearSession() {
  localStorage.removeItem("oltimo_user");
  localStorage.removeItem("oltimo_token");
  localStorage.removeItem("oltimo_refresh_token");
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // restore the saved session once, right after mount
  useEffect(() => {
    void Promise.resolve().then(() => {
      try {
        const storedUser = localStorage.getItem("oltimo_user");
        const storedToken = localStorage.getItem("oltimo_token");
        if (storedUser && storedToken) {
          setUser(normalizeUser(JSON.parse(storedUser) as RawUser));
          setToken(storedToken);
        }
      } catch {
        clearSession();
      }
      setIsLoading(false);
    });
  }, []);

  const login = async (email: string, password: string) => {
    try {
      const res = await api<{
        success: boolean;
        data: {
          user: RawUser;
          accessToken: string;
          refreshToken: string;
        };
      }>("/auth/login", {
        method: "POST",
        body: { email, password },
        skipAuth: true,
      });

      const normalized = normalizeUser(res.data.user);
      setUser(normalized);
      setToken(res.data.accessToken);
      persistSession(
        normalized,
        res.data.accessToken,
        res.data.refreshToken, // MUST store this
      );

      return { success: true };
    } catch (err) {
      return { success: false, error: errorMessage(err, "Login failed") };
    }
  };

  const signup = async (data: {
    firstName: string;
    lastName?: string;
    email: string;
    phone: string;
    password: string;
  }) => {
    try {
      const res = await api<{
        success: boolean;
        data: {
          user: RawUser;
          accessToken: string;
          refreshToken: string;
        };
      }>("/auth/register", {
        method: "POST",
        body: data,
        skipAuth: true,
      });

      const normalized = normalizeUser(res.data.user);
      setUser(normalized);
      setToken(res.data.accessToken);
      persistSession(
        normalized,
        res.data.accessToken,
        res.data.refreshToken,
      );

      return { success: true };
    } catch (err) {
      return { success: false, error: errorMessage(err, "Signup failed") };
    }
  };

  const logout = useCallback(async () => {
    const refreshToken = localStorage.getItem("oltimo_refresh_token");

    if (refreshToken) {
      try {
        await api("/auth/logout", {
          method: "POST",
          body: { refreshToken },
          skipAuth: true,
        });
      } catch (err) {
        console.error("Logout API failed:", err);
        // still clear local session below
      }
    }

    setUser(null);
    setToken(null);
    clearSession();
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, token, isLoading, login, signup, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}