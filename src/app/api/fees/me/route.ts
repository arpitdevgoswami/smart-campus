import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getSession } from "@/lib/session";

export async function GET() {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    if (session.role !== "STUDENT") return NextResponse.json({ error: "Only for students" }, { status: 403 });

    const student = await prisma.student.findUnique({
      where: { userId: session.userId },
      include: {
        user: { select: { name: true, email: true } },
        department: { select: { code: true, name: true } },
      },
    });
    if (!student) return NextResponse.json({ error: "Student profile not found" }, { status: 404 });

    const fees = await prisma.fee.findMany({
      where: { studentId: student.id },
      orderBy: { dueDate: "desc" },
    });

    const now = Date.now();
    const totalAmount = fees.reduce((s, f) => s + f.totalAmount, 0);
    const paidAmount = fees.reduce((s, f) => s + f.paidAmount, 0);
    const outstanding = totalAmount - paidAmount;

    return NextResponse.json({
      student: {
        id: student.id,
        rollNumber: student.rollNumber,
        name: student.user.name,
        email: student.user.email,
        deptCode: student.department.code,
        deptName: student.department.name,
        semester: student.semester,
      },
      summary: {
        totalAmount,
        paidAmount,
        outstanding,
        records: fees.length,
      },
      fees: fees.map((f) => {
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
      }),
    });
  } catch (error) {
    console.error("Fees me error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}