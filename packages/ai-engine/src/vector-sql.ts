// packages/ai-engine/src/vector-sql.ts
export function toPgVectorLiteral(embedding: number[]): string {
  if (!Array.isArray(embedding) || embedding.length === 0) {
    throw new Error("Embedding array must be non-empty.");
  }
  const safeValues = embedding.map((n) => {
    if (!Number.isFinite(n)) {
      throw new Error("Embedding contains non-finite value.");
    }
    return n.toString();
  });
  return `[${safeValues.join(",")}]`;
}
