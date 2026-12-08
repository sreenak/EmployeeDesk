"use client";

import type { ReactNode } from "react";
import { TopNav } from "@/components/TopNav";
import { AuthGate, AuthProvider } from "@/features/auth/AuthProvider";
import styles from "@/app/layout.module.css";

function shell(children: ReactNode) {
  return (
    <>
      <a href="#main" className={styles.skip}>
        Skip to content
      </a>
      <TopNav />
      <main id="main" className={styles.main}>
        {children}
      </main>
      <footer className={styles.footer}>
        Salaries are stored in each country&apos;s currency. Cross-country views use fixed USD reference rates. Pay
        amounts are gross, before tax.
      </footer>
    </>
  );
}

/** Signed in: top bar, page and footer. Signed out: only the sign-in page. */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <AuthGate shell={shell}>{children}</AuthGate>
    </AuthProvider>
  );
}
