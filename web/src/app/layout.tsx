import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/public-sans";
import "./globals.css";
import { Providers } from "./providers";
import { TopNav } from "@/components/TopNav";
import styles from "./layout.module.css";

export const metadata: Metadata = {
  title: { default: "EmployeeDesk", template: "%s · EmployeeDesk" },
  description: "Salary management for HR: employee records, pay insights and pay review.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <a href="#main" className={styles.skip}>
            Skip to content
          </a>
          <TopNav />
          <main id="main" className={styles.main}>
            {children}
          </main>
          <footer className={styles.footer}>
            Salaries are stored in each country&apos;s currency. Cross-country views use fixed USD reference rates.
            Pay amounts are gross, before tax.
          </footer>
        </Providers>
      </body>
    </html>
  );
}
