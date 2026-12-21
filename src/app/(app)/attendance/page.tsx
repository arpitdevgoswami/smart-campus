"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Search, Users, AlertTriangle, TrendingUp } from "lucide-react";

function rateBadge(rate: number) {
  if (rate >= 85) return "text-green-400 border-green-500/30 bg-green-500/10";
  if (rate >= 75) return "text-blue-400 border-blue-500/30 bg-blue-500/10";
  if (rate >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
  return "text-red-400 border-red-500/30 bg-red-500/10";
}

type Overview = {
  overall: { totalStudents: number; atRisk: number; avgRate: number; totalRecords: number };
  departments: { id: string; code: string; name: string; students: number; avgRate: number; atRisk: number }[];
  trend: { date: string; rate: number }[];
};

type StudentRow = {
  id: string; rollNumber: string; name: string; email: string;
  deptCode: string; deptName: string; semester: number;
  totalDays: number; presentDays: number; rate: number;
};

export default function AttendancePage() {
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
  if (role === "STUDENT") return <StudentSelfView />;
  return <StaffView />;
}

/* ---------- STUDENT VIEW ---------- */

function StudentSelfView() {
  const [detail, setDetail] = useState<any>(null);
  useEffect(() => {
    fetch("/api/attendance/me").then((r) => r.json()).then(setDetail);
  }, []);

  if (!detail || detail.error) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">My Attendance</h1>
        <p className="mt-1 text-sm text-slate-400">
          {detail.student.rollNumber} · {detail.student.department} · Semester {detail.student.semester}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Overall Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{detail.overall.rate}%</div>
            <Badge variant="outline" className={`mt-2 ${rateBadge(detail.overall.rate)}`}>
              {detail.overall.rate >= 75 ? "Eligible" : "Below 75% — Not Eligible"}
            </Badge>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Present / Total</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {detail.overall.present} <span className="text-lg text-slate-500">/ {detail.overall.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Courses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{detail.perCourse.length}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Per-Course Breakdown</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Course</TableHead>
                <TableHead className="text-right">Present</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="text-right">Rate</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {detail.perCourse.map((c: any) => (
                <TableRow key={c.courseCode}>
                  <TableCell className="font-mono text-xs">{c.courseCode}</TableCell>
                  <TableCell>{c.courseName}</TableCell>
                  <TableCell className="text-right">{c.present}</TableCell>
                  <TableCell className="text-right">{c.total}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={rateBadge(c.rate)}>{c.rate}%</Badge>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Recent Attendance (last 40)</CardTitle></CardHeader>
        <CardContent>
          <div className="max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Course</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {detail.recent.map((r: any) => (
                  <TableRow key={r.id}>
                    <TableCell className="text-xs">
                      {new Date(r.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                    </TableCell>
                    <TableCell className="text-xs">{r.courseCode} — {r.courseName}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={
                        r.status === "PRESENT" ? "text-green-400 border-green-500/30" :
                        r.status === "LATE" ? "text-amber-400 border-amber-500/30" :
                        "text-red-400 border-red-500/30"
                      }>
                        {r.status}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/* ---------- STAFF VIEW ---------- */

function StaffView() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Attendance</h1>
        <p className="mt-1 text-sm text-slate-400">Campus-wide attendance analytics</p>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="students">Students</TabsTrigger>
        </TabsList>
        <TabsContent value="overview" className="mt-4"><OverviewTab /></TabsContent>
        <TabsContent value="students" className="mt-4"><StudentsTab /></TabsContent>
      </Tabs>
    </div>
  );
}

function OverviewTab() {
  const [data, setData] = useState<Overview | null>(null);
  useEffect(() => {
    fetch("/api/attendance/summary").then((r) => r.json()).then(setData);
  }, []);

  if (!data) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Students" value={data.overall.totalStudents.toString()} icon={<Users className="h-4 w-4" />} />
        <StatCard label="Avg Attendance" value={`${data.overall.avgRate}%`} icon={<TrendingUp className="h-4 w-4" />} tone={data.overall.avgRate >= 80 ? "green" : "amber"} />
        <StatCard label="At-Risk (<75%)" value={data.overall.atRisk.toString()} icon={<AlertTriangle className="h-4 w-4" />} tone={data.overall.atRisk > 50 ? "red" : "amber"} />
        <StatCard label="Total Records" value={data.overall.totalRecords.toLocaleString()} icon={<TrendingUp className="h-4 w-4" />} />
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Department Breakdown</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Department</TableHead>
                <TableHead className="text-right">Students</TableHead>
                <TableHead className="text-right">Avg Rate</TableHead>
                <TableHead className="text-right">At-Risk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.departments.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-xs">{d.code}</TableCell>
                  <TableCell>{d.name}</TableCell>
                  <TableCell className="text-right">{d.students}</TableCell>
                  <TableCell className="text-right">
                    <Badge variant="outline" className={rateBadge(d.avgRate)}>{d.avgRate}%</Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    {d.atRisk > 0 ? (
                      <span className="text-red-400 font-medium">{d.atRisk}</span>
                    ) : (
                      <span className="text-slate-500">0</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Daily Attendance Trend</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart data={data.trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="date" stroke="#64748b" fontSize={11} interval="preserveStartEnd" />
              <YAxis stroke="#64748b" fontSize={11} domain={[50, 100]} />
              <Tooltip contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155", color: "#e2e8f0" }} />
              <Line type="monotone" dataKey="rate" stroke="#3b82f6" strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, icon, tone }: { label: string; value: string; icon: React.ReactNode; tone?: "green" | "amber" | "red" }) {
  const colorClass = tone === "green" ? "text-green-400" : tone === "amber" ? "text-amber-400" : tone === "red" ? "text-red-400" : "text-slate-100";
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

function StudentsTab() {
  const [students, setStudents] = useState<StudentRow[]>([]);
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [atRiskOnly, setAtRiskOnly] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (department) params.set("department", department);
    if (atRiskOnly) params.set("atRisk", "1");
    const res = await fetch(`/api/attendance/students?${params.toString()}`);
    const data = await res.json();
    setStudents(data.students || []);
    setLoading(false);
  }, [search, department, atRiskOnly]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  const depts = Array.from(new Map(students.map((s) => [s.deptCode, s.deptName])).entries());

  return (
    <div className="space-y-4">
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
          <div className="max-h-[600px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-slate-900">
                <TableRow>
                  <TableHead>Roll No</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Dept</TableHead>
                  <TableHead className="text-right">Sem</TableHead>
                  <TableHead className="text-right">Present / Total</TableHead>
                  <TableHead className="text-right">Rate</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {students.map((s) => (
                  <TableRow key={s.id} className="hover:bg-slate-800/50">
                    <TableCell className="font-mono text-xs">{s.rollNumber}</TableCell>
                    <TableCell>{s.name}</TableCell>
                    <TableCell className="text-xs">{s.deptCode}</TableCell>
                    <TableCell className="text-right">{s.semester}</TableCell>
                    <TableCell className="text-right text-xs text-slate-400">
                      {s.presentDays} / {s.totalDays}
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="outline" className={rateBadge(s.rate)}>{s.rate}%</Badge>
                    </TableCell>
                    <TableCell>
                      <Link href={`/attendance/${s.id}`} className="text-xs text-blue-400 hover:underline">
                        View →
                      </Link>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}