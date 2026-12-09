import { createFileRoute } from "@tanstack/react-router";
import { HomePage, homeHead } from "@/components/HomePage";

export const Route = createFileRoute("/admin")({
  head: homeHead,
  component: HomePage,
});
