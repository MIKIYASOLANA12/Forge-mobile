export type AIProviderName = "gemini" | "openrouter" | "groq";

export type AITaskType =
  | "BOOK_COMPANION"
  | "GENERATE_RECALL"
  | "STUDY_COACH"
  | "QUICK_CHECKIN";

export interface AIMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface AIGenerateTextOptions {
  taskType?: AITaskType;
  provider?: AIProviderName;
  prompt: string;
  systemPrompt?: string;
  messages?: AIMessage[];
  temperature?: number;
  maxTokens?: number;
  timeoutMs?: number;
}

export interface AIResponse {
  text: string;
  provider: AIProviderName;
  model: string;
  latencyMs?: number;
}
