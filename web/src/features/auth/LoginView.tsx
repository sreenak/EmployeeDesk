"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { BrandMark } from "@/components/TopNav";
import { Button, Callout, TextField } from "@/components/ui/controls";
import { ApiError } from "@/lib/api";
import { safeNextPath } from "@/lib/session";
import { useAuth } from "./AuthProvider";
import styles from "./LoginView.module.css";

function nextPath(): string {
  return safeNextPath(new URLSearchParams(window.location.search).get("next"));
}

export function LoginView() {
  const { status, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Already signed in (e.g. a bookmarked /login): go straight in.
  useEffect(() => {
    if (status === "signed-in") router.replace(nextPath());
  }, [status, router]);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email.trim(), password);
    } catch (e) {
      setError(
        e instanceof ApiError && (e.status === 401 || e.status === 429)
          ? e.message
          : "Couldn't reach EmployeeDesk. Check your connection and try again.",
      );
      setPassword("");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main id="main" className={styles.page}>
      <form className={styles.card} onSubmit={onSubmit} aria-labelledby="login-title" noValidate>
        <div className={styles.brand}>
          <BrandMark className={styles.mark} />
          <span>EmployeeDesk</span>
        </div>
        <h1 id="login-title" className={styles.title}>
          Sign in
        </h1>
        <p className={styles.lede}>For HR staff. Use your work email.</p>

        {error && <Callout tone="error">{error}</Callout>}

        <TextField label="Work email" type="email" name="email" autoComplete="username" isRequired value={email} onChange={setEmail} />
        <TextField
          label="Password"
          type="password"
          name="password"
          autoComplete="current-password"
          isRequired
          value={password}
          onChange={setPassword}
        />
        <Button type="submit" variant="primary" isDisabled={submitting || !email.trim() || !password} className={styles.submit}>
          {submitting ? "Signing in…" : "Sign in"}
        </Button>
      </form>
    </main>
  );
}
