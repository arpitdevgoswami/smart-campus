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
    if (session.role === "STUDENT") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;

    const student = await prisma.student.findUnique({
      where: { id },
      include: {
        user: { select: { name: true, email: true } },
        department: { select: { id: true, code: true, name: true } },
        enrollments: {
          include: {
            course: { select: { code: true, name: true, credits: true, semester: true } },
          },
        },
        fees: { orderBy: { dueDate: "desc" } },
      },
    });
    if (!student) return NextResponse.json({ error: "Student not found" }, { status: 404 });

    if (session.role === "FACULTY") {
      const fac = await prisma.faculty.findUnique({ where: { userId: session.userId } });
      if (!fac || fac.departmentId !== student.departmentId) {
        return NextResponse.json({ error: "You can only view students in your department" }, { status: 403 });
      }
    }

    const overall = await prisma.$queryRaw<Array<{ total: number; present: number; rate: number }>>`
      SELECT COUNT(*) as total,
             SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) as present,
             CASE WHEN COUNT(*) = 0 THEN 0
                  ELSE CAST(SUM(CASE WHEN status IN ('PRESENT','LATE') THEN 1 ELSE 0 END) AS REAL) / COUNT(*) * 100
             END as rate
      FROM Attendance WHERE studentId = ${id}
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
      WHERE a.studentId = ${id}
      GROUP BY c.id ORDER BY rate ASC
    `;

    const tickets = await prisma.ticket.findMany({
      where: { createdById: student.userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        title: true,
        priority: true,
        status: true,
        category: true,
        createdAt: true,
      },
    });

    const totalFees = student.fees.reduce((s, f) => s + f.totalAmount, 0);
    const paidFees = student.fees.reduce((s, f) => s + f.paidAmount, 0);
    const outstanding = totalFees - paidFees;

    const now = Date.now();
    const feeRecords = student.fees.map((f) => {
      const outst = f.totalAmount - f.paidAmount;
      const overdue = f.status !== "PAID" && f.dueDate.getTime() < now;
      const daysOverdue = overdue ? Math.floor((now - f.dueDate.getTime()) / 86400000) : 0;
      return {
        id: f.id,
        semester: f.semester,
        totalAmount: f.totalAmount,
        paidAmount: f.paidAmount,
        outstanding: outst,
        dueDate: f.dueDate.toISOString(),
        status: f.status,
        overdue,
        daysOverdue,
      };
    });

    const attendanceRate = Math.round(Number(overall[0].rate) * 10) / 10;

    return NextResponse.json({
      student: {
        id: student.id,
        rollNumber: student.rollNumber,
        name: student.user.name,
        email: student.user.email,
        deptId: student.department.id,
        deptCode: student.department.code,
        deptName: student.department.name,
        semester: student.semester,
        batchYear: student.batchYear,
        status: student.status,
        phone: student.phone,
        guardianName: student.guardianName,
        guardianPhone: student.guardianPhone,
        createdAt: student.createdAt.toISOString(),
      },
      attendance: {
        overall: {
          total: Number(overall[0].total),
          present: Number(overall[0].present),
          rate: attendanceRate,
        },
        perCourse: perCourse.map((c) => ({
          courseCode: c.courseCode,
          courseName: c.courseName,
          total: Number(c.total),
          present: Number(c.present),
          rate: Math.round(Number(c.rate) * 10) / 10,
        })),
      },
      fees: {
        summary: {
          totalAmount: totalFees,
          paidAmount: paidFees,
          outstanding,
          records: student.fees.length,
        },
        records: feeRecords,
      },
      tickets: tickets.map((t) => ({
        id: t.id,
        title: t.title,
        priority: t.priority,
        status: t.status,
        category: t.category,
        createdAt: t.createdAt.toISOString(),
      })),
      enrollments: student.enrollments.map((e) => ({
        courseCode: e.course.code,
        courseName: e.course.name,
        credits: e.course.credits,
        semester: e.course.semester,
      })),
      flags: {
        atRisk: attendanceRate > 0 && attendanceRate < 75,
        feeDefaultRisk: feeRecords.some((f) => f.daysOverdue > 30),
      },
    });
  } catch (error) {
    console.error("Student detail error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}