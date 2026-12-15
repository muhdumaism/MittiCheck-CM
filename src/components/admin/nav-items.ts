import {
  Building2,
  Library,
  CalendarDays,
  ClipboardList,
  FileText,
  FlaskConical,
  History,
  LayoutDashboard,
  ScanLine,
  Settings,
  SlidersHorizontal,
  TestTubes,
  UserCog,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface NavItem {
  href: string;
  key: string;
  icon: LucideIcon;
  adminOnly?: boolean;
  exact?: boolean;
}

export const NAV_MAIN: NavItem[] = [
  { href: "/admin", key: "dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/bookings", key: "bookings", icon: ClipboardList },
  { href: "/admin/checkin", key: "checkin", icon: ScanLine },
  { href: "/admin/results", key: "results", icon: FlaskConical },
  { href: "/admin/slots", key: "slots", icon: CalendarDays },
  { href: "/admin/farmers", key: "farmers", icon: Users },
  { href: "/admin/reports", key: "reports", icon: FileText },
];

export const NAV_ADMIN: NavItem[] = [
  { href: "/admin/labs", key: "labs", icon: Building2, adminOnly: true },
  { href: "/labs", key: "directory", icon: Library },
  { href: "/admin/staff", key: "staff", icon: UserCog, adminOnly: true },
  { href: "/admin/test-types", key: "testTypes", icon: TestTubes, adminOnly: true },
  { href: "/admin/ratings", key: "ratings", icon: SlidersHorizontal, adminOnly: true },
  { href: "/admin/audit", key: "audit", icon: History, adminOnly: true },
  { href: "/admin/settings", key: "settings", icon: Settings },
];

export function isActive(pathname: string, item: NavItem) {
  return item.exact ? pathname === item.href : pathname === item.href || pathname.startsWith(`${item.href}/`);
}
