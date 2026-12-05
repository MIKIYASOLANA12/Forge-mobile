import { generateAIText, getConfiguredProviders } from "@/lib/ai/router";

export type CoreBookCategory = "Business" | "Psychology" | "Communication";

export const CORE_BOOK_CATEGORIES: CoreBookCategory[] = [
  "Business",
  "Psychology",
  "Communication",
];

const CATEGORY_KEYWORDS: Record<CoreBookCategory, string[]> = {
  Business: [
    "business",
    "startup",
    "entrepreneur",
    "market",
    "marketing",
    "sales",
    "revenue",
    "profit",
    "strategy",
    "company",
    "product",
    "finance",
    "invest",
    "money",
    "capital",
    "leadership",
    "management",
    "customer",
    "value",
    "mba",
  ],
  Psychology: [
    "psychology",
    "habit",
    "mindset",
    "behavior",
    "cognitive",
    "bias",
    "brain",
    "emotion",
    "focus",
    "attention",
    "dopamine",
    "motivation",
    "mental",
    "identity",
    "willpower",
    "decision",
    "thinking",
    "subconscious",
    "discipline",
    "anxiety",
  ],
  Communication: [
    "communication",
    "speak",
    "speaking",
    "persuasion",
    "influence",
    "listen",
    "listening",
    "conversation",
    "negotiation",
    "rhetoric",
    "storytelling",
    "presentation",
    "empathy",
    "friends",
    "relationship",
    "writing",
    "pitch",
    "charisma",
    "dialogue",
  ],
};

export function classifyBookCategoryDeterministic(text: string): CoreBookCategory {
  const lower = text.toLowerCase();
  const scores: Record<CoreBookCategory, number> = {
    Business: 0,
    Psychology: 0,
    Communication: 0,
  };

  for (const cat of CORE_BOOK_CATEGORIES) {
    for (const kw of CATEGORY_KEYWORDS[cat]) {
      const matches = lower.match(new RegExp(`\\b${kw}\\b`, "g"));
      if (matches) scores[cat] += matches.length;
    }
  }

  let best: CoreBookCategory = "Psychology";
  let bestScore = -1;
  for (const cat of CORE_BOOK_CATEGORIES) {
    if (scores[cat] > bestScore) {
      bestScore = scores[cat];
      best = cat;
    }
  }
  return best;
}

export function cleanPdfFileNameToTitle(fileName: string): string {
  return fileName
    .replace(/\.(pdf|txt|md)$/i, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export async function inferBookMetadataFromText(params: {
  fileName: string;
  rawText: string;
  numPages?: number;
}): Promise<{
  title: string;
  author: string | null;
  category: CoreBookCategory;
  totalPages: number;
  goals: string;
  sections: Array<{
    index: number;
    title: string;
    pageStart: number;
    pageEnd: number;
    content: string;
  }>;
}> {
  const sample = params.rawText.slice(0, 4500);
  const fallbackTitle = cleanPdfFileNameToTitle(params.fileName) || "Untitled Book";
  const fallbackCategory = classifyBookCategoryDeterministic(`${fallbackTitle}\n${sample}`);

  // Extract first meaningful short lines as candidate title/author
  const lines = params.rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length >= 3 && l.length <= 90);

  let inferredTitle = fallbackTitle;
  let inferredAuthor: string | null = null;
  let inferredCategory: CoreBookCategory = fallbackCategory;
  let inferredGoals = `Master core ${fallbackCategory.toLowerCase()} principles from ${fallbackTitle}.`;

  if (lines.length > 0 && fallbackTitle === "Untitled Book") {
    inferredTitle = lines[0];
  }

  if (getConfiguredProviders().length > 0) {
    try {
      const aiRes = await generateAIText({
        taskType: "BOOK_COMPANION",
        temperature: 0.2,
        maxTokens: 350,
        systemPrompt:
          "You extract book metadata and classify books strictly into one of three categories: Business, Psychology, or Communication. Return ONLY raw JSON with keys: title, author, category, goals.",
        prompt: `Filename: ${params.fileName}\nFirst excerpt:\n${sample}\n\nReturn JSON: {"title": string, "author": string | null, "category": "Business" | "Psychology" | "Communication", "goals": string}`,
      });
      const jsonMatch = aiRes.text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.title && typeof parsed.title === "string") inferredTitle = parsed.title.trim();
        if (parsed.author && typeof parsed.author === "string") inferredAuthor = parsed.author.trim();
        if (CORE_BOOK_CATEGORIES.includes(parsed.category)) inferredCategory = parsed.category;
        if (parsed.goals && typeof parsed.goals === "string") inferredGoals = parsed.goals.trim();
      }
    } catch {
      // Fall back to deterministic classification
    }
  }

  // Split text into clean indexed sections with page range mapping
  const paragraphs = params.rawText
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter((p) => p.length > 40);

  const chunkGroupSize = Math.max(1, Math.ceil(paragraphs.length / 12));
  const groupedChunks: string[] = [];
  for (let i = 0; i < paragraphs.length; i += chunkGroupSize) {
    groupedChunks.push(paragraphs.slice(i, i + chunkGroupSize).join("\n\n").slice(0, 1800));
  }

  const totalPages = Math.max(
    10,
    params.numPages || Math.round(params.rawText.length / 1800) || groupedChunks.length * 10
  );
  const pagesPerSection = Math.max(1, Math.floor(totalPages / Math.max(1, groupedChunks.length)));

  const sections = groupedChunks.map((content, idx) => ({
    index: idx + 1,
    title: `Section ${idx + 1}`,
    pageStart: idx * pagesPerSection + 1,
    pageEnd:
      idx === groupedChunks.length - 1
        ? totalPages
        : Math.min(totalPages, (idx + 1) * pagesPerSection),
    content,
  }));

  return {
    title: inferredTitle,
    author: inferredAuthor,
    category: inferredCategory,
    totalPages,
    goals: inferredGoals,
    sections,
  };
}
