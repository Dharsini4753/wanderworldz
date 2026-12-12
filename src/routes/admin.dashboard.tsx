import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboardWorkspace } from "../components/AdminDashboardWorkspace";
import { requireAdminSession } from "../lib/admin-session";

export const Route = createFileRoute("/admin/dashboard")({
  beforeLoad: requireAdminSession,
  component: AdminDashboardPage,
});

function AdminDashboardPage() {
  return <AdminDashboardWorkspace activeTab="dashboard" />;
}
