import { afterEach, describe, expect, it } from "vitest";
import { clearToken, firstName, getToken, greeting, safeNextPath, setToken } from "@/lib/session";

afterEach(() => localStorage.clear());

describe("session", () => {
  it("keeps the bearer token in localStorage until cleared", () => {
    expect(getToken()).toBeNull();
    setToken("abc");
    expect(getToken()).toBe("abc");
    clearToken();
    expect(getToken()).toBeNull();
  });

  it("only follows same-origin paths after sign-in", () => {
    expect(safeNextPath("/employees?q=rao")).toBe("/employees?q=rao");
    expect(safeNextPath(null)).toBe("/");
    expect(safeNextPath("https://evil.example")).toBe("/");
    expect(safeNextPath("//evil.example")).toBe("/");
    expect(safeNextPath("/\\evil.example")).toBe("/");
    expect(safeNextPath("/login")).toBe("/");
  });

  it("uses the first word of the name", () => {
    expect(firstName("Ananya Rao")).toBe("Ananya");
    expect(firstName("  Mei  ")).toBe("Mei");
  });

  it("greets by time of day", () => {
    expect(greeting(new Date(2026, 0, 1, 9))).toBe("Good morning");
    expect(greeting(new Date(2026, 0, 1, 12))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 0, 1, 16, 59))).toBe("Good afternoon");
    expect(greeting(new Date(2026, 0, 1, 17))).toBe("Good evening");
  });
});
