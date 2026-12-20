import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-slate-950 p-8 text-slate-100">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <p className="mt-2 text-slate-400">
          Welcome, <span className="text-slate-200">{session.name}</span>
        </p>
        <p className="mt-1 text-sm text-slate-500">
          Role: <span className="font-mono">{session.role}</span> · Email:{" "}
          <span className="font-mono">{session.email}</span>
        </p>
        <div className="mt-8 rounded-md border border-slate-800 p-4 text-sm text-slate-400">
          Full dashboard with KPIs, charts, and alerts — coming Day 5.
        </div>
      </div>
    </div>
  );
}