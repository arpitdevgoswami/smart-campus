"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";

function rateBadge(rate: number) {
  if (rate >= 85) return "text-green-400 border-green-500/30 bg-green-500/10";
  if (rate >= 75) return "text-blue-400 border-blue-500/30 bg-blue-500/10";
  if (rate >= 60) return "text-amber-400 border-amber-500/30 bg-amber-500/10";
  return "text-red-400 border-red-500/30 bg-red-500/10";
}

export default function StudentAttendanceDetail() {
  const params = useParams();
  const router = useRouter();
  const id = params.studentId as string;
  const [detail, setDetail] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/attendance/student/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed");
        return d;
      })
      .then(setDetail)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="rounded-md bg-red-500/10 p-4 text-red-400">{error}</div>;
  if (!detail) return <Skeleton className="h-96 w-full" />;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="text-slate-400">
        <ArrowLeft className="h-4 w-4 mr-2" /> Back
      </Button>

      <div>
        <h1 className="text-2xl font-bold">{detail.student.name}</h1>
        <p className="mt-1 text-sm text-slate-400">
          <span className="font-mono">{detail.student.rollNumber}</span> · {detail.student.department} ·
          Semester {detail.student.semester} · Batch {detail.student.batchYear}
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
              {detail.overall.rate >= 75 ? "Eligible" : "Not Eligible (<75%)"}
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