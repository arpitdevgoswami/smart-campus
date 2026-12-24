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

    const { id } = await params;
    const fee = await prisma.fee.findUnique({
      where: { id },
      include: {
        student: {
          include: {
            user: { select: { name: true, email: true } },
            department: { select: { code: true, name: true } },
          },
        },
      },
    });
    if (!fee) return NextResponse.json({ error: "Fee record not found" }, { status: 404 });

    if (session.role === "STUDENT") {
      const own = await prisma.student.findUnique({ where: { userId: session.userId } });
      if (!own || own.id !== fee.studentId) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const now = Date.now();
    const outstanding = fee.totalAmount - fee.paidAmount;
    const overdue = fee.status !== "PAID" && fee.dueDate.getTime() < now;
    const daysOverdue = overdue ? Math.floor((now - fee.dueDate.getTime()) / 86400000) : 0;

    return NextResponse.json({
      fee: {
        id: fee.id,
        studentId: fee.studentId,
        rollNumber: fee.student.rollNumber,
        studentName: fee.student.user.name,
        studentEmail: fee.student.user.email,
        deptCode: fee.student.department.code,
        deptName: fee.student.department.name,
        semester: fee.semester,
        totalAmount: fee.totalAmount,
        paidAmount: fee.paidAmount,
        outstanding,
        dueDate: fee.dueDate.toISOString(),
        status: fee.status,
        overdue,
        daysOverdue,
        defaultRisk: daysOverdue > 30,
        createdAt: fee.createdAt.toISOString(),
      },
      canEdit: session.role === "ADMIN",
    });
  } catch (error) {
    console.error("Fee detail error:", error);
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
    if (session.role !== "ADMIN") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

    const { id } = await params;
    const body = await request.json();
    const { paymentAmount } = body as { paymentAmount?: number };

    if (!paymentAmount || paymentAmount <= 0) {
      return NextResponse.json({ error: "paymentAmount must be > 0" }, { status: 400 });
    }

    const fee = await prisma.fee.findUnique({ where: { id } });
    if (!fee) return NextResponse.json({ error: "Fee record not found" }, { status: 404 });

    const outstanding = fee.totalAmount - fee.paidAmount;
    if (paymentAmount > outstanding) {
      return NextResponse.json({ error: `Payment exceeds outstanding (${outstanding})` }, { status: 400 });
    }

    const newPaid = fee.paidAmount + paymentAmount;
    const newStatus = newPaid >= fee.totalAmount ? "PAID" : newPaid > 0 ? "PARTIAL" : fee.status;

    const updated = await prisma.fee.update({
      where: { id },
      data: { paidAmount: newPaid, status: newStatus },
    });

    return NextResponse.json({
      ok: true,
      fee: {
        id: updated.id,
        paidAmount: updated.paidAmount,
        status: updated.status,
      },
    });
  } catch (error) {
    console.error("Fee payment error:", error);
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}