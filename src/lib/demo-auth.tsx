import React, { useState, useEffect } from "react";

export interface DemoUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  joinedAt: string;
}

const SESSION_KEY = "wanderworld_demo_session";
const ADMIN_EMAIL = "dharsini@wanderworldz.com";
const ADMIN_PASSWORD = "wanderworld@323";

const ADMIN_USER: DemoUser = {
  id: "wanderworld-admin",
  fullName: "Dharsini",
  email: ADMIN_EMAIL,
  phone: "+91 98765 43210",
  joinedAt: "2026-01-15",
};

export function getDemoSession(): DemoUser | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const user = JSON.parse(raw) as Partial<DemoUser>;
    return user.id === ADMIN_USER.id && user.email === ADMIN_EMAIL ? ADMIN_USER : null;
  } catch {
    return null;
  }
}

export function loginDemoUser(email: string, password: string) {
  if (email !== ADMIN_EMAIL || password !== ADMIN_PASSWORD) {
    return {
      success: false,
      message: "Invalid admin email or password.",
    };
  }

  localStorage.setItem(SESSION_KEY, JSON.stringify(ADMIN_USER));
  window.dispatchEvent(new Event("wanderworld-auth-change"));

  return {
    success: true,
    message: `Welcome back, ${ADMIN_USER.fullName}!`,
    user: ADMIN_USER,
  };
}

export function logoutDemoUser() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new Event("wanderworld-auth-change"));
}

export function useDemoAuth() {
  const [user, setUser] = useState<DemoUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const sync = () => {
      setUser(getDemoSession());
      setIsLoading(false);
    };
    sync();
    window.addEventListener("wanderworld-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("wanderworld-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  return {
    user,
    isAuthenticated: !!user,
    isLoading,
    logout: logoutDemoUser,
  };
}

export function DemoAuthProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default DemoAuthProvider;