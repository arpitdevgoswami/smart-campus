import { getSession } from "@/lib/session";
import { redirect } from "next/navigation";

export default async function DashboardPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  return (
    <div className="max-w-5xl">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <p className="mt-2 text-slate-400">
        Welcome back, <span className="text-slate-200">{session.name}</span>
      </p>
      <div className="mt-8 rounded-md border border-slate-800 bg-slate-900/50 p-6 text-sm text-slate-400">
        Real KPIs, charts, and alerts land here on Day 5.
      </div>
    </div>
  );
}