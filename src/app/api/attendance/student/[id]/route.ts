import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { buildDetail } from "@/app/api/attendance/me/route";
import { prisma } from "@/lib/db";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { id } = await params;

    if (session.role === "STUDENT") {
      const own = await prisma.student.findUnique({ where: { userId: session.userId } });
      if (!own || own.id !== id) {
        return NextResponse.json({ error: "Forbidden" }, { status: 403 });
      }
    }

    const detail = await buildDetail(id);
    if ("error" in detail) return NextResponse.json(detail, { status: 404 });
    return NextResponse.json(detail);
  } catch (error) {
    console.error("Student detail error:", error);
    return NextResponse.json({ error: "Failed to load" }, { status: 500 });
  }
}