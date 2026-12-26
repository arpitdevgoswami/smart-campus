import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const parentIdParam = request.nextUrl.searchParams.get("parentId");
    const condition = request.nextUrl.searchParams.get("condition") || "";
    const status = request.nextUrl.searchParams.get("status") || "";
    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";

    const where: any = {};
    if (parentIdParam === "root" || !parentIdParam) where.parentId = null;
    else where.parentId = parentIdParam;
    if (condition) where.condition = condition;
    if (status) where.status = status;

    const assets = await prisma.asset.findMany({
      where,
      include: {
        parent: { select: { id: true, name: true, type: true } },
        _count: { select: { children: true, tickets: true } },
      },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    });

    let filtered = assets;
    if (search) {
      filtered = assets.filter(
        (a) =>
          a.name.toLowerCase().includes(search) ||
          a.location.toLowerCase().includes(search)
      );
    }

    const openTicketsRaw = await prisma.$queryRaw<Array<{ assetId: string; open: number }>>`
      SELECT assetId, COUNT(*) as open
      FROM Ticket
      WHERE assetId IS NOT NULL AND status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS')
      GROUP BY assetId
    `;
    const openMap = new Map(openTicketsRaw.map((r) => [r.assetId, Number(r.open)]));

    const breadcrumb: { id: string; name: string; type: string }[] = [];
    if (parentIdParam && parentIdParam !== "root") {
      let currentId: string | null = parentIdParam;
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
    }

    return NextResponse.json({
      assets: filtered.map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        location: a.location,
        condition: a.condition,
        capacity: a.capacity,
        equipmentTags: a.equipmentTags,
        status: a.status,
        parentId: a.parentId,
        parentName: a.parent?.name || null,
        childrenCount: a._count.children,
        ticketsCount: a._count.tickets,
        openTickets: openMap.get(a.id) || 0,
      })),
      total: filtered.length,
      breadcrumb,
    });
  } catch (error) {
    console.error("Assets list error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}