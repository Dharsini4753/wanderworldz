import { redirect } from "@tanstack/react-router";
import { getDemoSession } from "./demo-auth";

export const requireAdminSession = () => {
  if (typeof window === "undefined") return;

  if (!getDemoSession()) {
    throw redirect({ to: "/admin/login" });
  }
};
