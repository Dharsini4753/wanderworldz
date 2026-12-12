import { createFileRoute, redirect } from "@tanstack/react-router";
import { AdminDashboardWorkspace } from "../components/AdminDashboardWorkspace";
import { requireAdminSession } from "../lib/admin-session";
import { isAdminTab } from "../lib/admin-tabs";

export const Route = createFileRoute("/dashboard/$tab")({
  beforeLoad: ({ params }) => {
    requireAdminSession();
    if (!isAdminTab(params.tab) || params.tab === "dashboard") {
      throw redirect({ to: "/dashboard" });
    }
  },
  component: DashboardTabPage,
});

function DashboardTabPage() {
  const { tab } = Route.useParams();
  if (!isAdminTab(tab)) {
    throw new Error(`Unsupported dashboard view: ${tab}`);
  }
  return <AdminDashboardWorkspace activeTab={tab} />;
}
