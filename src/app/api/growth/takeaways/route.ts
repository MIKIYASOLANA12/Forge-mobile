import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";
import { awardXp } from "@/lib/scoring/consistency";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const bookId = String(body.bookId || "");
    const title = String(body.title || "").trim();
    const content = String(body.content || "").trim();

    if (!bookId || !title || !content) {
      return NextResponse.json({ error: "Book, title, and takeaway content are required." }, { status: 400 });
    }

    const takeaway = await prisma.bookTakeaway.create({
      data: {
        bookId,
        title,
        content,
        pageRef: body.pageRef ? String(body.pageRef).trim() : null,
        sectionRef: body.sectionRef ? String(body.sectionRef).trim() : null,
        tag: body.tag ? String(body.tag).trim() : "Core Principle",
      },
      include: { book: { select: { id: true, title: true, category: true } } },
    });

    await awardXp(15, getCurrentAddisDateKey());
    return NextResponse.json({ takeaway }, { status: 201 });
  } catch (err) {
    console.error("Takeaway POST error:", err);
    return NextResponse.json({ error: "Failed to save takeaway." }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const id = req.nextUrl.searchParams.get("id");
    if (!id) return NextResponse.json({ error: "Takeaway id required." }, { status: 400 });
    await prisma.bookTakeaway.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("Takeaway DELETE error:", err);
    return NextResponse.json({ error: "Failed to delete takeaway." }, { status: 500 });
  }
}
