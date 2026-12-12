import { ClientOnly, useNavigate } from "@tanstack/react-router";
import { WanderProvider } from "../context/WanderContext";
import { WanderWebApp } from "../pages/admin/WanderWebApp";
import type { AdminTab } from "../lib/admin-tabs";
import { logoutDemoUser } from "../lib/demo-auth";

export function AdminDashboardWorkspace({ activeTab }: { activeTab: AdminTab }) {
  const navigate = useNavigate();

  const handleTabChange = (tab: AdminTab) => {
    if (tab === "dashboard") {
      void navigate({ to: "/dashboard" });
    } else {
      void navigate({ to: "/dashboard/$tab", params: { tab } });
    }
  };

  const handleLogout = () => {
    logoutDemoUser();
    void navigate({ to: "/admin/login" });
  };

  return (
    <ClientOnly>
      <WanderProvider>
        <WanderWebApp
          activeTab={activeTab}
          onActiveTabChange={handleTabChange}
          onLogout={handleLogout}
        />
      </WanderProvider>
    </ClientOnly>
  );
}
