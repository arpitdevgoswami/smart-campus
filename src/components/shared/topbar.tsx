"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { LogOut, User } from "lucide-react";
import { useState } from "react";

type Role = "ADMIN" | "FACULTY" | "STUDENT" | "MAINTENANCE";

const ROLE_COLORS: Record<Role, string> = {
  ADMIN:   "bg-purple-500/10 text-purple-400 border-purple-500/30",
  FACULTY: "bg-blue-500/10 text-blue-400 border-blue-500/30",
  STUDENT: "bg-green-500/10 text-green-400 border-green-500/30",
  MAINTENANCE: "bg-amber-500/10 text-amber-400 border-amber-500/30",
};

export function Topbar({
  name,
  role,
  email,
}: {
  name: string;
  role: Role;
  email: string;
}) {
  const router = useRouter();
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  return (
    <header className="flex h-16 items-center justify-between border-b border-slate-800 bg-slate-900 px-6">
      <div className="text-sm text-slate-400"></div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-800">
            <User className="h-4 w-4 text-slate-400" />
          </div>
          <div className="text-right">
            <p className="text-sm font-medium leading-tight">{name}</p>
            <p className="text-xs text-slate-500 leading-tight">{email}</p>
          </div>
          <Badge variant="outline" className={ROLE_COLORS[role]}>
            {role}
          </Badge>
        </div>

        <Button
          variant="ghost"
          size="sm"
          onClick={handleLogout}
          disabled={loggingOut}
          className="text-slate-400 hover:text-red-400"
        >
          <LogOut className="h-4 w-4 mr-2" />
          {loggingOut ? "Signing out..." : "Sign out"}
        </Button>
      </div>
    </header>
  );
}