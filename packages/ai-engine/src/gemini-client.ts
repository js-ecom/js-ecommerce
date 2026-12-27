import { createGoogleGenerativeAI } from "@ai-sdk/google";

export function getGeminiApiKey(): string | undefined {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY;
}

export function createGeminiProvider() {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "Missing GEMINI_API_KEY (or GOOGLE_GENERATIVE_AI_API_KEY) in environment.",
    );
  }
  return createGoogleGenerativeAI({ apiKey });
}
