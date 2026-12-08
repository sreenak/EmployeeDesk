"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Globe, LayoutDashboard, LogOut, Scale, TriangleAlert, Users } from "lucide-react";
import { Avatar } from "@/components/ui/data";
import { useAuth, useCurrentUser } from "@/features/auth/AuthProvider";
import styles from "./TopNav.module.css";

const NAV = [
  { href: "/", label: "Overview", icon: LayoutDashboard, match: (p: string) => p === "/" },
  { href: "/employees", label: "Employees", icon: Users, match: (p: string) => p.startsWith("/employees") },
  { href: "/countries", label: "Countries", icon: Globe, match: (p: string) => p.startsWith("/countries") },
  { href: "/roles", label: "Compare roles", icon: Scale, match: (p: string) => p.startsWith("/roles") },
  { href: "/pay-review", label: "Pay review", icon: TriangleAlert, match: (p: string) => p.startsWith("/pay-review") },
];

/**
 * The mark: an "E" whose arms are three salary bars of different lengths,
 * standing on a baseline, so it reads as both the initial and a pay chart.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#0e9384" />
      <rect x="8" y="7" width="3.2" height="18" rx="1.6" fill="#ffffff" />
      <rect x="8" y="7" width="16" height="4" rx="2" fill="#ffffff" />
      <rect x="8" y="14" width="11" height="4" rx="2" fill="#a6e8dc" />
      <rect x="8" y="21" width="14" height="4" rx="2" fill="#ffffff" />
    </svg>
  );
}

export function TopNav() {
  const pathname = usePathname() ?? "/";
  const currentUser = useCurrentUser();
  const { signOut } = useAuth();
  return (
    <header className={styles.bar}>
      <div className={styles.inner}>
        <Link href="/" className={styles.brand} aria-label="EmployeeDesk home">
          <BrandMark className={styles.mark} />
          <span className={styles.name}>EmployeeDesk</span>
        </Link>

        <nav aria-label="Main" className={styles.nav}>
          <ul>
            {NAV.map(({ href, label, icon: Icon, match }) => {
              const active = match(pathname);
              return (
                <li key={href}>
                  <Link href={href} className={styles.link} aria-current={active ? "page" : undefined}>
                    <Icon size={17} strokeWidth={2} aria-hidden="true" />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        <section className={styles.user} aria-label="Signed in as" title={currentUser.email}>
          <span className={styles.userText}>
            <span className={styles.userName}>{currentUser.name}</span>
            <span className={styles.userRole}>{currentUser.title}</span>
          </span>
          <Avatar name={currentUser.name} />
          <button type="button" className={styles.signOut} onClick={() => void signOut()} aria-label="Sign out" title="Sign out">
            <LogOut size={17} strokeWidth={2} aria-hidden="true" />
          </button>
        </section>
      </div>
    </header>
  );
}
