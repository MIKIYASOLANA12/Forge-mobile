import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { inferBookMetadataFromText } from "@/lib/growth/bookClassifier";
import { awardXp } from "@/lib/scoring/consistency";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A PDF or text file is required." }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    let rawText = "";
    let numPages: number | undefined;

    if (file.name.toLowerCase().endsWith(".pdf")) {
      const pdfParseModule = await import("pdf-parse");
      const pdfParseFn =
        (pdfParseModule as unknown as { default?: (buf: Buffer) => Promise<{ text: string; numpages?: number }> })
          .default ||
        (pdfParseModule as unknown as (buf: Buffer) => Promise<{ text: string; numpages?: number }>);
      const parsed = await pdfParseFn(buffer);
      rawText = parsed.text || "";
      numPages = parsed.numpages;
    } else {
      rawText = buffer.toString("utf8");
    }

    if (!rawText.trim()) {
      return NextResponse.json(
        { error: "Could not extract readable text from this file." },
        { status: 400 }
      );
    }

    const metadata = await inferBookMetadataFromText({
      fileName: file.name,
      rawText,
      numPages,
    });

    const book = await prisma.book.create({
      data: {
        title: metadata.title,
        author: metadata.author,
        category: metadata.category,
        status: "reading",
        currentPage: 0,
        totalPages: metadata.totalPages,
        deadlineDays: 30,
        goals: metadata.goals,
        sectionsJson: JSON.stringify(metadata.sections),
        startedAt: new Date(),
      },
    });

    await awardXp(30, getCurrentAddisDateKey());
    return NextResponse.json({ book, sectionsCount: metadata.sections.length }, { status: 201 });
  } catch (err) {
    console.error("PDF Upload parse error:", err);
    return NextResponse.json({ error: "Failed to parse and categorize book." }, { status: 500 });
  }
}
