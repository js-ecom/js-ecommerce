import { embed } from "ai";
import { createGeminiProvider } from "./gemini-client.js";

export const GEMINI_EMBEDDING_DIMENSIONS = 768;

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
    model: google.textEmbeddingModel("text-embedding-004"),
    value: normalized,
  });

  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Received empty embedding vector from Gemini.");
  }

  return embedding;
}
