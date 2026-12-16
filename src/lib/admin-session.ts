import { redirect } from "@tanstack/react-router";
import { isCurrentUserAdmin } from "./supabase";

export const requireAdminSession = async () => {
  if (typeof window === "undefined") return;

  if (!(await isCurrentUserAdmin())) {
    throw redirect({ to: "/admin/login" });
  }
};
