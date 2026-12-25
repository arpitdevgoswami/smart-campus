"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ArrowLeft, AlertTriangle, User, Phone, Mail, Calendar, MapPin } from "lucide-react";

const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "text-red-400 border-red-500/40 bg-red-500/10",
  HIGH: "text-orange-400 border-orange-500/40 bg-orange-500/10",
  MEDIUM: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  LOW: "text-slate-400 border-slate-500/40 bg-slate-500/10",
};
const TICKET_STATUS: Record<string, string> = {
  OPEN: "text-slate-300 border-slate-500/40 bg-slate-500/10",
  ASSIGNED: "text-blue-400 border-blue-500/40 bg-blue-500/10",
  IN_PROGRESS: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  RESOLVED: "text-green-400 border-green-500/40 bg-green-500/10",
  CLOSED: "text-slate-500 border-slate-600/40 bg-slate-600/10",
};
const FEE_STATUS: Record<string, string> = {
  PAID: "text-green-400 border-green-500/40 bg-green-500/10",
  PARTIAL: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  PENDING: "text-slate-300 border-slate-500/40 bg-slate-500/10",
  OVERDUE: "text-red-400 border-red-500/40 bg-red-500/10",
};

function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}
function rateBadge(rate: number) {
  if (rate >= 85) return "text-green-400 border-green-500/30 bg-green-500/10";
  if (rate >= 75) return "text-blue-400 border-blue-500/30 bg-blue-500/10";
  if (rate >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
  return "text-red-400 border-red-500/30 bg-red-500/10";
}

export default function Student360Page() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/students/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed to load");
        return d;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="rounded-md bg-red-500/10 p-4 text-red-400">{error}</div>;
  if (!data) return <Skeleton className="h-96 w-full" />;

  const s = data.student;
  const a = data.attendance;
  const f = data.fees;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/students")} className="text-slate-400">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Students
      </Button>

      <div className="flex items-start gap-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-800">
          <User className="h-8 w-8 text-slate-400" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{s.name}</h1>
            <Badge variant="outline" className="font-mono">{s.rollNumber}</Badge>
            {data.flags.atRisk && (
              <Badge variant="outline" className="text-red-400 border-red-500/40 bg-red-500/10">
                <AlertTriangle className="mr-1 h-3 w-3" /> At Risk
              </Badge>
            )}
            {data.flags.feeDefaultRisk && (
              <Badge variant="outline" className="text-red-400 border-red-500/40 bg-red-500/10">
                Fee Default Risk
              </Badge>
            )}
          </div>
          <p className="mt-1 text-sm text-slate-400">
            {s.deptName} ({s.deptCode}) · Semester {s.semester} · Batch {s.batchYear}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Attendance Rate</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{a.overall.rate}%</div>
            <p className="mt-1 text-xs text-slate-500">
              {a.overall.present} / {a.overall.total} sessions
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Fee Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-3xl font-bold ${f.summary.outstanding > 0 ? "text-red-400" : "text-green-400"}`}>
              {formatINR(f.summary.outstanding)}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {formatINR(f.summary.paidAmount)} / {formatINR(f.summary.totalAmount)} paid
            </p>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-slate-400">Open Tickets</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">
              {data.tickets.filter((t: any) => !["RESOLVED", "CLOSED"].includes(t.status)).length}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {data.tickets.length} total raised
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="overview">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="attendance">Attendance</TabsTrigger>
          <TabsTrigger value="fees">Fees</TabsTrigger>
          <TabsTrigger value="tickets">Tickets</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="border-slate-800 bg-slate-900">
              <CardHeader><CardTitle className="text-base">Personal Information</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-center gap-2 text-slate-400">
                  <Mail className="h-4 w-4" /><span>{s.email}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Phone className="h-4 w-4" /><span>{s.phone || "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <User className="h-4 w-4" /><span>Guardian: {s.guardianName || "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Phone className="h-4 w-4" /><span>{s.guardianPhone || "—"}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-400">
                  <Calendar className="h-4 w-4" /><span>Enrolled {new Date(s.createdAt).toLocaleDateString()}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="border-slate-800 bg-slate-900">
              <CardHeader><CardTitle className="text-base">Enrollments ({data.enrollments.length})</CardTitle></CardHeader>
              <CardContent>
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {data.enrollments.map((e: any) => (
                    <div key={e.courseCode} className="flex items-center justify-between rounded-md bg-slate-800/50 px-3 py-2 text-sm">
                      <div>
                        <p className="font-medium">{e.courseName}</p>
                        <p className="font-mono text-xs text-slate-500">{e.courseCode} · Sem {e.semester}</p>
                      </div>
                      <span className="text-xs text-slate-400">{e.credits} cr</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="attendance" className="mt-4">
          <Card className="border-slate-800 bg-slate-900">
            <CardHeader><CardTitle className="text-base">Per-Course Attendance</CardTitle></CardHeader>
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
                  {a.perCourse.map((c: any) => (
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
        </TabsContent>

        <TabsContent value="fees" className="mt-4">
          <Card className="border-slate-800 bg-slate-900">
            <CardHeader><CardTitle className="text-base">Fee Records ({f.records.length})</CardTitle></CardHeader>
            <CardContent>
              {f.records.length === 0 ? (
                <p className="text-sm text-slate-500">No fee records</p>
              ) : (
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
                    {f.records.map((r: any) => (
                      <TableRow key={r.id}>
                        <TableCell>Sem {r.semester}</TableCell>
                        <TableCell className="text-right">{formatINR(r.totalAmount)}</TableCell>
                        <TableCell className="text-right">{formatINR(r.paidAmount)}</TableCell>
                        <TableCell className="text-right">{formatINR(r.outstanding)}</TableCell>
                        <TableCell className="text-xs">
                          {new Date(r.dueDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
                          {r.overdue && <span className="ml-2 text-red-400">({r.daysOverdue}d)</span>}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={FEE_STATUS[r.status]}>{r.status}</Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="tickets" className="mt-4">
          <Card className="border-slate-800 bg-slate-900">
            <CardHeader><CardTitle className="text-base">Tickets Raised ({data.tickets.length})</CardTitle></CardHeader>
            <CardContent>
              {data.tickets.length === 0 ? (
                <p className="text-sm text-slate-500">No tickets raised by this student</p>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Title</TableHead>
                      <TableHead>Priority</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Category</TableHead>
                      <TableHead>Created</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.tickets.map((t: any) => (
                      <TableRow key={t.id}>
                        <TableCell className="text-sm">{t.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={TICKET_STATUS[t.status]}>{t.status.replace("_", " ")}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-slate-400">{t.category}</TableCell>
                        <TableCell className="text-xs text-slate-400">
                          {new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}