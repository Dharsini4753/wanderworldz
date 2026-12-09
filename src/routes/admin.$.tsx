import { createFileRoute } from "@tanstack/react-router";
import { AdminApp } from "@/components/AdminApp";

export const Route = createFileRoute("/admin/$")({
  head: () => ({
    meta: [
      { title: "WanderWorld App — Travel Workspace" },
      { name: "description", content: "WanderWorld dedicated travel web application dashboard, cost calculator, and trip workspace." },
    ],
  }),
  component: AdminApp,
});
