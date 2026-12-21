import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "STUDENT") {
      return NextResponse.json({ error: "Only for students" }, { status: 403 });
    }

    const student = await prisma.student.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: { name: true, email: true } },
        department: { select: { code: true, name: true } },
      },
    });
    if (!student) return NextResponse.json({ error: "Student profile not found" }, { status: 404 });

    return NextResponse.json(await buildDetail(student.id));
  } catch (error) {
    console.error("Me attendance error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}

export async function buildDetail(studentId: string) {
  const student = await prisma.student.findUnique({
    where: { id: studentId },
    include: {
      user: { select: { name: true, email: true } },
      department: { select: { code: true, name: true } },
    },
  });
  if (!student) return { error: "Not found" };

  const overall = await prisma.$queryRaw<Array<{ total: number; present: number; rate: number }>>`
    SELECT COUNT(*) as total,
           SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) as present,
           CASE WHEN COUNT(*) = 0 THEN 0
                ELSE CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100
           END as rate
    FROM Attendance WHERE studentId = ${studentId}
  `;

  const perCourse = await prisma.$queryRaw<Array<{
    courseCode: string; courseName: string; total: number; present: number; rate: number;
  }>>`
    SELECT c.code as courseCode, c.name as courseName,
           COUNT(a.id) as total,
           SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) as present,
           CASE WHEN COUNT(a.id) = 0 THEN 0
                ELSE CAST(SUM(CASE WHEN a.status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(a.id) * 100
           END as rate
    FROM Attendance a JOIN Course c ON a.courseId = c.id
    WHERE a.studentId = ${studentId}
    GROUP BY c.id ORDER BY rate ASC
  `;

  const recent = await prisma.attendance.findMany({
    where: { studentId },
    orderBy: { date: "desc" },
    take: 40,
    include: { course: { select: { code: true, name: true } } },
  });

  return {
    student: {
      id: student.id,
      rollNumber: student.rollNumber,
      name: student.user.name,
      email: student.user.email,
      department: student.department.name,
      deptCode: student.department.code,
      semester: student.semester,
      batchYear: student.batchYear,
      phone: student.phone,
    },
    overall: {
      total: Number(overall[0].total),
      present: Number(overall[0].present),
      rate: Math.round(Number(overall[0].rate) * 10) / 10,
    },
    perCourse: perCourse.map((c) => ({
      courseCode: c.courseCode,
      courseName: c.courseName,
      total: Number(c.total),
      present: Number(c.present),
      rate: Math.round(Number(c.rate) * 10) / 10,
    })),
    recent: recent.map((r) => ({
      id: r.id,
      date: r.date.toISOString(),
      status: r.status,
      courseCode: r.course.code,
      courseName: r.course.name,
    })),
  };
}