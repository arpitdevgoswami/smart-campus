"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  ClipboardCheck,
  Users,
  Wallet,
  Ticket,
  CheckCircle2,
  Activity,
} from "lucide-react";

type KpiData = {
  attendanceRate: number;
  atRiskStudents: number;
  feeCollectionRate: number;
  openCriticalTickets: number;
  slaCompliance: number;
  healthScore: number;
};

type TrendPoint = { date: string; rate: number };
type DeptPoint = { code: string; name: string; rate: number };

type Overview = {
  user: { name: string; role: string };
  kpis: KpiData;
  attendanceTrend: TrendPoint[];
  departmentAttendance: DeptPoint[];
};

type Direction = "higher" | "lower";
type Thresholds = { amber: number; red: number; direction: Direction };

const KPI_META: {
  key: keyof KpiData;
  label: string;
  unit: string;
  icon: React.ComponentType<{ className?: string }>;
  thresholds: Thresholds;
  format: (v: number) => string;
  href: string;
}[] = [
  {
    key: "attendanceRate",
    label: "Attendance Rate",
    unit: "%",
    icon: ClipboardCheck,
    thresholds: { amber: 80, red: 70, direction: "higher" },
    format: (v) => v.toFixed(1),
    href: "/attendance",
  },
  {
    key: "atRiskStudents",
    label: "At-Risk Students",
    unit: "",
    icon: Users,
    thresholds: { amber: 30, red: 60, direction: "lower" },
    format: (v) => Math.round(v).toString(),
    href: "/students?atRisk=1",
  },
  {
    key: "feeCollectionRate",
    label: "Fee Collection Rate",
    unit: "%",
    icon: Wallet,
    thresholds: { amber: 75, red: 60, direction: "higher" },
    format: (v) => v.toFixed(1),
    href: "/fees",
  },
  {
    key: "openCriticalTickets",
    label: "Open Critical Tickets",
    unit: "",
    icon: Ticket,
    thresholds: { amber: 3, red: 8, direction: "lower" },
    format: (v) => Math.round(v).toString(),
    href: "/tickets",
  },
  {
    key: "slaCompliance",
    label: "SLA Compliance",
    unit: "%",
    icon: CheckCircle2,
    thresholds: { amber: 85, red: 70, direction: "higher" },
    format: (v) => v.toFixed(1),
    href: "/tickets",
  },
  {
    key: "healthScore",
    label: "Campus Health Score",
    unit: "",
    icon: Activity,
    thresholds: { amber: 70, red: 55, direction: "higher" },
    format: (v) => v.toFixed(1),
    href: "/dashboard",
  },
];

function getStatus(value: number, t: Thresholds): "green" | "amber" | "red" {
  if (t.direction === "higher") {
    if (value < t.red) return "red";
    if (value < t.amber) return "amber";
    return "green";
  }
  if (value > t.red) return "red";
  if (value > t.amber) return "amber";
  return "green";
}

const STATUS_BADGE: Record<string, string> = {
  green: "text-green-400 border-green-500/30 bg-green-500/10",
  amber: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  red: "text-red-400 border-red-500/30 bg-red-500/10",
};

const STATUS_LABEL: Record<string, string> = {
  green: "Healthy",
  amber: "Watch",
  red: "Alert",
};

export default function DashboardPage() {
  const [data, setData] = useState<Overview | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/dashboard/overview")
      .then((r) => {
        if (!r.ok) throw new Error("Failed to load");
        return r.json();
      })
      .then(setData)
      .catch(() => setError("Failed to load dashboard"));
  }, []);

  if (error) {
    return (
      <div className="rounded-md bg-red-500/10 p-4 text-red-400">{error}</div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-sm text-slate-400">
          {data
            ? `Welcome back, ${data.user.name} · Live campus operations overview`
            : "Loading live campus operations overview…"}
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {KPI_META.map((kpi) => {
          const Icon = kpi.icon;
          if (!data) {
            return (
              <Card key={kpi.key} className="border-slate-800 bg-slate-900">
                <CardHeader>
                  <Skeleton className="h-4 w-32" />
                </CardHeader>
                <CardContent>
                  <Skeleton className="h-8 w-20" />
                </CardContent>
              </Card>
            );
          }
          const value = data.kpis[kpi.key];
          const status = getStatus(value, kpi.thresholds);
          return (
            <Link
              key={kpi.key}
              href={kpi.href}
              className="block h-full rounded-lg transition-colors hover:ring-1 hover:ring-slate-700"
            >
              <Card className="border-slate-800 bg-slate-900 h-full">
                <CardHeader className="flex flex-row items-center justify-between pb-2">
                  <CardTitle className="text-sm font-medium text-slate-400">
                    {kpi.label}
                  </CardTitle>
                  <Icon
                    className={`h-4 w-4 ${
                      status === "green"
                        ? "text-green-400"
                        : status === "amber"
                        ? "text-amber-400"
                        : "text-red-400"
                    }`}
                  />
                </CardHeader>
                <CardContent>
                  <div className="flex items-baseline gap-2">
                    <span className="text-3xl font-bold text-slate-100">
                      {kpi.format(value)}
                    </span>
                    {kpi.unit && (
                      <span className="text-sm text-slate-500">{kpi.unit}</span>
                    )}
                  </div>
                  <Badge
                    variant="outline"
                    className={`mt-2 ${STATUS_BADGE[status]}`}
                  >
                    {STATUS_LABEL[status]}
                  </Badge>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-base">Attendance Trend</CardTitle>
          </CardHeader>
          <CardContent>
            {!data ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <LineChart data={data.attendanceTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis
                    dataKey="date"
                    stroke="#64748b"
                    fontSize={11}
                    interval="preserveStartEnd"
                  />
                  <YAxis stroke="#64748b" fontSize={11} domain={[50, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid #334155",
                      color: "#e2e8f0",
                    }}
                    labelStyle={{ color: "#94a3b8" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="rate"
                    stroke="#3b82f6"
                    strokeWidth={2}
                    dot={false}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900">
          <CardHeader>
            <CardTitle className="text-base">Department Attendance</CardTitle>
          </CardHeader>
          <CardContent>
            {!data ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={data.departmentAttendance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="code" stroke="#64748b" fontSize={12} />
                  <YAxis stroke="#64748b" fontSize={11} domain={[50, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      border: "1px solid #334155",
                      color: "#e2e8f0",
                    }}
                    labelStyle={{ color: "#94a3b8" }}
                  />
                  <Bar dataKey="rate" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}