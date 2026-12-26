import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const VALID_STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED"];

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;
    const ticket = await prisma.ticket.findUnique({
      where: { id },
      include: {
        createdBy: { select: { id: true, name: true, email: true, role: true } },
        assignedTo: { select: { id: true, name: true, email: true, role: true } },
        asset: { select: { id: true, name: true, location: true, type: true } },
        course: { select: { code: true, name: true } },
      },
    });
    if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

    if (session.role === "STUDENT" && ticket.createdById !== session.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const assignees = await prisma.user.findMany({
      where: { role: { in: ["FACULTY", "MAINTENANCE"] } },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        facultyProfile: { select: { department: { select: { code: true } } } },
      },
      orderBy: [{ role: "asc" }, { name: "asc" }],
    });

    const now = Date.now();
    const created = ticket.createdAt.getTime();
    const slaMs = ticket.slaHours * 3600 * 1000;
    const slaBreached = ticket.resolvedAt
      ? ticket.resolvedAt.getTime() - created > slaMs
      : now - created > slaMs;
    const slaAtRisk = !ticket.resolvedAt && now - created > slaMs * 0.75 && now - created <= slaMs;

    return NextResponse.json({
      ticket: {
        id: ticket.id,
        title: ticket.title,
        description: ticket.description,
        category: ticket.category,
        aiCategory: ticket.aiCategory,
        aiConfidence: ticket.aiConfidence,
        aiReasoning: ticket.aiReasoning,
        userCorrectedCategory: ticket.userCorrectedCategory,
        priority: ticket.priority,
        status: ticket.status,
        location: ticket.location,
        createdAt: ticket.createdAt.toISOString(),
        assignedAt: ticket.assignedAt?.toISOString() || null,
        resolvedAt: ticket.resolvedAt?.toISOString() || null,
        slaHours: ticket.slaHours,
        slaBreached,
        slaAtRisk,
        photoData: ticket.photoData,
        repairNote: ticket.repairNote,
        repairPhotoData: ticket.repairPhotoData,
        repairCompletedAt: ticket.repairCompletedAt?.toISOString() || null,
        repairCompletedById: ticket.repairCompletedById,
        createdBy: ticket.createdBy,
        assignedTo: ticket.assignedTo,
        asset: ticket.asset,
        course: ticket.course,
      },
      assignees: assignees.map((u) => ({
        id: u.id,
        name: u.role === "MAINTENANCE" ? `${u.name} (Maintenance)` : u.name,
        email: u.email,
        deptCode: u.facultyProfile?.department.code || null,
      })),
      canEdit:
        session.role === "ADMIN" ||
        session.role === "FACULTY" ||
        session.role === "MAINTENANCE",
    });
  } catch (error) {
    console.error("Ticket detail error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const { id } = await params;
    const body = await request.json();
    const { status, assignedToId, repairNote, repairPhotoData } = body;

    const ticket = await prisma.ticket.findUnique({ where: { id } });
    if (!ticket) return NextResponse.json({ error: "Ticket not found" }, { status: 404 });

    const data: any = {};

    if (status) {
      if (!VALID_STATUSES.includes(status)) {
        return NextResponse.json({ error: "Invalid status" }, { status: 400 });
      }
      data.status = status;
      if (status === "RESOLVED" && !ticket.resolvedAt) data.resolvedAt = new Date();
      if (
        (status === "ASSIGNED" || status === "IN_PROGRESS") &&
        !ticket.assignedAt
      ) {
        data.assignedAt = new Date();
      }
      if (status === "CLOSED" && !ticket.resolvedAt) data.resolvedAt = new Date();
    }

    if (assignedToId !== undefined) {
      if (assignedToId === null || assignedToId === "") {
        data.assignedToId = null;
      } else {
        data.assignedToId = assignedToId;
        if (!ticket.assignedAt) data.assignedAt = new Date();
        if (!status && ticket.status === "OPEN") data.status = "ASSIGNED";
      }
    }

    if (repairNote !== undefined || repairPhotoData !== undefined) {
      if (
        session.role === "MAINTENANCE" &&
        ticket.assignedToId !== session.userId
      ) {
        return NextResponse.json(
          { error: "You can only repair tickets assigned to you" },
          { status: 403 }
        );
      }
      if (repairNote !== undefined) data.repairNote = repairNote;
      if (repairPhotoData !== undefined) data.repairPhotoData = repairPhotoData;
      data.repairCompletedAt = new Date();
      data.repairCompletedById = session.userId;
      if (!status) data.status = "RESOLVED";
      if (!ticket.resolvedAt) data.resolvedAt = new Date();
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: "Nothing to update" }, { status: 400 });
    }

    const updated = await prisma.ticket.update({ where: { id }, data });
    return NextResponse.json({
      ok: true,
      ticket: { id: updated.id, status: updated.status },
    });
  } catch (error) {
    console.error("Ticket update error:", error);
    return NextResponse.json({ error: "Failed to update" }, { status: 500 });
  }
}