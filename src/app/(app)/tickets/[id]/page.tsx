"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Clock, User, MapPin, Calendar } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  OPEN: "text-slate-300 border-slate-500/40 bg-slate-500/10",
  ASSIGNED: "text-blue-400 border-blue-500/40 bg-blue-500/10",
  IN_PROGRESS: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  RESOLVED: "text-green-400 border-green-500/40 bg-green-500/10",
  CLOSED: "text-slate-500 border-slate-600/40 bg-slate-600/10",
};
const PRIORITY_COLORS: Record<string, string> = {
  CRITICAL: "text-red-400 border-red-500/40 bg-red-500/10",
  HIGH: "text-orange-400 border-orange-500/40 bg-orange-500/10",
  MEDIUM: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  LOW: "text-slate-400 border-slate-500/40 bg-slate-500/10",
};

function getActions(status: string): { label: string; target: string; variant: "default" | "outline" }[] {
  switch (status) {
    case "OPEN":
    case "ASSIGNED":
      return [
        { label: "Start Progress", target: "IN_PROGRESS", variant: "default" },
        { label: "Resolve", target: "RESOLVED", variant: "outline" },
      ];
    case "IN_PROGRESS":
      return [{ label: "Resolve", target: "RESOLVED", variant: "default" }];
    case "RESOLVED":
      return [
        { label: "Close", target: "CLOSED", variant: "default" },
        { label: "Reopen", target: "IN_PROGRESS", variant: "outline" },
      ];
    case "CLOSED":
      return [{ label: "Reopen", target: "IN_PROGRESS", variant: "outline" }];
    default:
      return [];
  }
}

export default function TicketDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [detail, setDetail] = useState<any>(null);
  const [error, setError] = useState("");
  const [updating, setUpdating] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch(`/api/tickets/${id}`);
    const d = await res.json();
    if (!res.ok) { setError(d.error || "Failed to load"); return; }
    setDetail(d);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function updateTicket(patch: any) {
    setUpdating(true);
    try {
      const res = await fetch(`/api/tickets/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (res.ok) await load();
    } finally { setUpdating(false); }
  }

  if (error) return <div className="rounded-md bg-red-500/10 p-4 text-red-400">{error}</div>;
  if (!detail) return <Skeleton className="h-96 w-full" />;

  const t = detail.ticket;

  return (
    <div className="max-w-4xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/tickets")} className="text-slate-400">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Tickets
      </Button>

      <div>
        <div className="flex items-center gap-3">
          <h1 className="text-2xl font-bold">{t.title}</h1>
          <Badge variant="outline" className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge>
          <Badge variant="outline" className={STATUS_COLORS[t.status]}>{t.status.replace("_", " ")}</Badge>
        </div>
        <p className="mt-1 font-mono text-xs text-slate-500">#{t.id.slice(0, 8)}</p>
      </div>

      {t.slaBreached && (
        <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-400">
          ⚠ SLA Breached — expected resolution within {t.slaHours}h
        </div>
      )}
      {t.slaAtRisk && !t.slaBreached && (
        <div className="rounded-md bg-amber-500/10 p-3 text-sm text-amber-400">
          ⚠ SLA At Risk — approaching {t.slaHours}h deadline
        </div>
      )}

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Description</CardTitle></CardHeader>
        <CardContent><p className="text-sm text-slate-300 whitespace-pre-wrap">{t.description}</p></CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="border-slate-800 bg-slate-900">
          <CardContent className="space-y-3 pt-6 text-sm">
            <div className="flex items-center gap-2 text-slate-400"><User className="h-4 w-4" /><span className="text-slate-500">Created by</span></div>
            <p className="text-slate-200">{t.createdBy.name} <span className="text-xs text-slate-500">({t.createdBy.role})</span></p>
            <div className="flex items-center gap-2 text-slate-400"><Calendar className="h-4 w-4" /><span className="text-slate-500">Created at</span></div>
            <p className="text-slate-200">{new Date(t.createdAt).toLocaleString()}</p>
            <div className="flex items-center gap-2 text-slate-400"><MapPin className="h-4 w-4" /><span className="text-slate-500">Location</span></div>
            <p className="text-slate-200">{t.location || "—"}</p>
          </CardContent>
        </Card>

        <Card className="border-slate-800 bg-slate-900">
          <CardContent className="space-y-3 pt-6 text-sm">
            <div className="flex items-center gap-2 text-slate-400"><User className="h-4 w-4" /><span className="text-slate-500">Assigned to</span></div>
            <p className="text-slate-200">{t.assignedTo?.name || <span className="text-slate-500">Unassigned</span>}</p>
            <div className="flex items-center gap-2 text-slate-400"><Clock className="h-4 w-4" /><span className="text-slate-500">SLA Window</span></div>
            <p className="text-slate-200">{t.slaHours} hours</p>
            {t.resolvedAt && (
              <>
                <div className="flex items-center gap-2 text-slate-400"><Calendar className="h-4 w-4" /><span className="text-slate-500">Resolved at</span></div>
                <p className="text-slate-200">{new Date(t.resolvedAt).toLocaleString()}</p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {detail.canEdit && (
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader><CardTitle className="text-base">Actions</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="mb-2 block text-xs font-medium text-slate-400">Assign to</label>
              <select
                value={t.assignedTo?.id || ""}
                onChange={(e) => updateTicket({ assignedToId: e.target.value || null })}
                disabled={updating}
                className="h-10 w-full max-w-md rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100"
              >
                <option value="">Unassigned</option>
                {detail.assignees.map((u: any) => (
                  <option key={u.id} value={u.id}>{u.name} {u.deptCode ? `(${u.deptCode})` : ""}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-2 block text-xs font-medium text-slate-400">Status</label>
              <div className="flex flex-wrap gap-2">
                {getActions(t.status).map((a) => (
                  <Button key={a.target} variant={a.variant} disabled={updating} onClick={() => updateTicket({ status: a.target })}>
                    {a.label}
                  </Button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}