import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { LoginView } from "@/features/auth/LoginView";
import { getToken } from "@/lib/session";

const replace = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ replace }), usePathname: () => "/login" }));

const user = { id: 1, name: "Ananya Rao", title: "HR Manager", team: "People Operations", email: "a@x.example" };

function renderLogin() {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <LoginView />
      </AuthProvider>
    </QueryClientProvider>,
  );
}

afterEach(() => {
  vi.restoreAllMocks();
  replace.mockReset();
  localStorage.clear();
  window.history.replaceState(null, "", "/");
});

describe("LoginView", () => {
  it("signs in, keeps the token and goes to the page the user asked for", async () => {
    window.history.replaceState(null, "", "/login?next=%2Femployees");
    const fetch = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(new Response(JSON.stringify({ token: "tok", expires_at: "", user }), { status: 201 }));
    renderLogin();

    await userEvent.type(screen.getByLabelText(/work email/i), "a@x.example");
    await userEvent.type(screen.getByLabelText(/password/i), "correct-horse-1");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/employees"));
    expect(getToken()).toBe("tok");
    expect(fetch).toHaveBeenCalledWith("/api/session", expect.objectContaining({ method: "POST" }));
  });

  it("shows the API's message on a wrong password and clears the field", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ error: { code: "invalid_credentials", message: "Email or password is incorrect" } }), {
        status: 401,
      }),
    );
    renderLogin();

    await userEvent.type(screen.getByLabelText(/work email/i), "a@x.example");
    await userEvent.type(screen.getByLabelText(/password/i), "wrong-password");
    await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Email or password is incorrect");
    expect(screen.getByLabelText(/password/i)).toHaveValue("");
    expect(getToken()).toBeNull();
    expect(replace).not.toHaveBeenCalled();
  });
});
