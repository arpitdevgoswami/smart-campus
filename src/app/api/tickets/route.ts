import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const SLA_HOURS: Record<string, number> = {
  CRITICAL: 4,
  HIGH: 12,
  MEDIUM: 24,
  LOW: 72,
};

const VALID_CATEGORIES = [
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
const VALID_PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";
    const status = request.nextUrl.searchParams.get("status") || "";
    const priority = request.nextUrl.searchParams.get("priority") || "";
    const category = request.nextUrl.searchParams.get("category") || "";

    const where: any = {};
    if (status) where.status = status;
    if (priority) where.priority = priority;
    if (category) where.category = category;
    if (session.role === "STUDENT") where.createdById = session.userId;
    if (session.role === "MAINTENANCE") where.assignedToId = session.userId;

    const tickets = await prisma.ticket.findMany({
      where,
      include: {
        createdBy: { select: { name: true, email: true, role: true } },
        assignedTo: { select: { name: true, email: true } },
        asset: { select: { name: true, location: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 500,
    });

    let filtered = tickets;
    if (search) {
      filtered = tickets.filter(
        (t) =>
          t.title.toLowerCase().includes(search) ||
          t.description.toLowerCase().includes(search) ||
          (t.location || "").toLowerCase().includes(search)
      );
    }

    const now = Date.now();
    return NextResponse.json({
      tickets: filtered.map((t) => {
        const created = t.createdAt.getTime();
        const slaMs = t.slaHours * 3600 * 1000;
        const slaBreached = t.resolvedAt
          ? t.resolvedAt.getTime() - created > slaMs
          : now - created > slaMs;
        const slaAtRisk = !t.resolvedAt && now - created > slaMs * 0.75 && now - created <= slaMs;
        return {
          id: t.id,
          title: t.title,
          category: t.category,
          priority: t.priority,
          status: t.status,
          location: t.location,
          createdAt: t.createdAt.toISOString(),
          assignedAt: t.assignedAt?.toISOString() || null,
          resolvedAt: t.resolvedAt?.toISOString() || null,
          slaHours: t.slaHours,
          slaBreached,
          slaAtRisk,
          createdBy: t.createdBy,
          assignedTo: t.assignedTo,
          asset: t.asset,
        };
      }),
      total: filtered.length,
    });
  } catch (error) {
    console.error("Tickets list error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

        const body = await request.json();
        const {
      title,
      description,
      category,
      priority,
      location,
      photoData,
      assetId,
      aiCategory,
      aiConfidence,
      aiReasoning,
      userCorrectedCategory,
    } = body;

    if (!title?.trim() || !description?.trim() || !category || !priority) {
      return NextResponse.json({ error: "title, description, category, priority required" }, { status: 400 });
    }
    if (!VALID_CATEGORIES.includes(category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }
    if (!VALID_PRIORITIES.includes(priority)) {
      return NextResponse.json({ error: "Invalid priority" }, { status: 400 });
    }

    if (photoData && photoData.length > 3_000_000) {
      return NextResponse.json({ error: "Photo too large (max ~2MB)" }, { status: 400 });
    }

    if (assetId) {
      const asset = await prisma.asset.findUnique({ where: { id: assetId } });
      if (!asset) return NextResponse.json({ error: "Asset not found" }, { status: 400 });
    }

    const ticket = await prisma.ticket.create({
      data: {
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        status: "OPEN",
        location: location?.trim() || null,
        photoData: photoData || null,
        assetId: assetId || null,
        createdById: session.userId,
        slaHours: SLA_HOURS[priority],
        aiCategory: aiCategory || null,
        aiConfidence: typeof aiConfidence === "number" ? aiConfidence : null,
        aiReasoning: aiReasoning || null,
        userCorrectedCategory: !!userCorrectedCategory,
      },
    });

    return NextResponse.json({ ok: true, ticket: { id: ticket.id } });
  } catch (error) {
    console.error("Ticket create error:", error);
    return NextResponse.json({ error: "Failed to create" }, { status: 500 });
  }
}