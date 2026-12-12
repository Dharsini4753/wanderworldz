import { beforeEach, describe, expect, it } from "vitest";
import { getDemoSession, loginDemoUser, logoutDemoUser } from "../lib/demo-auth";
import { requireAdminSession } from "../lib/admin-session";

const ADMIN_EMAIL = "dharsini@wanderworldz.com";
const ADMIN_PASSWORD = "wanderworld@323";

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

describe("admin authentication", () => {
  beforeEach(() => {
    installLocalStorageMock();
  });

  it("authenticates only the configured admin and returns the fixed profile", () => {
    const result = loginDemoUser(ADMIN_EMAIL, ADMIN_PASSWORD);

    expect(result).toMatchObject({
      success: true,
      message: "Welcome back, Dharsini!",
      user: {
        fullName: "Dharsini",
        email: ADMIN_EMAIL,
      },
    });
    expect(getDemoSession()).toMatchObject({ fullName: "Dharsini", email: ADMIN_EMAIL });
    expect(() => requireAdminSession()).not.toThrow();
  });

  it("rejects all non-exact credentials without creating a session", () => {
    const attempts: [string, string][] = [
      ["someone@example.com", ADMIN_PASSWORD],
      [ADMIN_EMAIL, "wrong-password"],
      [ADMIN_EMAIL.toUpperCase(), ADMIN_PASSWORD],
      [` ${ADMIN_EMAIL}`, ADMIN_PASSWORD],
    ];

    for (const [email, password] of attempts) {
      expect(loginDemoUser(email, password)).toEqual({
        success: false,
        message: "Invalid admin email or password.",
      });
      expect(getDemoSession()).toBeNull();
    }
  });

  it("does not accept legacy signup records as an admin session", () => {
    window.localStorage.setItem(
      "wanderworld_demo_session",
      JSON.stringify({
        id: "user-legacy",
        fullName: "Other User",
        email: "other@example.com",
        phone: "123456789",
        joinedAt: "2026-01-01",
      }),
    );
    window.localStorage.setItem("wanderworld_demo_users", JSON.stringify([]));

    expect(getDemoSession()).toBeNull();
    expect(() => requireAdminSession()).toThrow();
  });

  it("signs out without clearing customer bookings", () => {
    window.localStorage.setItem("wwz_bookings", JSON.stringify([{ id: "WWZ-public-1" }]));
    loginDemoUser(ADMIN_EMAIL, ADMIN_PASSWORD);

    logoutDemoUser();

    expect(getDemoSession()).toBeNull();
    expect(window.localStorage.getItem("wwz_bookings")).toBe(
      JSON.stringify([{ id: "WWZ-public-1" }]),
    );
  });
});
