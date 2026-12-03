"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import styles from "./AppHeader.module.css";

const NAV = [
  { href: "/", label: "Overview", match: (p: string) => p === "/" || p.startsWith("/countries") },
  { href: "/employees", label: "Employees", match: (p: string) => p.startsWith("/employees") },
  { href: "/roles", label: "Compare roles", match: (p: string) => p.startsWith("/roles") },
  { href: "/pay-review", label: "Pay review", match: (p: string) => p.startsWith("/pay-review") },
];

export function AppHeader() {
  const pathname = usePathname() ?? "/";
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="EmployeeDesk home">
          <svg viewBox="0 0 28 28" className={styles.mark} aria-hidden="true">
            <line x1="3" y1="14" x2="25" y2="14" className={styles.markLine} />
            <rect x="8" y="8.5" width="12" height="11" rx="2.5" className={styles.markBox} />
            <line x1="14.5" y1="6" x2="14.5" y2="22" className={styles.markMedian} />
          </svg>
          <span className={styles.word}>EmployeeDesk</span>
        </Link>
        <nav aria-label="Main">
          <ul className={styles.nav}>
            {NAV.map((item) => {
              const active = item.match(pathname);
              return (
                <li key={item.href}>
                  <Link href={item.href} className={styles.link} aria-current={active ? "page" : undefined}>
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </header>
  );
}
