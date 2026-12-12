import { createFileRoute } from "@tanstack/react-router";
import { AdminDashboardWorkspace } from "../components/AdminDashboardWorkspace";
import { requireAdminSession } from "../lib/admin-session";

export const Route = createFileRoute("/dashboard/")({
  beforeLoad: requireAdminSession,
  component: DashboardHomePage,
});

function DashboardHomePage() {
  return <AdminDashboardWorkspace activeTab="dashboard" />;
}
