import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";

    const assets = await prisma.asset.findMany({
      where: { type: { in: ["ROOM", "LAB", "EQUIPMENT"] } },
      include: { parent: { select: { name: true } } },
      orderBy: [{ type: "asc" }, { name: "asc" }],
      take: 500,
    });

    let filtered = assets;
    if (search) {
      filtered = assets.filter(
        (a) =>
          a.name.toLowerCase().includes(search) ||
          a.location.toLowerCase().includes(search) ||
          (a.parent?.name || "").toLowerCase().includes(search)
      );
    }

    return NextResponse.json({
      assets: filtered.slice(0, 100).map((a) => ({
        id: a.id,
        name: a.name,
        type: a.type,
        location: a.location,
        condition: a.condition,
        parentName: a.parent?.name || null,
      })),
    });
  } catch (error) {
    console.error("Assets leaves error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}