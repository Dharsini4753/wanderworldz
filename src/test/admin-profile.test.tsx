import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { WanderProvider } from "../context/WanderContext";
import { WanderWebApp } from "../pages/admin/WanderWebApp";
import { CurrencyProvider } from "../lib/currency";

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

function openProfileTab() {
  render(
    <CurrencyProvider>
      <WanderProvider>
        <WanderWebApp onLogout={() => {}} />
      </WanderProvider>
    </CurrencyProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: /admin profile/i }));
}

describe("Admin My Profile tab", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("allows profile edits to be discarded without changing saved profile data", async () => {
    openProfileTab();

    fireEvent.click(screen.getByRole("button", { name: /edit profile/i }));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: "Changed Name" } });
    fireEvent.click(screen.getByRole("button", { name: /discard changes/i }));

    expect(screen.getByLabelText(/full name/i)).toHaveValue("Dharsini");
    expect(screen.getByLabelText(/full name/i)).toBeDisabled();
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem("wwz_profile") ?? "{}").name).toBe("Dharsini");
    });
  });

  it("shows field errors and does not save invalid profile details", async () => {
    openProfileTab();

    fireEvent.click(screen.getByRole("button", { name: /edit profile/i }));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: " " } });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "not-an-email" },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), { target: { value: "123" } });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(screen.getByText("Enter your full name.")).toBeInTheDocument();
    expect(screen.getByText("Enter a valid email address.")).toBeInTheDocument();
    expect(
      screen
        .getAllByRole("alert")
        .some((alert) => /10-digit indian mobile number/i.test(alert.textContent ?? "")),
    ).toBe(true);
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem("wwz_profile") ?? "{}").name).toBe("Dharsini");
    });
  });

  it("saves valid profile details through the existing context persistence", async () => {
    openProfileTab();

    fireEvent.click(screen.getByRole("button", { name: /edit profile/i }));
    fireEvent.change(screen.getByLabelText(/full name/i), { target: { value: "New Traveler" } });
    fireEvent.change(screen.getByLabelText(/email address/i), {
      target: { value: "new@example.com" },
    });
    fireEvent.change(screen.getByLabelText(/country calling code/i), {
      target: { value: "US" },
    });
    fireEvent.change(screen.getByLabelText(/phone number/i), {
      target: { value: "4155550132" },
    });
    fireEvent.click(screen.getByRole("button", { name: /save changes/i }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Your profile changes have been saved.",
    );
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem("wwz_profile") ?? "{}")).toMatchObject({
        name: "New Traveler",
        email: "new@example.com",
        phone: "+14155550132",
        phoneCountryCode: "US",
      });
    });
  });

  it("uses the authenticated admin identity instead of stale profile details", async () => {
    window.localStorage.setItem(
      "wanderworld_demo_session",
      JSON.stringify({
        id: "wanderworld-admin",
        fullName: "Dharsini",
        email: "dharsini@wanderworldz.com",
        phone: "+91 98765 43210",
        joinedAt: "2026-01-15",
      }),
    );
    window.localStorage.setItem(
      "wwz_profile",
      JSON.stringify({
        name: "Old Name",
        email: "old@example.com",
        phone: "+1 415 555 0100",
        bio: "Saved profile bio",
      }),
    );

    openProfileTab();

    expect(screen.getByLabelText(/full name/i)).toHaveValue("Dharsini");
    expect(screen.getByLabelText(/email address/i)).toHaveValue("dharsini@wanderworldz.com");
    expect(screen.getByLabelText(/phone number/i)).toHaveValue("4155550100");
    await waitFor(() => {
      expect(JSON.parse(window.localStorage.getItem("wwz_profile") ?? "{}")).toMatchObject({
        name: "Dharsini",
        email: "dharsini@wanderworldz.com",
        bio: "Saved profile bio",
      });
    });
  });
});
