import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    let facultyId: string | null = null;
    if (session.role === "FACULTY") {
      const fac = await prisma.faculty.findUnique({ where: { userId: session.userId } });
      if (!fac) return NextResponse.json({ error: "Faculty profile not found" }, { status: 404 });
      facultyId = fac.id;
    }

    const courses = await prisma.course.findMany({
      where: facultyId ? { facultyId } : undefined,
      include: {
        department: { select: { code: true, name: true } },
        faculty: { include: { user: { select: { name: true } } } },
        _count: { select: { enrollments: true } },
      },
      orderBy: [{ code: "asc" }],
    });

    return NextResponse.json({
      courses: courses.map((c) => ({
        id: c.id,
        code: c.code,
        name: c.name,
        department: c.department.code,
        departmentName: c.department.name,
        facultyName: c.faculty?.user.name || "Unassigned",
        enrolled: c._count.enrollments,
        semester: c.semester,
        credits: c.credits,
      })),
    });
  } catch (error) {
    console.error("Courses list error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}