"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, Wallet, AlertTriangle, TrendingUp, Users } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  PAID: "text-green-400 border-green-500/40 bg-green-500/10",
  PARTIAL: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  PENDING: "text-slate-300 border-slate-500/40 bg-slate-500/10",
  OVERDUE: "text-red-400 border-red-500/40 bg-red-500/10",
};

function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function FeesPage() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setRole(d?.user?.role || null);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) return <Skeleton className="h-96 w-full" />;
  if (!role) return <div className="text-red-400">Not logged in</div>;
  if (role === "STUDENT") return <StudentFeesView />;
  return <AdminFeesView />;
}

/* ---------- STUDENT SELF VIEW ---------- */

function StudentFeesView() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    fetch("/api/fees/me").then((r) => r.json()).then(setData);
  }, []);

  if (!data || data.error) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Fees</h1>
        <p className="mt-1 text-sm text-slate-400">
          {data.student.rollNumber} · {data.student.deptName} · Semester {data.student.semester}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Total Billed</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatINR(data.summary.totalAmount)}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-400">{formatINR(data.summary.paidAmount)}</div>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${data.summary.outstanding > 0 ? "text-red-400" : "text-green-400"}`}>
              {formatINR(data.summary.outstanding)}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Fee Records ({data.summary.records})</CardTitle></CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Semester</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead>Due Date</TableHead>
                <TableHead>Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.fees.map((f: any) => (
                <TableRow key={f.id}>
                  <TableCell>Sem {f.semester}</TableCell>
                  <TableCell className="text-right">{formatINR(f.totalAmount)}</TableCell>
                  <TableCell className="text-right">{formatINR(f.paidAmount)}</TableCell>
                  <TableCell className="text-right">{formatINR(f.outstanding)}</TableCell>
                  <TableCell className="text-xs">
                    {new Date(f.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    {f.overdue && (
                      <span className="ml-2 text-red-400">({f.daysOverdue}d late)</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={STATUS_COLORS[f.status]}>{f.status}</Badge>
                  </TableCell>
                </TableRow>
              ))}
              {data.fees.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-12 text-slate-500">
                    No fee records
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/* ---------- ADMIN VIEW ---------- */

type FeeRow = {
  id: string;
  studentId: string;
  rollNumber: string;
  studentName: string;
  studentEmail: string;
  deptCode: string;
  deptName: string;
  semester: number;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  dueDate: string;
  status: string;
  overdue: boolean;
  daysOverdue: number;
  defaultRisk: boolean;
};

type Stats = {
  totalRecords: number;
  totalAmount: number;
  paidAmount: number;
  outstanding: number;
  collectionRate: number;
  overdueCount: number;
  defaultRiskCount: number;
  paidCount: number;
  partialCount: number;
};

type DeptRow = { code: string; name: string; total: number; paid: number; rate: number };

function AdminFeesView() {
  const [fees, setFees] = useState<FeeRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [byDept, setByDept] = useState<DeptRow[]>([]);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [department, setDepartment] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/fees/stats").then((r) => (r.ok ? r.json() : null)).then((d) => {
      if (d?.stats) setStats(d.stats);
      if (d?.byDepartment) setByDept(d.byDepartment);
    });
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (department) params.set("department", department);
    const res = await fetch(`/api/fees?${params.toString()}`);
    const data = await res.json();
    setFees(data.fees || []);
    setLoading(false);
  }, [search, status, department]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Fees</h1>
        <p className="mt-1 text-sm text-slate-400">Fee collection and default tracking</p>
      </div>

      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard
            label="Collection Rate"
            value={`${stats.collectionRate}%`}
            icon={<TrendingUp className="h-4 w-4" />}
            tone={stats.collectionRate >= 75 ? "green" : stats.collectionRate >= 60 ? "amber" : "red"}
          />
          <StatCard
            label="Outstanding"
            value={formatINR(stats.outstanding)}
            icon={<Wallet className="h-4 w-4" />}
            tone="amber"
          />
          <StatCard
            label="Overdue"
            value={stats.overdueCount.toString()}
            icon={<AlertTriangle className="h-4 w-4" />}
            tone={stats.overdueCount > 20 ? "red" : "amber"}
          />
          <StatCard
            label="Default Risk (>30d)"
            value={stats.defaultRiskCount.toString()}
            icon={<Users className="h-4 w-4" />}
            tone={stats.defaultRiskCount > 10 ? "red" : "amber"}
          />
        </div>
      )}

      {byDept.length > 0 && (
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader><CardTitle className="text-base">Department Collection</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Code</TableHead>
                  <TableHead>Department</TableHead>
                  <TableHead className="text-right">Total Billed</TableHead>
                  <TableHead className="text-right">Collected</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {byDept.map((d) => (
                  <TableRow key={d.code}>
                    <TableCell className="font-mono text-xs">{d.code}</TableCell>
                    <TableCell>{d.name}</TableCell>
                    <TableCell className="text-right text-xs">{formatINR(d.total)}</TableCell>
                    <TableCell className="text-right text-xs">{formatINR(d.paid)}</TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={
                        d.rate >= 75 ? "text-green-400 border-green-500/40 bg-green-500/10" :
                        d.rate >= 60 ? "text-amber-400 border-amber-500/40 bg-amber-500/10" :
                        "text-red-400 border-red-500/40 bg-red-500/10"
                      }>
                        {d.rate}%
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            placeholder="Search name / roll no / email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72 pl-9"
          />
        </div>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All statuses</option>
          <option value="PAID">PAID</option>
          <option value="PARTIAL">PARTIAL</option>
          <option value="PENDING">PENDING</option>
          <option value="OVERDUE">OVERDUE</option>
        </select>
        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All departments</option>
          {["CSE","ECE","ME","CE","EE","IT","MBA","BSC"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <span className="ml-auto text-sm text-slate-500">
          {loading ? "Loading..." : `${fees.length} record${fees.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardContent className="p-0">
          <div className="max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-slate-900">
                <TableRow>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Dept</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                  <TableHead className="text-right">Paid</TableHead>
                  <TableHead className="text-right">Outstanding</TableHead>
                  <TableHead>Due</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {fees.map((f) => (
                  <TableRow
                    key={f.id}
                    onClick={() => (window.location.href = `/fees/${f.id}`)}
                    className="cursor-pointer hover:bg-slate-800/50"
                  >
                    <TableCell className="font-mono text-xs">{f.rollNumber}</TableCell>
                    <TableCell>{f.studentName}</TableCell>
                    <TableCell className="text-xs">{f.deptCode}</TableCell>
                    <TableCell className="text-right text-xs">{formatINR(f.totalAmount)}</TableCell>
                    <TableCell className="text-right text-xs">{formatINR(f.paidAmount)}</TableCell>
                    <TableCell className="text-right text-xs">{formatINR(f.outstanding)}</TableCell>
                    <TableCell className="text-xs">
                      {new Date(f.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      {f.overdue && (
                        <span className="ml-1 text-red-400">({f.daysOverdue}d)</span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={STATUS_COLORS[f.status]}>{f.status}</Badge>
                    </TableCell>
                  </TableRow>
                ))}
                {fees.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                      No fee records found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({
  label,
  value,
  icon,
  tone,
}: {
  label: string;
  value: string;
  icon: React.ReactNode;
  tone?: "green" | "amber" | "red";
}) {
  const colorClass =
    tone === "green"
      ? "text-green-400"
      : tone === "amber"
      ? "text-amber-400"
      : tone === "red"
      ? "text-red-400"
      : "text-slate-100";
  return (
    <Card className="border-slate-800 bg-slate-900">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-slate-400">{label}</CardTitle>
        <span className="text-slate-500">{icon}</span>
      </CardHeader>
      <CardContent>
        <div className={`text-2xl font-bold ${colorClass}`}>{value}</div>
      </CardContent>
    </Card>
  );
}