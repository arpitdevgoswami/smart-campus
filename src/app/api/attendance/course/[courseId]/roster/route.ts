import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

function dayRange(dateStr: string) {
  const start = new Date(dateStr + "T00:00:00.000Z");
  if (isNaN(start.getTime())) return null;
  return { start, end: new Date(start.getTime() + 24 * 60 * 60 * 1000) };
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ courseId: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { courseId } = await params;
    const dateStr = request.nextUrl.searchParams.get("date");
    if (!dateStr) return NextResponse.json({ error: "date required" }, { status: 400 });

    const range = dayRange(dateStr);
    if (!range) return NextResponse.json({ error: "Invalid date" }, { status: 400 });

    const course = await prisma.course.findUnique({
      where: { id: courseId },
      include: {
        department: { select: { code: true, name: true } },
        faculty: { include: { user: { select: { name: true } } } },
      },
    });
    if (!course) return NextResponse.json({ error: "Course not found" }, { status: 404 });

    if (session.role === "FACULTY") {
      const fac = await prisma.faculty.findUnique({ where: { userId: session.userId } });
      if (!fac || course.facultyId !== fac.id) {
        return NextResponse.json({ error: "You can only mark your own courses" }, { status: 403 });
      }
    }

    const enrollments = await prisma.enrollment.findMany({
      where: { courseId },
      include: { student: { include: { user: { select: { name: true, email: true } } } } },
    });

    const existing = await prisma.attendance.findMany({
      where: { courseId, date: { gte: range.start, lt: range.end } },
    });
    const map = new Map(existing.map((a) => [a.studentId, a]));

    const roster = enrollments
      .map((e) => ({
        studentId: e.student.id,
        rollNumber: e.student.rollNumber,
        name: e.student.user.name,
        email: e.student.user.email,
        semester: e.student.semester,
        currentStatus: map.get(e.student.id)?.status || null,
      }))
      .sort((a, b) => a.rollNumber.localeCompare(b.rollNumber));

    return NextResponse.json({
      course: {
        id: course.id,
        code: course.code,
        name: course.name,
        department: course.department.code,
        departmentName: course.department.name,
        facultyName: course.faculty?.user.name || "Unassigned",
        semester: course.semester,
        credits: course.credits,
      },
      date: dateStr,
      roster,
      stats: {
        total: roster.length,
        marked: roster.filter((r) => r.currentStatus !== null).length,
        present: roster.filter((r) => r.currentStatus === "PRESENT").length,
        absent: roster.filter((r) => r.currentStatus === "ABSENT").length,
        late: roster.filter((r) => r.currentStatus === "LATE").length,
      },
    });
  } catch (error) {
    console.error("Roster error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}