import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const asset = await prisma.asset.findUnique({
      where: { id },
      include: {
        parent: { select: { id: true, name: true, type: true } },
        children: {
          include: { _count: { select: { tickets: true, children: true } } },
          orderBy: { name: "asc" },
        },
        tickets: {
          orderBy: { createdAt: "desc" },
          take: 30,
          include: {
            createdBy: { select: { name: true } },
            assignedTo: { select: { name: true } },
          },
        },
      },
    });
    if (!asset) return NextResponse.json({ error: "Not found" }, { status: 404 });

    const thirtyDaysAgo = new Date(Date.now() - 30 * 86400000);
    const recentTickets = asset.tickets.filter(
      (t) => new Date(t.createdAt) >= thirtyDaysAgo
    );
    const isRecurring = recentTickets.length >= 3;

    const breadcrumb: { id: string; name: string; type: string }[] = [];
    let currentId: string | null = asset.parentId;
    const seen = new Set<string>();
    while (currentId) {
      if (seen.has(currentId)) break;
      seen.add(currentId);
      const p = await prisma.asset.findUnique({
        where: { id: currentId },
        select: { id: true, name: true, type: true, parentId: true },
      });
      if (!p) break;
      breadcrumb.unshift({ id: p.id, name: p.name, type: p.type });
      currentId = p.parentId;
    }

    const openTickets = asset.tickets.filter((t) =>
      ["OPEN", "ASSIGNED", "IN_PROGRESS"].includes(t.status)
    );

    return NextResponse.json({
      asset: {
        id: asset.id,
        name: asset.name,
        type: asset.type,
        location: asset.location,
        capacity: asset.capacity,
        equipmentTags: asset.equipmentTags,
        status: asset.status,
        purchaseDate: asset.purchaseDate?.toISOString() || null,
        warrantyEnd: asset.warrantyEnd?.toISOString() || null,
        createdAt: asset.createdAt.toISOString(),
      },
      breadcrumb,
      children: asset.children.map((c) => ({
        id: c.id,
        name: c.name,
        type: c.type,
        condition: c.condition,
        status: c.status,
        childrenCount: c._count.children,
        ticketsCount: c._count.tickets,
      })),
      tickets: asset.tickets.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        status: t.status,
        category: t.category,
        createdAt: t.createdAt.toISOString(),
        createdBy: t.createdBy.name,
        assignedTo: t.assignedTo?.name || null,
      })),
      summary: {
        totalTickets: asset.tickets.length,
        openTickets: openTickets.length,
        recentTickets: recentTickets.length,
        isRecurring,
      },
    });
  } catch (error) {
    console.error("Asset detail error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}