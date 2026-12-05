import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";
import { awardXp, recomputeDailyConsistency } from "@/lib/scoring/consistency";

import { classifyBookCategoryDeterministic } from "@/lib/growth/bookClassifier";

export const BOOK_CATEGORIES = [
  { id: "Business", label: "Business" },
  { id: "Psychology", label: "Psychology" },
  { id: "Communication", label: "Communication" },
] as const;

export async function GET() {
  try {
    const dateKey = getCurrentAddisDateKey();
    const [books, recentLogs, takeaways] = await Promise.all([
      prisma.book.findMany({
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
        include: {
          takeaways: { orderBy: { createdAt: "desc" } },
          readingLogs: { orderBy: { createdAt: "desc" }, take: 5 },
        },
      }),
      prisma.readingLog.findMany({
        where: { dateKey },
        include: { book: true },
      }),
      prisma.bookTakeaway.findMany({
        orderBy: { createdAt: "desc" },
        include: { book: { select: { id: true, title: true, category: true } } },
        take: 30,
      }),
    ]);

    return NextResponse.json({
      dateKey,
      categories: BOOK_CATEGORIES,
      books,
      todayPagesRead: recentLogs.reduce((sum, r) => sum + r.pagesRead, 0),
      takeaways,
    });
  } catch (err) {
    console.error("Growth Books GET error:", err);
    return NextResponse.json({ error: "Failed to load Personal Growth." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const dateKey = getCurrentAddisDateKey();

    if (body.action === "ADD_BOOK") {
      const title = String(body.title || "").trim();
      if (!title) {
        return NextResponse.json({ error: "Book title is required." }, { status: 400 });
      }

      // Optional raw outline/notes text parsed into indexed page sections
      let sectionsJson: string | null = null;
      if (body.rawNotes && String(body.rawNotes).trim()) {
        const blocks = String(body.rawNotes)
          .split(/\n\s*\n/)
          .map((s) => s.trim())
          .filter(Boolean);
        const total = Math.max(50, Number(body.totalPages) || 250);
        const step = Math.max(1, Math.floor(total / Math.max(1, blocks.length)));
        sectionsJson = JSON.stringify(
          blocks.map((content, idx) => ({
            index: idx + 1,
            title: `Section ${idx + 1}`,
            pageStart: idx * step + 1,
            pageEnd: Math.min(total, (idx + 1) * step),
            content,
          }))
        );
      }

      const rawCategory = String(body.category || "auto");
      const resolvedCategory =
        rawCategory === "Business" || rawCategory === "Psychology" || rawCategory === "Communication"
          ? rawCategory
          : classifyBookCategoryDeterministic(
              `${title} ${body.goals || ""} ${body.rawNotes || ""}`
            );

      const book = await prisma.book.create({
        data: {
          title,
          author: body.author ? String(body.author).trim() : null,
          category: resolvedCategory,
          status: body.status === "reading" ? "reading" : "queued",
          totalPages: Math.max(10, Number(body.totalPages) || 250),
          deadlineDays: Math.max(7, Number(body.deadlineDays) || 30),
          goals: body.goals ? String(body.goals).trim() : null,
          sectionsJson,
          startedAt: body.status === "reading" ? new Date() : null,
        },
      });
      return NextResponse.json({ book }, { status: 201 });
    }

    if (body.action === "LOG_READING") {
      const bookId = String(body.bookId || "");
      const book = await prisma.book.findUnique({ where: { id: bookId } });
      if (!book) return NextResponse.json({ error: "Book not found." }, { status: 404 });

      const pagesRead = Math.max(1, Number(body.pagesRead) || 10);
      const minutesSpent = Math.max(5, Number(body.minutesSpent) || 20);
      const startPage = book.currentPage + 1;
      const endPage = Math.min(book.totalPages, book.currentPage + pagesRead);
      const actualRead = Math.max(0, endPage - book.currentPage);
      const finished = endPage >= book.totalPages;
      const xpEarned = Math.max(15, actualRead * 2);

      const [log, updatedBook] = await Promise.all([
        prisma.readingLog.create({
          data: {
            bookId,
            dateKey,
            startPage,
            endPage,
            pagesRead: actualRead || pagesRead,
            minutesSpent,
            summary: body.summary ? String(body.summary).trim() : null,
            xpEarned,
          },
        }),
        prisma.book.update({
          where: { id: bookId },
          data: {
            currentPage: endPage,
            status: finished ? "finished" : "reading",
            startedAt: book.startedAt ?? new Date(),
            completedAt: finished ? new Date() : null,
          },
        }),
      ]);

      await awardXp(xpEarned, dateKey);
      const consistency = await recomputeDailyConsistency(dateKey);
      return NextResponse.json({ log, book: updatedBook, consistency });
    }

    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (err) {
    console.error("Growth Books POST error:", err);
    return NextResponse.json({ error: "Failed to save book update." }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const bookId = String(body.bookId || "");
    const status = String(body.status || "");

    const book = await prisma.book.update({
      where: { id: bookId },
      data: {
        status: status || undefined,
        category: body.category ? String(body.category) : undefined,
        startedAt: status === "reading" ? new Date() : undefined,
        completedAt: status === "finished" ? new Date() : undefined,
      },
    });
    return NextResponse.json({ book });
  } catch (err) {
    console.error("Growth Books PATCH error:", err);
    return NextResponse.json({ error: "Failed to update book." }, { status: 500 });
  }
}
