import { NextRequest, NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { classifyComplaint } from "@/lib/ai-classify";

export async function POST(request: NextRequest) {
  try {
    const session = await getSession();
    if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const body = await request.json();
    const { title, description, location } = body;

    if (!title?.trim() || !description?.trim()) {
      return NextResponse.json(
        { error: "title and description required" },
        { status: 400 }
      );
    }

    const result = await classifyComplaint({
      title: title.trim(),
      description: description.trim(),
      location: location || null,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error("Classification error:", error);
    return NextResponse.json(
      { error: "Classification failed" },
      { status: 500 }
    );
  }
}