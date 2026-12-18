import React from "react";

export interface DemoUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  joinedAt: string;
}

export function getDemoSession(): DemoUser | null {
  return null;
}

export function loginDemoUser(_email: string, _password: string) {
  return {
    success: false,
    message: "Demo login is disabled. Sign in with your Supabase account.",
  };
}

export function logoutDemoUser() {
  // Demo login is disabled; no-op.
}

export function useDemoAuth() {
  return {
    user: null as DemoUser | null,
    isAuthenticated: false,
    isLoading: false,
    logout: logoutDemoUser,
  };
}

export function DemoAuthProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}

export default DemoAuthProvider;
