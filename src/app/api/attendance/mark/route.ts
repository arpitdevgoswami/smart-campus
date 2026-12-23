import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

const VALID_STATUSES = ["PRESENT", "ABSENT", "LATE", "EXCUSED"];

function dayRange(dateStr: string) {
  const start = new Date(dateStr + "T00:00:00.000Z");
  if (isNaN(start.getTime())) return null;
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const body = await request.json();
    const { courseId, date, marks } = body as {
      courseId?: string;
      date?: string;
      marks?: Array<{ studentId: string; status: string }>;
    };

    if (!courseId || !date || !Array.isArray(marks) || marks.length === 0) {
      return NextResponse.json({ error: "courseId, date, marks required" }, { status: 400 });
    }

    const range = dayRange(date);
    if (!range) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

    for (const m of marks) {
      if (!VALID_STATUSES.includes(m.status)) {
        return NextResponse.json({ error: `Invalid status: ${m.status}` }, { status: 400 });
      }
    }

    const course = await prisma.course.findUnique({ where: { id: courseId } });
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

    if (session.role === "FACULTY") {
      const fac = await prisma.faculty.findUnique({ where: { userId: session.userId } });
      if (!fac || course.facultyId !== fac.id) {
        return NextResponse.json({ error: "You can only mark your own courses" }, { status: 403 });
      }
    }

    const enrolled = await prisma.enrollment.findMany({
      where: { courseId },
      select: { studentId: true },
    });
    const enrolledSet = new Set(enrolled.map((e) => e.studentId));
    for (const m of marks) {
      if (!enrolledSet.has(m.studentId)) {
        return NextResponse.json({ error: `Student not enrolled in this course` }, { status: 400 });
      }
    }

    const existing = await prisma.attendance.findMany({
      where: { courseId, date: { gte: range.start, lt: range.end } },
    });
    const existingByStudent = new Map(existing.map((a) => [a.studentId, a]));
    const normalizedDate = new Date(date + "T12:00:00.000Z");

    const updates: Array<{ id: string; status: string }> = [];
    const creates: Array<{ studentId: string; courseId: string; date: Date; status: string; markedBy: string }> = [];

    for (const m of marks) {
      const ex = existingByStudent.get(m.studentId);
      if (ex) updates.push({ id: ex.id, status: m.status });
      else creates.push({ studentId: m.studentId, courseId, date: normalizedDate, status: m.status, markedBy: session.userId });
    }

    for (const u of updates) {
      await prisma.attendance.update({
        where: { id: u.id },
        data: { status: u.status, markedBy: session.userId },
      });
    }

    if (creates.length > 0) {
      await prisma.attendance.createMany({ data: creates });
    }

    return NextResponse.json({ ok: true, updated: updates.length, created: creates.length });
  } catch (error) {
    console.error("Mark error:", error);
    return NextResponse.json({ error: "Failed to save" }, { status: 500 });
  }
}