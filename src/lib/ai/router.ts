import { GoogleGenAI } from "@google/genai";
import type { AIProviderName, AIGenerateTextOptions, AIResponse, AITaskType } from "./types";

const TASK_PROVIDER_MAP: Record<AITaskType, AIProviderName[]> = {
  BOOK_COMPANION: ["openrouter", "gemini", "groq"],
  GENERATE_RECALL: ["openrouter", "gemini", "groq"],
  STUDY_COACH: ["gemini", "openrouter", "groq"],
  QUICK_CHECKIN: ["groq", "openrouter", "gemini"],
};

function isConfigured(provider: AIProviderName): boolean {
  if (provider === "gemini") return Boolean(process.env.GEMINI_API_KEY?.trim());
  if (provider === "openrouter") return Boolean(process.env.OPENROUTER_API_KEY?.trim());
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

export function getConfiguredProviders(): AIProviderName[] {
  return (["openrouter", "gemini", "groq"] as AIProviderName[]).filter(isConfigured);
}

async function callGemini(options: AIGenerateTextOptions): Promise<AIResponse> {
  const start = Date.now();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) throw new Error("GEMINI_API_KEY missing");

  const model = process.env.GEMINI_DEFAULT_MODEL || "gemini-2.5-flash";
  const client = new GoogleGenAI({ apiKey });

  const contents = options.messages?.length
    ? options.messages
        .filter((m) => m.role !== "system")
        .map((m) => ({
          role: m.role === "assistant" ? "model" : "user",
          parts: [{ text: m.content }],
        }))
    : [{ role: "user", parts: [{ text: options.prompt }] }];

  const response = await client.models.generateContent({
    model,
    contents,
    config: {
      systemInstruction: options.systemPrompt,
      temperature: options.temperature ?? 0.5,
      maxOutputTokens: options.maxTokens ?? 1200,
    },
  });

  return {
    text: response.text?.trim() || "",
    provider: "gemini",
    model,
    latencyMs: Date.now() - start,
  };
}

async function callOpenAICompatible(
  provider: "openrouter" | "groq",
  options: AIGenerateTextOptions
): Promise<AIResponse> {
  const start = Date.now();
  const apiKey =
    provider === "openrouter"
      ? process.env.OPENROUTER_API_KEY?.trim()
      : process.env.GROQ_API_KEY?.trim();

  if (!apiKey) throw new Error(`${provider.toUpperCase()} API key missing`);

  const baseUrl =
    provider === "openrouter"
      ? "https://openrouter.ai/api/v1"
      : "https://api.groq.com/openai/v1";

  const model =
    provider === "openrouter"
      ? process.env.OPENROUTER_DEFAULT_MODEL || "meta-llama/llama-3.3-70b-instruct"
      : process.env.GROQ_DEFAULT_MODEL || "llama-3.3-70b-versatile";

  const messages: Array<{ role: string; content: string }> = [];
  if (options.systemPrompt) {
    messages.push({ role: "system", content: options.systemPrompt });
  }
  if (options.messages?.length) {
    for (const msg of options.messages) {
      messages.push({ role: msg.role, content: msg.content });
    }
  } else {
    messages.push({ role: "user", content: options.prompt });
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? 25000);

  try {
    const res = await fetch(`${baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        ...(provider === "openrouter"
          ? {
              "HTTP-Referer": process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
              "X-Title": "Forge Mobile",
            }
          : {}),
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: options.temperature ?? 0.5,
        max_tokens: options.maxTokens ?? 1200,
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`${provider} HTTP ${res.status}`);
    }

    const data = await res.json();
    const text = data.choices?.[0]?.message?.content?.trim() || "";
    return {
      text,
      provider,
      model: data.model || model,
      latencyMs: Date.now() - start,
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function generateAIText(options: AIGenerateTextOptions): Promise<AIResponse> {
  const order = options.provider
    ? [options.provider, ...TASK_PROVIDER_MAP[options.taskType ?? "BOOK_COMPANION"]]
    : TASK_PROVIDER_MAP[options.taskType ?? "BOOK_COMPANION"];

  const uniqueChain = Array.from(new Set(order)).filter(isConfigured);

  if (uniqueChain.length === 0) {
    throw new Error("No AI provider API keys configured.");
  }

  let lastError: unknown = null;
  for (const provider of uniqueChain) {
    try {
      if (provider === "gemini") return await callGemini(options);
      return await callOpenAICompatible(provider, options);
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("All AI providers failed.");
}
