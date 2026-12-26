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
import { ArrowLeft, AlertTriangle, MapPin, Calendar, Package } from "lucide-react";

const TYPE_COLORS: Record<string, string> = {
  BUILDING: "text-blue-400 border-blue-500/40",
  FLOOR: "text-purple-400 border-purple-500/40",
  ROOM: "text-green-400 border-green-500/40",
  LAB: "text-amber-400 border-amber-500/40",
  EQUIPMENT: "text-slate-400 border-slate-500/40",
};
const CONDITION_COLORS: Record<string, string> = {
  GOOD: "text-green-400 border-green-500/40 bg-green-500/10",
  FAIR: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  POOR: "text-red-400 border-red-500/40 bg-red-500/10",
};
const STATUS_COLORS: Record<string, string> = {
  ACTIVE: "text-green-400 border-green-500/40",
  MAINTENANCE: "text-amber-400 border-amber-500/40",
  RETIRED: "text-slate-500 border-slate-600/40",
};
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

export default function AssetDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch(`/api/assets/${id}`)
      .then(async (r) => {
        const d = await r.json();
        if (!r.ok) throw new Error(d.error || "Failed");
        return d;
      })
      .then(setData)
      .catch((e) => setError(e.message));
  }, [id]);

  if (error) return <div className="rounded-md bg-red-500/10 p-4 text-red-400">{error}</div>;
  if (!data) return <Skeleton className="h-96 w-full" />;

  const a = data.asset;
  const s = data.summary;

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.back()} className="text-slate-400">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back
      </Button>

      {data.breadcrumb.length > 0 && (
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {data.breadcrumb.map((b: any) => (
            <span key={b.id} className="flex items-center gap-2">
              <Link href={`/assets/${b.id}`} className="hover:text-slate-100">{b.name}</Link>
              <span className="text-slate-700">/</span>
            </span>
          ))}
          <span className="text-slate-300">{a.name}</span>
        </div>
      )}

      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{a.name}</h1>
          <Badge variant="outline" className={TYPE_COLORS[a.type]}>{a.type}</Badge>
          <Badge variant="outline" className={CONDITION_COLORS[a.condition]}>{a.condition}</Badge>
          <Badge variant="outline" className={STATUS_COLORS[a.status]}>{a.status}</Badge>
          {s.isRecurring && (
            <Badge variant="outline" className="text-red-400 border-red-500/40 bg-red-500/10">
              <AlertTriangle className="mr-1 h-3 w-3" /> Recurring
            </Badge>
          )}
        </div>
        <p className="mt-1 text-sm text-slate-400 flex items-center gap-2">
          <MapPin className="h-3 w-3" /> {a.location}
        </p>
      </div>

      {s.isRecurring && (
        <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-400">
          <AlertTriangle className="mr-2 inline h-4 w-4" />
          Recurring failures detected — {s.recentTickets} tickets raised in the last 30 days. Consider scheduling an inspection.
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Total Complaints</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold">{s.totalTickets}</div></CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Open Complaints</CardTitle></CardHeader>
          <CardContent><div className={`text-3xl font-bold ${s.openTickets > 0 ? "text-red-400" : "text-green-400"}`}>{s.openTickets}</div></CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader className="pb-2"><CardTitle className="text-sm text-slate-400">Last 30 Days</CardTitle></CardHeader>
          <CardContent><div className="text-3xl font-bold">{s.recentTickets}</div></CardContent>
        </Card>
      </div>

      {data.children.length > 0 && (
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader><CardTitle className="text-base">Children ({data.children.length})</CardTitle></CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Tickets</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.children.map((c: any) => (
                  <TableRow key={c.id}>
                    <TableCell className="font-medium">{c.name}</TableCell>
                    <TableCell><Badge variant="outline" className={TYPE_COLORS[c.type]}>{c.type}</Badge></TableCell>
                    <TableCell><Badge variant="outline" className={CONDITION_COLORS[c.condition]}>{c.condition}</Badge></TableCell>
                    <TableCell><Badge variant="outline" className={STATUS_COLORS[c.status]}>{c.status}</Badge></TableCell>
                    <TableCell className="text-right text-xs text-slate-400">{c.ticketsCount}</TableCell>
                    <TableCell><Link href={`/assets/${c.id}`} className="text-xs text-blue-400 hover:underline">View →</Link></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Complaint History ({data.tickets.length})</CardTitle></CardHeader>
        <CardContent>
          {data.tickets.length === 0 ? (
            <p className="text-sm text-slate-500">No complaints raised for this asset</p>
          ) : (
            <div className="max-h-96 overflow-y-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data.tickets.map((t: any) => (
                    <TableRow key={t.id}>
                      <TableCell className="text-sm">{t.title}</TableCell>
                      <TableCell><Badge variant="outline" className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge></TableCell>
                      <TableCell><Badge variant="outline" className={TICKET_STATUS[t.status]}>{t.status.replace("_", " ")}</Badge></TableCell>
                      <TableCell className="text-xs text-slate-400">
                        {new Date(t.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
                      </TableCell>
                      <TableCell><Link href={`/tickets/${t.id}`} className="text-xs text-blue-400 hover:underline">View →</Link></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}