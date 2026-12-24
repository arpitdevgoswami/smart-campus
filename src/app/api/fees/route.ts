import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const search = request.nextUrl.searchParams.get("search")?.trim().toLowerCase() || "";
    const status = request.nextUrl.searchParams.get("status") || "";
    const department = request.nextUrl.searchParams.get("department") || "";

    const where: any = {};
    if (status) where.status = status;

    let studentFilterId: string | null = null;
    if (session.role === "STUDENT") {
      const st = await prisma.student.findUnique({ where: { userId: session.userId } });
      if (!st) return NextResponse.json({ error: "Student profile not found" }, { status: 404 });
      studentFilterId = st.id;
      where.studentId = st.id;
    }

    const fees = await prisma.fee.findMany({
      where,
      include: {
        student: {
          include: {
            user: { select: { name: true, email: true } },
            department: { select: { code: true, name: true } },
          },
        },
      },
      orderBy: [{ status: "asc" }, { dueDate: "asc" }],
      take: 500,
    });

    const now = Date.now();
    let filtered = fees.map((f) => {
      const outstanding = f.totalAmount - f.paidAmount;
      const overdue = f.status !== "PAID" && f.dueDate.getTime() < now;
      const daysOverdue = overdue ? Math.floor((now - f.dueDate.getTime()) / 86400000) : 0;
      const defaultRisk = daysOverdue > 30;
      return {
        id: f.id,
        studentId: f.studentId,
        rollNumber: f.student.rollNumber,
        studentName: f.student.user.name,
        studentEmail: f.student.user.email,
        deptCode: f.student.department.code,
        deptName: f.student.department.name,
        semester: f.semester,
        totalAmount: f.totalAmount,
        paidAmount: f.paidAmount,
        outstanding,
        dueDate: f.dueDate.toISOString(),
        status: f.status,
        overdue,
        daysOverdue,
        defaultRisk,
      };
    });

    if (department) filtered = filtered.filter((f) => f.deptCode === department);
    if (search) {
      filtered = filtered.filter(
        (f) =>
          f.studentName.toLowerCase().includes(search) ||
          f.rollNumber.toLowerCase().includes(search) ||
          f.studentEmail.toLowerCase().includes(search)
      );
    }

    return NextResponse.json({ fees: filtered, total: filtered.length });
  } catch (error) {
    console.error("Fees list error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}