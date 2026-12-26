"use client";

import { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Search, Building2, Layers, DoorOpen, FlaskConical, Wrench, ArrowLeft } from "lucide-react";

const TYPE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  BUILDING: Building2,
  FLOOR: Layers,
  ROOM: DoorOpen,
  LAB: FlaskConical,
  EQUIPMENT: Wrench,
};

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

type AssetRow = {
  id: string;
  name: string;
  type: string;
  location: string;
  condition: string;
  capacity: number | null;
  equipmentTags: string | null;
  status: string;
  parentId: string | null;
  parentName: string | null;
  childrenCount: number;
  ticketsCount: number;
  openTickets: number;
};
type BreadcrumbItem = { id: string; name: string; type: string };

export default function AssetsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const parentId = searchParams.get("parentId") || "root";

  const [assets, setAssets] = useState<AssetRow[]>([]);
  const [breadcrumb, setBreadcrumb] = useState<BreadcrumbItem[]>([]);
  const [search, setSearch] = useState("");
  const [condition, setCondition] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams();
    if (parentId !== "root") params.set("parentId", parentId);
    if (search) params.set("search", search);
    if (condition) params.set("condition", condition);
    if (status) params.set("status", status);
    const res = await fetch(`/api/assets?${params.toString()}`);
    const data = await res.json();
    setAssets(data.assets || []);
    setBreadcrumb(data.breadcrumb || []);
    setLoading(false);
  }, [parentId, search, condition, status]);

  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  function navigateTo(pId: string) {
    if (pId === "root") router.push("/assets");
    else router.push(`/assets?parentId=${pId}`);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Campus Assets</h1>
        <p className="mt-1 text-sm text-slate-400">
          Interactive infrastructure directory — buildings, floors, rooms, labs, equipment
        </p>
      </div>

      {breadcrumb.length > 0 && (
        <div className="flex items-center gap-1 text-sm">
          <Button variant="ghost" size="sm" onClick={() => navigateTo("root")} className="text-slate-400 hover:text-slate-100 h-7 px-2">
            <ArrowLeft className="h-3 w-3 mr-1" /> Root
          </Button>
          {breadcrumb.map((b, i) => (
            <div key={b.id} className="flex items-center gap-1">
              <span className="text-slate-600">/</span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateTo(b.id)}
                className={`h-7 px-2 ${i === breadcrumb.length - 1 ? "text-blue-400" : "text-slate-400 hover:text-slate-100"}`}
              >
                {b.name}
              </Button>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <Input placeholder="Search name or location" value={search} onChange={(e) => setSearch(e.target.value)} className="w-72 pl-9" />
        </div>
        <select value={condition} onChange={(e) => setCondition(e.target.value)} className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100">
          <option value="">All conditions</option>
          <option value="GOOD">GOOD</option>
          <option value="FAIR">FAIR</option>
          <option value="POOR">POOR</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-md border border-slate-800 bg-slate-900 px-3 text-sm text-slate-100">
          <option value="">All statuses</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="MAINTENANCE">MAINTENANCE</option>
          <option value="RETIRED">RETIRED</option>
        </select>
        <span className="ml-auto text-sm text-slate-500">
          {loading ? "Loading..." : `${assets.length} asset${assets.length !== 1 ? "s" : ""}`}
        </span>
      </div>

      <Card className="border-slate-800 bg-slate-900">
        <CardContent className="p-0">
          <div className="max-h-[700px] overflow-y-auto">
            <Table>
              <TableHeader className="sticky top-0 bg-slate-900">
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Location</TableHead>
                  <TableHead>Condition</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Children</TableHead>
                  <TableHead className="text-right">Open Complaints</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {assets.map((a) => {
                  const TypeIcon = TYPE_ICONS[a.type] || Wrench;
                  return (
                    <TableRow key={a.id} className="hover:bg-slate-800/50">
                      <TableCell className="font-medium">{a.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={TYPE_COLORS[a.type]}>
                          <TypeIcon className="h-3 w-3 mr-1" />
                          {a.type}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-slate-400">{a.location}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={CONDITION_COLORS[a.condition]}>{a.condition}</Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={STATUS_COLORS[a.status]}>{a.status}</Badge>
                      </TableCell>
                      <TableCell className="text-right text-xs text-slate-400">
                        {a.childrenCount > 0 ? a.childrenCount : "—"}
                      </TableCell>
                      <TableCell className="text-right">
                        {a.openTickets > 0 ? (
                          <span className="text-red-400 font-medium">{a.openTickets}</span>
                        ) : (
                          <span className="text-slate-600">0</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          {a.childrenCount > 0 && (
                            <button onClick={() => navigateTo(a.id)} className="text-xs text-blue-400 hover:underline">
                              Browse →
                            </button>
                          )}
                          <Link href={`/assets/${a.id}`} className="text-xs text-slate-400 hover:text-slate-100">
                            Detail
                          </Link>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {assets.length === 0 && !loading && (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-12 text-slate-500">No assets found</TableCell>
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