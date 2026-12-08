import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, toQueryString } from "@/lib/api";
import { getToken, setToken, SIGNED_OUT_EVENT } from "@/lib/session";

const respond = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});

describe("toQueryString", () => {
  it("drops empty values", () => {
    expect(toQueryString({ q: "asha", country: "", page: 2, sort: undefined })).toBe("?q=asha&page=2");
    expect(toQueryString({})).toBe("");
  });
});

describe("api client", () => {
  it("calls the proxied API path", async () => {
    const fetch = respond(200, { data: [], meta: { page: 1, per_page: 25, total: 0, total_pages: 1 } });
    await api.employees({ q: "rao", country: "IN" });
    expect(fetch).toHaveBeenCalledWith("/api/employees?q=rao&country=IN", expect.any(Object));
  });

  it("turns validation failures into an ApiError with field messages", async () => {
    respond(422, { error: { code: "validation_failed", message: "Please correct", fields: { email: ["has already been taken"] } } });
    const error = await api.createEmployee({} as never).catch((e) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(422);
    expect(error.fields).toEqual({ email: ["has already been taken"] });
  });

  it("handles 204 No Content on delete", async () => {
    respond(204);
    await expect(api.deleteEmployee(1)).resolves.toBeUndefined();
  });

  it("still raises a readable error when the body isn't JSON", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("<html>Bad gateway</html>", { status: 502 }));
    await expect(api.overview()).rejects.toThrow("Request failed (502)");
  });

  it("sends the stored token as a bearer header", async () => {
    setToken("tok-123");
    const fetch = respond(200, { user: {}, expires_at: "" });
    await api.me();
    const headers = fetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer tok-123");
  });

  it("sends no Authorization header when signed out", async () => {
    const fetch = respond(200, { user: {}, expires_at: "" });
    await api.me();
    const headers = fetch.mock.calls[0]?.[1]?.headers as Record<string, string>;
    expect(headers).not.toHaveProperty("Authorization");
  });

  it("drops a rejected token and announces the sign-out", async () => {
    setToken("expired");
    const listener = vi.fn();
    window.addEventListener(SIGNED_OUT_EVENT, listener);
    respond(401, { error: { code: "unauthorized", message: "Please sign in to continue" } });

    await expect(api.overview()).rejects.toMatchObject({ status: 401 });
    expect(getToken()).toBeNull();
    expect(listener).toHaveBeenCalledOnce();
    window.removeEventListener(SIGNED_OUT_EVENT, listener);
  });
});
