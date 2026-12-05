export type BookCategory = "Business" | "Psychology" | "Communication";

export const BOOK_CATEGORIES: BookCategory[] = [
  "Business",
  "Psychology",
  "Communication",
];

const KEYWORDS: Record<BookCategory, string[]> = {
  Business: [
    "business",
    "startup",
    "finance",
    "money",
    "invest",
    "marketing",
    "sales",
    "strategy",
    "product",
    "mba",
    "company",
    "profit",
    "management",
    "entrepreneur",
  ],
  Psychology: [
    "psychology",
    "habit",
    "mindset",
    "focus",
    "behavior",
    "cognitive",
    "brain",
    "emotion",
    "discipline",
    "mental",
    "identity",
    "decision",
    "thinking",
    "dopamine",
  ],
  Communication: [
    "communication",
    "speak",
    "persuasion",
    "influence",
    "listen",
    "conversation",
    "negotiation",
    "storytelling",
    "presentation",
    "empathy",
    "friends",
    "rhetoric",
    "writing",
  ],
};

export function classifyBookCategory(text: string): BookCategory {
  const lower = text.toLowerCase();
  const scores: Record<BookCategory, number> = {
    Business: 0,
    Psychology: 0,
    Communication: 0,
  };

  for (const cat of BOOK_CATEGORIES) {
    for (const kw of KEYWORDS[cat]) {
      const m = lower.match(new RegExp(`\\b${kw}\\b`, "g"));
      if (m) scores[cat] += m.length;
    }
  }

  let best: BookCategory = "Psychology";
  let bestScore = -1;
  for (const cat of BOOK_CATEGORIES) {
    if (scores[cat] > bestScore) {
      bestScore = scores[cat];
      best = cat;
    }
  }
  return best;
}

export function inferTitleFromFilename(fileName: string): string {
  return (
    fileName
      .replace(/\.(pdf|txt|md)$/i, "")
      .replace(/[_-]+/g, " ")
      .replace(/\s+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || "Untitled Book"
  );
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  citedRef: string;
}

export function buildLocalQuizForBook(book: {
  title: string;
  category: BookCategory;
  currentPage: number;
  goals?: string | null;
}): QuizQuestion[] {
  const ref = `Around p. ${Math.max(1, book.currentPage)}`;
  return [
    {
      id: "local-q1",
      question: `What is the core objective of "${book.title}" (${book.category})?`,
      options: [
        book.goals || `Master practical ${book.category.toLowerCase()} mental models`,
        "Passive reading without capturing takeaways",
        "Ignoring feedback loops",
        "Skipping daily consistency",
      ],
      correctIndex: 0,
      explanation: `Grounded in ${ref}: ${book.goals || book.title}`,
      citedRef: ref,
    },
    {
      id: "local-q2",
      question: `How do you turn a concept from ${ref} into durable skill?`,
      options: [
        "Re-read the same page 10 times without testing yourself",
        "Log a Key Takeaway with page reference and apply one action today",
        "Wait until you finish all books first",
        "Avoid summarizing in your own words",
      ],
      correctIndex: 1,
      explanation: "Active recall + concise page-referenced takeaways drive long-term retention.",
      citedRef: ref,
    },
    {
      id: "local-q3",
      question: `Which Priority 5 category does "${book.title}" belong to?`,
      options: [
        book.category,
        book.category === "Business" ? "Psychology" : "Business",
        book.category === "Communication" ? "Business" : "Communication",
        "Unassigned",
      ],
      correctIndex: 0,
      explanation: `Auto-classified under ${book.category}.`,
      citedRef: ref,
    },
  ];
}
