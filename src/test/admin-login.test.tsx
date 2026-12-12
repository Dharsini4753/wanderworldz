import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { AdminLoginPage } from "../routes/admin.login";

function installLocalStorageMock() {
  const values = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return values.size;
    },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => Array.from(values.keys())[index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
  Object.defineProperty(window, "localStorage", { configurable: true, value: storage });
  Object.defineProperty(globalThis, "localStorage", { configurable: true, value: storage });
}

async function renderLoginPage() {
  const rootRoute = createRootRoute();
  const loginRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/admin/login",
    component: AdminLoginPage,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([loginRoute]),
    history: createMemoryHistory({ initialEntries: ["/admin/login"] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
}

describe("Admin login page", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("omits demo shortcuts and shows an inline error for invalid credentials", async () => {
    await renderLoginPage();

    expect(screen.queryByRole("button", { name: /auto-fill demo/i })).not.toBeInTheDocument();
    expect(screen.queryByText(/demo mode|6\+ character password/i)).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "other@example.com" },
    });
    fireEvent.change(screen.getByLabelText("Password"), {
      target: { value: "not-the-password" },
    });
    fireEvent.click(screen.getByRole("button", { name: /sign in/i }));

    expect(screen.getByRole("alert")).toHaveTextContent("Invalid admin email or password.");
    expect(window.localStorage.getItem("wanderworld_demo_session")).toBeNull();
  });
});
