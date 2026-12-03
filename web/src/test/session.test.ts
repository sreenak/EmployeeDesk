import { describe, expect, it } from "vitest";
import { currentUser, firstName, greeting } from "@/lib/session";

describe("session", () => {
  it("has a signed-in HR user with the fields the shell shows", () => {
    expect(currentUser.name).not.toBe("");
    expect(currentUser.title).not.toBe("");
    expect(currentUser.email).toContain("@");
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
