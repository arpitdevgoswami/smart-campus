"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, Users, UserCheck, UserX, AlertTriangle } from "lucide-react";

function rateBadge(rate: number) {
  if (rate >= 85) return "text-green-400 border-green-500/30 bg-green-500/10";
  if (rate >= 75) return "text-blue-400 border-blue-500/30 bg-blue-500/10";
  if (rate >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
  return "text-red-400 border-red-500/30 bg-red-500/10";
}

const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "text-green-400 border-green-500/30 bg-green-500/10",
  PROBATION: "text-amber-400 border-amber-500/30 bg-amber-500/10",
  SUSPENDED: "text-red-400 border-red-500/30 bg-red-500/10",
};

type StudentRow = {
  id: string;
  rollNumber: string;
  name: string;
  email: string;
  deptCode: string;
  deptName: string;
  semester: number;
  batchYear: number;
  status: string;
  enrollments: number;
  feeRecords: number;
  attendanceRate: number;
  attendanceTotal: number;
  attendancePresent: number;
};

export default function StudentsPage() {
  const [role, setRole] = useState<string | null>(null);
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [semester, setSemester] = useState("");
  const [status, setStatus] = useState("");
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setRole(d?.user?.role || null));
    // Pre-fill atRisk from URL (dashboard drill-down)
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("atRisk") === "1") setAtRiskOnly(true);
      const dept = params.get("department");
      if (dept) setDepartment(dept);
    }
  }, []);

  const load = useCallback(async () => {
    if (!role) return;
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (department) params.set("department", department);
    if (semester) params.set("semester", semester);
    if (status) params.set("status", status);
    if (atRiskOnly) params.set("atRisk", "1");
    const res = await fetch(`/api/students?${params.toString()}`);
    if (!res.ok) {
      setStudents([]);
      setLoading(false);
      return;
    }
    const data = await res.json();
    setStudents(data.students || []);
    setLoading(false);
  }, [search, department, semester, status, atRiskOnly, role]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  if (!role) return <Skeleton className="h-96 w-full" />;
  if (role === "STUDENT") {
    return (
      <div className="rounded-md bg-amber-500/10 p-4 text-amber-400">
        Not available for student accounts.
      </div>
    );
  }

  const stats = {
    total: students.length,
    active: students.filter((s) => s.status === "ACTIVE").length,
    atRisk: students.filter((s) => s.attendanceTotal > 0 && s.attendanceRate < 75).length,
    avgRate:
      students.length > 0
        ? Math.round((students.reduce((sum, s) => sum + s.attendanceRate, 0) / students.length) * 10) / 10
        : 0,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Students</h1>
        <p className="mt-1 text-sm text-slate-400">
          {role === "FACULTY" ? "Students in your department" : "Student directory & 360° profiles"}
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total" value={stats.total.toString()} icon={<Users className="h-4 w-4" />} />
        <StatCard label="Active" value={stats.active.toString()} icon={<UserCheck className="h-4 w-4" />} tone="green" />
        <StatCard label="At-Risk (<75%)" value={stats.atRisk.toString()} icon={<AlertTriangle className="h-4 w-4" />} tone={stats.atRisk > 50 ? "red" : stats.atRisk > 20 ? "amber" : "green"} />
        <StatCard label="Avg Attendance" value={`${stats.avgRate}%`} icon={<UserX className="h-4 w-4" />} tone={stats.avgRate >= 80 ? "green" : "amber"} />
      </div>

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
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All departments</option>
          {["CSE", "ECE", "ME", "CE", "EE", "IT", "MBA", "BSC"].map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={semester}
          onChange={(e) => setSemester(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8].map((s) => (
            <option key={s} value={s}>Sem {s}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="PROBATION">PROBATION</option>
          <option value="SUSPENDED">SUSPENDED</option>
        </select>
        <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-400">
          <input
            type="checkbox"
            checked={atRiskOnly}
            onChange={(e) => setAtRiskOnly(e.target.checked)}
            className="h-4 w-4 rounded border-slate-700"
          />
          At-risk only (&lt;75%)
        </label>
        <span className="ml-auto text-sm text-slate-500">
          {loading ? "Loading..." : `${students.length} student${students.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardContent className="p-0">
          <div className="max-h-[700px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-slate-900">
                <TableRow>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Dept</TableHead>
                  <TableHead className="text-right">Sem</TableHead>
                  <TableHead className="text-right">Batch</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Attendance</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => (
                  <TableRow key={s.id} className="hover:bg-slate-800/50">
                    <TableCell className="font-mono text-xs">{s.rollNumber}</TableCell>
                    <TableCell className="font-medium">{s.name}</TableCell>
                    <TableCell className="text-xs">{s.deptCode}</TableCell>
                    <TableCell className="text-right">{s.semester}</TableCell>
                    <TableCell className="text-right text-xs text-slate-400">{s.batchYear}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={STATUS_COLORS[s.status] || ""}>{s.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={rateBadge(s.attendanceRate)}>
                        {s.attendanceRate}%
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Link
                        href={`/students/${s.id}`}
                        className="text-xs text-blue-400 hover:underline"
                      >
                        View →
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
                {students.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500">
                      No students found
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