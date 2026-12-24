"use client";

import { useEffect, useState, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, User, Wallet, Calendar, AlertTriangle } from "lucide-react";

const STATUS_COLORS: Record<string, string> = {
  PAID: "text-green-400 border-green-500/40 bg-green-500/10",
  PARTIAL: "text-amber-400 border-amber-500/40 bg-amber-500/10",
  PENDING: "text-slate-300 border-slate-500/40 bg-slate-500/10",
  OVERDUE: "text-red-400 border-red-500/40 bg-red-500/10",
};

function formatINR(n: number) {
  return "₹" + n.toLocaleString("en-IN");
}

export default function FeeDetailPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [detail, setDetail] = useState<any>(null);
  const [error, setError] = useState("");
  const [paymentAmount, setPaymentAmount] = useState("");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch(`/api/fees/${id}`);
    const d = await res.json();
    if (!res.ok) {
      setError(d.error || "Failed to load");
      return;
    }
    setDetail(d);
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  async function recordPayment() {
    const amt = Number(paymentAmount);
    if (!amt || amt <= 0) {
      setMessage({ type: "err", text: "Enter a positive amount" });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/fees/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ paymentAmount: amt }),
      });
      const d = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: d.error || "Failed" });
      } else {
        setMessage({ type: "ok", text: `Payment recorded: ${formatINR(amt)}` });
        setPaymentAmount("");
        await load();
      }
    } catch {
      setMessage({ type: "err", text: "Network error" });
    } finally {
      setSaving(false);
    }
  }

  if (error) return <div className="rounded-md bg-red-500/10 p-4 text-red-400">{error}</div>;
  if (!detail) return <Skeleton className="h-96 w-full" />;

  const f = detail.fee;
  const paidPercent = f.totalAmount > 0 ? Math.min(100, (f.paidAmount / f.totalAmount) * 100) : 0;

  return (
    <div className="max-w-3xl space-y-6">
      <Button variant="ghost" size="sm" onClick={() => router.push("/fees")} className="text-slate-400">
        <ArrowLeft className="mr-2 h-4 w-4" /> Back to Fees
      </Button>

      <div>
        <h1 className="text-2xl font-bold">{f.studentName}</h1>
        <p className="mt-1 text-sm text-slate-400">
          <span className="font-mono">{f.rollNumber}</span> · {f.deptName} · Semester {f.semester}
        </p>
      </div>

      {f.defaultRisk && (
        <div className="rounded-md bg-red-500/10 p-3 text-sm text-red-400">
          <AlertTriangle className="mr-2 inline h-4 w-4" />
          Default Risk — {f.daysOverdue} days overdue (threshold 30 days)
        </div>
      )}
      {f.overdue && !f.defaultRisk && (
        <div className="rounded-md bg-amber-500/10 p-3 text-sm text-amber-400">
          Overdue by {f.daysOverdue} days
        </div>
      )}

      <Card className="border-slate-800 bg-slate-900">
        <CardHeader><CardTitle className="text-base">Fee Summary</CardTitle></CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div>
              <p className="text-xs text-slate-500">Total</p>
              <p className="text-xl font-bold">{formatINR(f.totalAmount)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Paid</p>
              <p className="text-xl font-bold text-green-400">{formatINR(f.paidAmount)}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Outstanding</p>
              <p className={`text-xl font-bold ${f.outstanding > 0 ? "text-red-400" : "text-green-400"}`}>
                {formatINR(f.outstanding)}
              </p>
            </div>
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-400">
              <span>Collection progress</span>
              <span>{paidPercent.toFixed(1)}%</span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full bg-green-500 transition-all"
                style={{ width: `${paidPercent}%` }}
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className={STATUS_COLORS[f.status]}>{f.status}</Badge>
            <span className="text-xs text-slate-500">
              Due {new Date(f.dueDate).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}
            </span>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Card className="border-slate-800 bg-slate-900">
          <CardContent className="space-y-3 pt-6 text-sm">
            <div className="flex items-center gap-2 text-slate-400">
              <User className="h-4 w-4" /><span className="text-slate-500">Student</span>
            </div>
            <p>{f.studentName}</p>
            <p className="text-xs text-slate-500">{f.studentEmail}</p>
          </CardContent>
        </Card>
        <Card className="border-slate-800 bg-slate-900">
          <CardContent className="space-y-3 pt-6 text-sm">
            <div className="flex items-center gap-2 text-slate-400">
              <Calendar className="h-4 w-4" /><span className="text-slate-500">Created</span>
            </div>
            <p>{new Date(f.createdAt).toLocaleDateString()}</p>
          </CardContent>
        </Card>
      </div>

      {detail.canEdit && f.outstanding > 0 && (
        <Card className="border-slate-800 bg-slate-900">
          <CardHeader><CardTitle className="text-base">Record Payment</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Amount (₹)</Label>
              <div className="flex gap-2">
                <Input
                  type="number"
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  placeholder={`Max ${f.outstanding}`}
                  min={1}
                  max={f.outstanding}
                />
                <Button onClick={() => setPaymentAmount(f.outstanding.toString())} variant="outline">
                  Full
                </Button>
              </div>
            </div>
            {message && (
              <div className={`rounded-md p-2 text-sm ${
                message.type === "ok" ? "bg-green-500/10 text-green-400" : "bg-red-500/10 text-red-400"
              }`}>
                {message.text}
              </div>
            )}
            <Button onClick={recordPayment} disabled={saving} className="w-full">
              <Wallet className="mr-2 h-4 w-4" />
              {saving ? "Recording..." : "Record Payment"}
            </Button>
          </CardContent>
        </Card>
      )}

      {detail.canEdit && f.outstanding === 0 && (
        <div className="rounded-md bg-green-500/10 p-4 text-sm text-green-400">
          ✓ Fully paid — no further action needed
        </div>
      )}
    </div>
  );
}