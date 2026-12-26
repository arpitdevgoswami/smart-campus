"use client";

import { useEffect, useState, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, Plus, AlertTriangle, Clock, CheckCircle2, Ticket as TicketIcon } from "lucide-react";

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

const STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"];
const PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

// Combined filter list — includes both old seeded categories and new AI categories
const CATEGORIES = [
  "ELECTRICAL",
  "PLUMBING",
  "FURNITURE",
  "EQUIPMENT",
  "STRUCTURAL",
  "NETWORK",
  "CLEANING",
  "SAFETY",
  "OTHER",
  "MAINTENANCE",
  "IT",
];

type TicketRow = {
  id: string;
  title: string;
  category: string;
  priority: string;
  status: string;
  location: string | null;
  createdAt: string;
  assignedAt: string | null;
  resolvedAt: string | null;
  slaHours: number;
  slaBreached: boolean;
  slaAtRisk: boolean;
  createdBy: { name: string; email: string; role: string };
  assignedTo: { name: string; email: string } | null;
  asset: { name: string; location: string } | null;
};

type Stats = {
  open: number;
  critical: number;
  inProgress: number;
  resolved: number;
  slaCompliance: number;
};

export default function TicketsPage() {
  const [tickets, setTickets] = useState<TicketRow[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [priority, setPriority] = useState("");
  const [category, setCategory] = useState("");
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);

  const loadStats = useCallback(async () => {
    const r = await fetch("/api/tickets/stats");
    if (r.ok) {
      const d = await r.json();
      setStats(d?.stats || null);
    }
  }, []);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const role = d?.user?.role;
        if (role && role !== "STUDENT") {
          loadStats();
        }
      });
  }, [loadStats]);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search) params.set("search", search);
    if (status) params.set("status", status);
    if (priority) params.set("priority", priority);
    if (category) params.set("category", category);
    const res = await fetch(`/api/tickets?${params.toString()}`);
    const data = await res.json();
    setTickets(data.tickets || []);
    setLoading(false);
  }, [search, status, priority, category]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Complaints</h1>
          <p className="mt-1 text-sm text-slate-400">Maintenance &amp; operations</p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          New Complaint
        </Button>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-slate-900 border-slate-800 text-slate-100 max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>New Complaint</DialogTitle>
          </DialogHeader>
          <CreateTicketForm
            onSuccess={() => {
              setCreateOpen(false);
              load();
              loadStats();
            }}
          />
        </DialogContent>
      </Dialog>

      {stats && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <StatCard label="Open Tickets" value={stats.open.toString()} icon={<TicketIcon className="h-4 w-4" />} />
          <StatCard
            label="Critical"
            value={stats.critical.toString()}
            icon={<AlertTriangle className="h-4 w-4" />}
            tone={stats.critical > 8 ? "red" : stats.critical > 3 ? "amber" : "green"}
          />
          <StatCard label="In Progress" value={stats.inProgress.toString()} icon={<Clock className="h-4 w-4" />} tone="amber" />
          <StatCard
            label="SLA Compliance"
            value={`${stats.slaCompliance}%`}
            icon={<CheckCircle2 className="h-4 w-4" />}
            tone={stats.slaCompliance >= 85 ? "green" : stats.slaCompliance >= 70 ? "amber" : "red"}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input
            placeholder="Search title / description / location"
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
          {STATUSES.map((s) => (
            <option key={s} value={s}>{s}</option>
          ))}
        </select>
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All priorities</option>
          {PRIORITIES.map((p) => (
            <option key={p} value={p}>{p}</option>
          ))}
        </select>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100"
        >
          <option value="">All categories</option>
          {CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <span className="ml-auto text-sm text-slate-500">
          {loading ? "Loading..." : `${tickets.length} ticket${tickets.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardContent className="p-0">
          <div className="max-h-[700px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-slate-900">
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Priority</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Assigned</TableHead>
                  <TableHead>SLA</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tickets.map((t) => (
                  <TableRow
                    key={t.id}
                    onClick={() => (window.location.href = `/tickets/${t.id}`)}
                    className="cursor-pointer hover:bg-slate-800/50"
                  >
                    <TableCell className="max-w-xs truncate font-medium">{t.title}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={PRIORITY_COLORS[t.priority]}>{t.priority}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={STATUS_COLORS[t.status]}>{t.status.replace("_", " ")}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-slate-400">{t.category}</TableCell>
                    <TableCell className="text-xs text-slate-400">{t.location || "—"}</TableCell>
                    <TableCell className="text-xs text-slate-400">
                      {t.assignedTo?.name || <span className="text-slate-600">—</span>}
                    </TableCell>
                    <TableCell className="text-xs">
                      {t.slaBreached ? (
                        <span className="text-red-400">Breached</span>
                      ) : t.slaAtRisk ? (
                        <span className="text-amber-400">At risk</span>
                      ) : t.resolvedAt ? (
                        <span className="text-green-400">OK</span>
                      ) : (
                        <span className="text-slate-500">{t.slaHours}h</span>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
                {tickets.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-slate-500">
                      No complaints found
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

function CreateTicketForm({ onSuccess }: { onSuccess: () => void }) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("EQUIPMENT");
  const [priority, setPriority] = useState("MEDIUM");
  const [location, setLocation] = useState("");
  const [photoData, setPhotoData] = useState<string>("");
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [assetId, setAssetId] = useState("");
  const [assetQuery, setAssetQuery] = useState("");
  const [assetOptions, setAssetOptions] = useState<
    { id: string; name: string; type: string; location: string }[]
  >([]);
  const [assetOpen, setAssetOpen] = useState(false);
  const [assetLabel, setAssetLabel] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [classifying, setClassifying] = useState(false);
  const [aiResult, setAiResult] = useState<{
    category: string;
    confidence: number;
    reasoning: string;
  } | null>(null);
  const [userTouchedCategory, setUserTouchedCategory] = useState(false);

  const AI_CATEGORIES = [
    "ELECTRICAL",
    "PLUMBING",
    "FURNITURE",
    "EQUIPMENT",
    "STRUCTURAL",
    "NETWORK",
    "CLEANING",
    "SAFETY",
    "OTHER",
  ];

  useEffect(() => {
    const t = setTimeout(async () => {
      if (!assetOpen) return;
      const res = await fetch(
        `/api/assets/leaves?search=${encodeURIComponent(assetQuery)}`
      );
      if (res.ok) {
        const d = await res.json();
        setAssetOptions(d.assets || []);
      }
    }, 250);
    return () => clearTimeout(t);
  }, [assetQuery, assetOpen]);

  function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Photo too large (max 2MB)");
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      const dataUrl = reader.result as string;
      setPhotoPreview(dataUrl);
      setPhotoData(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function selectAsset(a: { id: string; name: string; type: string; location: string }) {
    setAssetId(a.id);
    setAssetLabel(`${a.name} (${a.type})`);
    setLocation(a.location);
    setAssetOpen(false);
    setAssetQuery("");
  }

  async function runClassification() {
    if (!title.trim() || !description.trim()) {
      setError("Fill title and description first");
      return;
    }
    setClassifying(true);
    setError("");
    try {
      const res = await fetch("/api/tickets/classify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, location }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Classification failed");
      } else {
        setAiResult(d);
        setCategory(d.category);
        setUserTouchedCategory(false);
      }
    } catch {
      setError("Network error during classification");
    } finally {
      setClassifying(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const userCorrected =
        aiResult && aiResult.category !== category ? true : false;
      const res = await fetch("/api/tickets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          description,
          category,
          priority,
          location,
          photoData: photoData || null,
          assetId: assetId || null,
          aiCategory: aiResult?.category || null,
          aiConfidence: aiResult?.confidence ?? null,
          aiReasoning: aiResult?.reasoning || null,
          userCorrectedCategory: userCorrected,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setError(d.error || "Failed");
        setLoading(false);
        return;
      }
      onSuccess();
    } catch {
      setError("Network error");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <Label>Title</Label>
        <Input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Projector not working in Lab A"
          required
        />
      </div>

      <div>
        <Label>Description</Label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Describe the issue..."
          required
          rows={3}
          className="w-full rounded-md border border-slate-800 bg-slate-950 px-3 py-2 text-sm text-slate-100"
        />
      </div>

      <div className="rounded-md border border-slate-800 bg-slate-950/50 p-3 space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-sm">AI Classification</Label>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={runClassification}
            disabled={classifying || !title.trim() || !description.trim()}
          >
            {classifying ? "Classifying…" : aiResult ? "Re-classify" : "Classify with AI"}
          </Button>
        </div>

        {aiResult && (
          <div className="rounded-md bg-blue-500/10 border border-blue-500/30 p-3 space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-blue-400">AI suggests:</span>
              <span className="text-sm font-bold text-blue-300">{aiResult.category}</span>
              <span className="text-xs text-blue-400">
                ({Math.round(aiResult.confidence * 100)}% confidence)
              </span>
            </div>
            {aiResult.reasoning && (
              <p className="text-xs text-blue-400/80 italic">"{aiResult.reasoning}"</p>
            )}
            <p className="text-xs text-slate-500">
              You can accept it (category field below) or pick a different one.
            </p>
          </div>
        )}
      </div>

      <div>
        <Label>Asset / Location (optional)</Label>
        <div className="relative">
          <Input
            value={assetLabel || assetQuery}
            onChange={(e) => {
              setAssetQuery(e.target.value);
              setAssetLabel("");
              setAssetId("");
              setAssetOpen(true);
            }}
            onFocus={() => setAssetOpen(true)}
            placeholder="Search room / lab / equipment…"
          />
          {assetOpen && (
            <div className="absolute z-50 mt-1 max-h-64 w-full overflow-y-auto rounded-md border border-slate-800 bg-slate-950 shadow-lg">
              {assetOptions.length === 0 ? (
                <div className="p-3 text-xs text-slate-500">Type to search assets…</div>
              ) : (
                assetOptions.map((a) => (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => selectAsset(a)}
                    className="w-full px-3 py-2 text-left text-sm hover:bg-slate-800"
                  >
                    <div className="font-medium">{a.name}</div>
                    <div className="text-xs text-slate-500">
                      {a.type} · {a.location}
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
        {assetId && (
          <button
            type="button"
            onClick={() => {
              setAssetId("");
              setAssetLabel("");
              setAssetQuery("");
            }}
            className="mt-1 text-xs text-slate-500 hover:text-red-400"
          >
            Clear asset selection
          </button>
        )}
      </div>

      <div>
        <Label>Location (optional)</Label>
        <Input
          value={location}
          onChange={(e) => setLocation(e.target.value)}
          placeholder="Block A, Floor 2, Room 203"
        />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label>Category</Label>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setUserTouchedCategory(true);
            }}
            className="h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100"
          >
            {AI_CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          {aiResult && userTouchedCategory && aiResult.category !== category && (
            <p className="mt-1 text-xs text-amber-400">
              Override noted (AI said {aiResult.category})
            </p>
          )}
        </div>
        <div>
          <Label>Priority</Label>
          <select
            value={priority}
            onChange={(e) => setPriority(e.target.value)}
            className="h-10 w-full rounded-md border border-slate-800 bg-slate-950 px-3 text-sm text-slate-100"
          >
            {PRIORITIES.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <Label>Photo (optional, max 2MB)</Label>
        <Input type="file" accept="image/*" onChange={handlePhoto} />
        {photoPreview && (
          <div className="mt-2">
            <img
              src={photoPreview}
              alt="Preview"
              className="max-h-40 rounded-md border border-slate-800"
            />
            <button
              type="button"
              onClick={() => {
                setPhotoPreview("");
                setPhotoData("");
              }}
              className="mt-1 text-xs text-red-400 hover:underline"
            >
              Remove photo
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-md bg-red-500/10 p-2 text-sm text-red-400">{error}</div>
      )}
      <Button type="submit" className="w-full" disabled={loading}>
        {loading ? "Creating..." : "Create Complaint"}
      </Button>
    </form>
  );
}