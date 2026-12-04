import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/db";
import { generateAIText, getConfiguredProviders } from "@/lib/ai/router";
import { awardXp } from "@/lib/scoring/consistency";
import { getCurrentAddisDateKey } from "@/lib/time/addisTime";

interface BookSection {
  index: number;
  title: string;
  pageStart: number;
  pageEnd: number;
  content: string;
}

export async function GET(req: NextRequest) {
  try {
    const bookId = req.nextUrl.searchParams.get("bookId");
    if (!bookId) return NextResponse.json({ messages: [] });

    const messages = await prisma.studyCompanionMessage.findMany({
      where: { bookId },
      orderBy: { createdAt: "asc" },
      take: 40,
    });
    return NextResponse.json({ messages, providers: getConfiguredProviders() });
  } catch (err) {
    console.error("Companion GET error:", err);
    return NextResponse.json({ error: "Failed to load companion thread." }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const bookId = String(body.bookId || "");
    const mode = (body.mode || "clarify") as "clarify" | "recall" | "summary";
    const userPrompt = String(body.prompt || "").trim();

    if (!bookId || !userPrompt) {
      return NextResponse.json({ error: "bookId and prompt are required." }, { status: 400 });
    }

    const book = await prisma.book.findUnique({
      where: { id: bookId },
      include: { takeaways: { take: 5, orderBy: { createdAt: "desc" } } },
    });
    if (!book) {
      return NextResponse.json({ error: "Book not found." }, { status: 404 });
    }

    let sections: BookSection[] = [];
    if (book.sectionsJson) {
      try {
        sections = JSON.parse(book.sectionsJson) as BookSection[];
      } catch {}
    }

    // Find sections closest to current reading progress
    const nearbySections = sections.filter(
      (s) => s.pageStart <= Math.max(book.currentPage + 20, 45)
    );
    const contextSections = (nearbySections.length ? nearbySections : sections).slice(-3);

    const sectionContext = contextSections
      .map((s) => `[${s.title} | pp. ${s.pageStart}-${s.pageEnd}]\n${s.content}`)
      .join("\n\n");

    const systemPrompt = `You are the FORGE AI Study Companion helping Mikiyas deeply understand "${book.title}" by ${book.author || "the author"} (currently at page ${book.currentPage} of ${book.totalPages}).
Mode: ${mode.toUpperCase()}.
Rules:
- Be concise, crisp, and intellectually rigorous.
- Always include explicit page/section references (e.g., "Ref: Ch. 2, pp. 29-44") based on the book sections below or standard structure of the book if sections are brief.
- For RECALL mode: ask 2 sharp active-recall questions tied to the current reading range and wait for the user's answer or evaluate their answer if they gave one.
- For CLARIFY mode: explain the concept clearly with a concrete real-life application.
- For SUMMARY mode: distill 3 actionable bullet points with page/section citations.`;

    const fullPrompt = `Book Goals: ${book.goals || "Master core concepts"}\nIndexed Sections:\n${sectionContext || "No indexed sections uploaded yet; rely on book chapter context near page " + book.currentPage}\n\nRecent Takeaways:\n${book.takeaways.map((t) => `- ${t.title} (${t.pageRef || "no page"})`).join("\n") || "None yet"}\n\nUser request: ${userPrompt}`;

    await prisma.studyCompanionMessage.create({
      data: {
        bookId,
        role: "user",
        mode,
        content: userPrompt,
      },
    });

    let replyText = "";
    const citedRef = contextSections.length
      ? `${contextSections[contextSections.length - 1].title} (pp. ${contextSections[contextSections.length - 1].pageStart}–${contextSections[contextSections.length - 1].pageEnd})`
      : `Around p. ${Math.max(1, book.currentPage)}`;

    if (getConfiguredProviders().length > 0) {
      const ai = await generateAIText({
        taskType: mode === "recall" ? "GENERATE_RECALL" : "BOOK_COMPANION",
        systemPrompt,
        prompt: fullPrompt,
        temperature: 0.4,
      });
      replyText = ai.text;
    } else {
      // Clean offline study companion fallback when no AI API keys are set yet
      const refChunk = contextSections[contextSections.length - 1];
      if (mode === "recall") {
        replyText = `**Active Recall (${citedRef})**\n1. In your own words, what is the core mechanism explained near page ${book.currentPage} of *${book.title}*?\n2. What concrete habit or decision will you change today based on ${refChunk ? refChunk.title : "this section"}?\n\n*(Tip: Add GEMINI_API_KEY, OPENROUTER_API_KEY, or GROQ_API_KEY in .env to enable live AI grading & Q&A.)*`;
      } else {
        replyText = `**Study Anchor (${citedRef})**\n${refChunk ? refChunk.content : `Focus on connecting "${userPrompt}" to your current reading goal: ${book.goals || book.title}.`}\n\n**Next Action:** Write a 1-sentence Key Takeaway tagged with \`p. ${Math.max(1, book.currentPage)}\` to lock it into memory.\n\n*(Live AI responses activate automatically once an AI provider key is added in .env.)*`;
      }
    }

    const assistantMsg = await prisma.studyCompanionMessage.create({
      data: {
        bookId,
        role: "assistant",
        mode,
        content: replyText,
        citedRef,
      },
    });

    await awardXp(10, getCurrentAddisDateKey());
    return NextResponse.json({ message: assistantMsg });
  } catch (err) {
    console.error("Companion POST error:", err);
    return NextResponse.json({ error: "Failed to query Study Companion." }, { status: 500 });
  }
}
