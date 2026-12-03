import { afterEach, describe, expect, it, vi } from "vitest";
import { api, ApiError, toQueryString } from "@/lib/api";

const respond = (status: number, body?: unknown) =>
  vi.spyOn(globalThis, "fetch").mockResolvedValue(
    new Response(body === undefined ? null : JSON.stringify(body), { status }),
  );

afterEach(() => vi.restoreAllMocks());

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
});
