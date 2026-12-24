import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const [open, critical, inProgress, resolved] = await Promise.all([
      prisma.ticket.count({ where: { status: { in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] } } }),
      prisma.ticket.count({ where: { priority: "CRITICAL", status: { in: ["OPEN", "ASSIGNED", "IN_PROGRESS"] } } }),
      prisma.ticket.count({ where: { status: "IN_PROGRESS" } }),
      prisma.ticket.count({ where: { status: { in: ["RESOLVED", "CLOSED"] } } }),
    ]);

    const resolvedTickets = await prisma.ticket.findMany({
      where: { status: { in: ["RESOLVED", "CLOSED"] }, resolvedAt: { not: null } },
      select: { createdAt: true, resolvedAt: true, slaHours: true },
    });
    const within = resolvedTickets.filter((t) => {
      if (!t.resolvedAt) return false;
      const hours = (t.resolvedAt.getTime() - t.createdAt.getTime()) / 3600000;
      return hours <= t.slaHours;
    }).length;
    const slaCompliance = resolvedTickets.length > 0 ? (within / resolvedTickets.length) * 100 : 0;

    return NextResponse.json({
      stats: {
        open,
        critical,
        inProgress,
        resolved,
        slaCompliance: Math.round(slaCompliance * 10) / 10,
      },
    });
  } catch (error) {
    console.error("Tickets stats error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}