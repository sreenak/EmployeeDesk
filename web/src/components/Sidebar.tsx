"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, LayoutDashboard, Scale, TriangleAlert, Users } from "lucide-react";
import { Avatar } from "@/components/ui/data";
import { currentUser } from "@/lib/session";
import styles from "./Sidebar.module.css";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, match: (p: string) => p === "/" },
  { href: "/employees", label: "Employees", icon: Users, match: (p: string) => p.startsWith("/employees") },
  { href: "/countries", label: "Countries", icon: Globe, match: (p: string) => p.startsWith("/countries") },
  { href: "/roles", label: "Compare roles", icon: Scale, match: (p: string) => p.startsWith("/roles") },
  { href: "/pay-review", label: "Pay review", icon: TriangleAlert, match: (p: string) => p.startsWith("/pay-review") },
];

export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#0e9384" />
      <line x1="6" y1="16" x2="26" y2="16" stroke="#a6e3d8" strokeWidth="2" strokeLinecap="round" />
      <rect x="10.5" y="11" width="11" height="10" rx="2.5" fill="#ccefe9" stroke="#ffffff" strokeWidth="1.5" />
      <line x1="16.5" y1="8.5" x2="16.5" y2="23.5" stroke="#0b2b2e" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}

export function Sidebar() {
  const pathname = usePathname() ?? "/";
  return (
    <aside className={styles.sidebar}>
      <Link href="/" className={styles.brand} aria-label="EmployeeDesk home">
        <BrandMark className={styles.mark} />
        <span>
          <span className={styles.name}>EmployeeDesk</span>
          <span className={styles.tagline}>Salary management</span>
        </span>
      </Link>

      <nav aria-label="Main" className={styles.nav}>
        <ul>
          {NAV.map(({ href, label, icon: Icon, match }) => {
            const active = match(pathname);
            return (
              <li key={href}>
                <Link href={href} className={styles.link} aria-current={active ? "page" : undefined}>
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <p className={styles.footnote}>
        Salaries are stored in each country&apos;s currency. Cross-country views use fixed USD reference rates.
      </p>

      <section className={styles.user} aria-label="Signed in as" title={currentUser.email}>
        <Avatar name={currentUser.name} />
        <span className={styles.userText}>
          <span className={styles.userName}>{currentUser.name}</span>
          <span className={styles.userRole}>{currentUser.title}</span>
          <span className={styles.userRole}>{currentUser.team}</span>
        </span>
      </section>
    </aside>
  );
}
