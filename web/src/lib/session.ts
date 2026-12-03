/**
 * The signed-in HR user.
 *
 * Authentication is out of scope for this assessment, so the portal behaves as
 * if one HR manager is already signed in. Everything that shows "who is using
 * the app" reads from here, so swapping in a real session later (e.g. from an
 * auth provider) only touches this file. The defaults can be overridden at
 * build time with NEXT_PUBLIC_HR_* variables.
 */
export interface SessionUser {
  name: string;
  title: string;
  team: string;
  email: string;
}

export const currentUser: SessionUser = {
  name: process.env.NEXT_PUBLIC_HR_NAME || "Ananya Rao",
  title: process.env.NEXT_PUBLIC_HR_TITLE || "HR Manager",
  team: process.env.NEXT_PUBLIC_HR_TEAM || "People Operations",
  email: process.env.NEXT_PUBLIC_HR_EMAIL || "ananya.rao@employeedesk.example",
};

export function firstName(name: string): string {
  return name.trim().split(/\s+/)[0] ?? name;
}

/** "Good morning" before 12:00, "Good afternoon" before 17:00, otherwise "Good evening". */
export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}
