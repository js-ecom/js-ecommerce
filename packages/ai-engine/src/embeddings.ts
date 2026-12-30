import { embed } from "ai";
import { createGeminiProvider } from "./gemini-client.js";

export const GEMINI_EMBEDDING_DIMENSIONS = 1536;
export const DEFAULT_EMBEDDING_MODEL = "gemini-embedding-001";

export function buildProductEmbeddingText(input: {
  title: string;
  description?: string | null;
  kind?: string;
  tags?: string[];
}): string {
  return [
    `Title: ${input.title.trim()}`,
    input.kind ? `Kind: ${input.kind}` : null,
    input.description ? `Description: ${input.description.trim()}` : null,
    input.tags?.length ? `Tags: ${input.tags.join(", ")}` : null,
  ]
    .filter(Boolean)
    .join("\n");
}

export async function generateEmbeddingVector(text: string): Promise<number[]> {
  const normalized = text.trim();
  if (!normalized) {
    throw new Error("Cannot generate embedding for empty text.");
  }

  const google = createGeminiProvider();
  const { embedding } = await embed({
    model: google.textEmbeddingModel(DEFAULT_EMBEDDING_MODEL),
    value: normalized,
  });

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Received empty embedding vector from Gemini.");
  }

  return embedding.length > GEMINI_EMBEDDING_DIMENSIONS
    ? embedding.slice(0, GEMINI_EMBEDDING_DIMENSIONS)
    : embedding;
}
