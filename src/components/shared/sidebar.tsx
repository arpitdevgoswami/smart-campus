"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  ClipboardCheck,
  Ticket,
  Wallet,
  Users,
  Bell,
  MessageSquare,
  GraduationCap,
} from "lucide-react";

type Role = "ADMIN" | "FACULTY" | "STUDENT";

type NavItem = {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  roles: Role[];
};

const NAV: NavItem[] = [
  { href: "/dashboard",  label: "Dashboard",    icon: LayoutDashboard, roles: ["ADMIN", "FACULTY", "STUDENT"] },
  { href: "/attendance", label: "Attendance",   icon: ClipboardCheck,  roles: ["ADMIN", "FACULTY", "STUDENT"] },
  { href: "/tickets",    label: "Tickets",      icon: Ticket,          roles: ["ADMIN", "FACULTY", "STUDENT"] },
  { href: "/fees",       label: "Fees",         icon: Wallet,          roles: ["ADMIN", "STUDENT"] },
  { href: "/students",   label: "Students",     icon: Users,           roles: ["ADMIN", "FACULTY"] },
  { href: "/alerts",     label: "Alerts",       icon: Bell,            roles: ["ADMIN", "FACULTY"] },
  { href: "/chatbot",    label: "AI Assistant", icon: MessageSquare,   roles: ["ADMIN", "FACULTY"] },
];

export function Sidebar({ role }: { role: Role }) {
  const pathname = usePathname();
  const items = NAV.filter((item) => item.roles.includes(role));

  return (
    <aside className="w-64 shrink-0 border-r border-slate-800 bg-slate-900">
      <div className="flex h-16 items-center gap-2 border-b border-slate-800 px-6">
        <GraduationCap className="h-6 w-6 text-blue-400" />
        <span className="text-lg font-semibold">Smart Campus</span>
      </div>
      <nav className="mt-4 space-y-1 px-3">
        {items.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors ${
                active
                  ? "bg-blue-500/10 text-blue-400"
                  : "text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}