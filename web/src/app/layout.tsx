import type { Metadata } from "next";
import type { ReactNode } from "react";
import "@fontsource-variable/public-sans";
import "./globals.css";
import { Providers } from "./providers";
import { Sidebar } from "@/components/Sidebar";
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
          <div className={styles.shell}>
            <Sidebar />
            <main id="main" className={styles.main}>
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
