import { embed } from 'ai';
import { openai } from '@ai-sdk/openai';

export const EMBEDDING_DIMENSIONS = 1536;

export function buildProductEmbeddingText(input: {
  title: string;
  description?: string | null;
  kind?: string;
  tags?: string[];
}): string {
  const parts = [
    `Title: ${input.title.trim()}`,
    input.kind ? `Kind: ${input.kind}` : null,
    input.description ? `Description: ${input.description.trim()}` : null,
    input.tags?.length ? `Tags: ${input.tags.join(', ')}` : null,
  ].filter(Boolean);

  return parts.join('\n');
}

export async function generateEmbeddingVector(text: string): Promise<number[]> {
  const normalized = text.trim();
  if (!normalized) {
    throw new Error('Cannot generate embedding for empty text.');
  }

  const { embedding } = await embed({
    model: openai.embedding('text-embedding-3-small'),
    value: normalized,
  });

  if (embedding.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Expected ${EMBEDDING_DIMENSIONS}-dim embedding, received ${embedding.length}.`,
    );
  }

  return embedding;
}