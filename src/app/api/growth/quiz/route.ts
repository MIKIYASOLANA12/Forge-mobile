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

export interface QuizQuestionItem {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  citedRef: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const bookId = String(body.bookId || "");
    const action = String(body.action || "GENERATE");

    if (!bookId) {
      return NextResponse.json({ error: "bookId is required." }, { status: 400 });
    }

    const book = await prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      return NextResponse.json({ error: "Book not found." }, { status: 404 });
    }

    if (action === "SUBMIT") {
      const correctCount = Math.max(0, Number(body.correctCount) || 0);
      const totalCount = Math.max(1, Number(body.totalCount) || 3);
      const xpEarned = Math.max(15, correctCount * 15);
      await awardXp(xpEarned, getCurrentAddisDateKey());

      await prisma.studyCompanionMessage.create({
        data: {
          bookId,
          role: "assistant",
          mode: "recall",
          content: `Completed Active Recall Quiz (${correctCount}/${totalCount} correct, +${xpEarned} XP).`,
          citedRef: `Up to p. ${Math.max(1, book.currentPage)}`,
        },
      });

      return NextResponse.json({
        passed: correctCount >= Math.ceil(totalCount * 0.6),
        correctCount,
        totalCount,
        xpEarned,
      });
    }

    // GENERATE 3 active-recall quiz questions from current reading sections
    let sections: BookSection[] = [];
    if (book.sectionsJson) {
      try {
        sections = JSON.parse(book.sectionsJson) as BookSection[];
      } catch {}
    }

    const relevant = sections.filter(
      (s) => s.pageStart <= Math.max(book.currentPage + 15, 45)
    );
    const activeSections = (relevant.length ? relevant : sections).slice(-3);
    const citedRef = activeSections.length
      ? `${activeSections[0].title}–${activeSections[activeSections.length - 1].title} (pp. ${activeSections[0].pageStart}–${activeSections[activeSections.length - 1].pageEnd})`
      : `pp. 1–${Math.max(15, book.currentPage)}`;

    if (getConfiguredProviders().length > 0) {
      try {
        const excerpt = activeSections
          .map((s) => `[${s.title} | pp. ${s.pageStart}-${s.pageEnd}] ${s.content}`)
          .join("\n\n");

        const aiRes = await generateAIText({
          taskType: "GENERATE_RECALL",
          temperature: 0.35,
          maxTokens: 900,
          systemPrompt:
            "You create concise active-recall multiple-choice quiz questions grounded in the book content. Return ONLY valid JSON array of 3 objects: [{ id, question, options (array of 4 strings), correctIndex (0-3), explanation, citedRef }].",
          prompt: `Book: "${book.title}" (${book.category})\nCurrent page: ${book.currentPage}/${book.totalPages}\nGoals: ${book.goals || "Core understanding"}\nContent:\n${excerpt || "Use canonical concepts from this book around page " + book.currentPage}`,
        });

        const match = aiRes.text.match(/\[[\s\S]*\]/);
        if (match) {
          const parsed = JSON.parse(match[0]) as QuizQuestionItem[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            return NextResponse.json({ questions: parsed.slice(0, 3), citedRef });
          }
        }
      } catch {
        // Fallback below
      }
    }

    // Deterministic active-recall fallback grounded in book metadata/sections
    const snippet = activeSections[activeSections.length - 1]?.content || book.goals || book.title;
    const questions: QuizQuestionItem[] = [
      {
        id: "q1",
        question: `What is the primary focus of "${book.title}" in the ${book.category} category?`,
        options: [
          book.goals || `Applying structured ${book.category.toLowerCase()} systems daily`,
          "Memorizing unrelated trivia without daily execution",
          "Avoiding measurable feedback loops",
          "Relying only on passive reading with zero notes",
        ],
        correctIndex: 0,
        explanation: `Grounded in ${citedRef}: ${snippet.slice(0, 140)}...`,
        citedRef,
      },
      {
        id: "q2",
        question: `How should you apply insights from ${citedRef} immediately?`,
        options: [
          "Wait until the entire book is finished before acting",
          "Capture a Key Takeaway with page reference and test one small action today",
          "Skip active recall and re-read passively",
          "Ignore page references",
        ],
        correctIndex: 1,
        explanation: "Active recall plus immediate small execution turns reading into durable skill.",
        citedRef,
      },
      {
        id: "q3",
        question: `Which category best classifies "${book.title}" in your Priority 5 library?`,
        options: [
          book.category,
          book.category === "Business" ? "Psychology" : "Business",
          book.category === "Communication" ? "Business" : "Communication",
          "Uncategorized",
        ],
        correctIndex: 0,
        explanation: `"${book.title}" is categorized under ${book.category}.`,
        citedRef,
      },
    ];

    return NextResponse.json({ questions, citedRef });
  } catch (err) {
    console.error("Growth Quiz error:", err);
    return NextResponse.json({ error: "Failed to generate active-recall quiz." }, { status: 500 });
  }
}
