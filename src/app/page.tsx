import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-slate-100">
      <div className="max-w-2xl px-6 text-center">
        <h1 className="text-5xl font-bold tracking-tight">Smart Campus</h1>
        <p className="mt-4 text-lg text-slate-400">
          Unified operations. Intelligent decisions.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link href="/login">
            <Button size="lg">Sign in</Button>
          </Link>
          <Link href="/dashboard">
            <Button size="lg" variant="outline">Demo dashboard</Button>
          </Link>
        </div>
        <p className="mt-12 text-xs text-slate-600">
          Solo build · Day 1 of 33 · Hackathon 2027
        </p>
      </div>
    </main>
  );
}