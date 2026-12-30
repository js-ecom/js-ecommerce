import { Injectable, InternalServerErrorException, Logger } from "@nestjs/common";
import {
  buildProductEmbeddingText,
  CatalogSearchMatch,
  generateCopilotReply,
  generateEmbeddingVector,
  generateMarketingCopy,
  generateSeoMetadata,
} from "@jsecommerce/ai-engine";
import { PrismaService } from "../prisma/prisma.service";
import {
  CopilotChatDto,
  GenerateCopyDto,
  GenerateSeoDto,
  ReindexVectorsDto,
} from "./ai.dto";

type ProductRecord = Record<string, unknown> & {
  id?: string;
  storeId?: string;
  title?: string;
  name?: string;
  description?: string | null;
  price?: number;
  stock?: number;
  embedding?: unknown;
};

function toNumberArray(value: unknown): number[] | null {
  if (!Array.isArray(value) || value.length === 0) return null;
  const nums = value.map((v) => Number(v));
  return nums.every((n) => Number.isFinite(n)) ? nums : null;
}

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

function lexicalScore(query: string, product: ProductRecord): number {
  const tokens = query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((t) => t.length >= 2);
  if (tokens.length === 0) return 0;
  const haystack = `${String(product.title ?? product.name ?? "")} ${String(product.description ?? "")}`.toLowerCase();
  let hits = 0;
  for (const t of tokens) {
    if (haystack.includes(t)) hits += 1;
  }
  return hits / tokens.length;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(private readonly prisma: PrismaService) {}

  async generateSeo(dto: GenerateSeoDto) {
    const input = [dto.title, dto.description, dto.storeName].filter(Boolean).join(" - ");
    return generateSeoMetadata(input);
  }

  async generateCopy(dto: GenerateCopyDto) {
    const bullets = Array.isArray(dto.bulletPoints) ? dto.bulletPoints.join("; ") : "";
    const input = [dto.title, bullets, dto.tone].filter(Boolean).join(" | ");
    return generateMarketingCopy(input);
  }

  async semanticSearch(
    storeId: string,
    query: string,
    limit = 5,
  ): Promise<CatalogSearchMatch[]> {
    const queryVector = await generateEmbeddingVector(query);
    const products = (await this.prisma.product.findMany({
      where: { storeId },
    })) as ProductRecord[];

    const scored = products.map((product) => {
      const emb = toNumberArray(product.embedding);
      const vecScore = emb && queryVector ? cosineSimilarity(queryVector, emb) : 0;
      const lexScore = lexicalScore(query, product);
      const similarity = emb ? Math.max(vecScore, lexScore * 0.5) : lexScore;

      return {
        id: String(product.id ?? ""),
        title: String(product.title ?? product.name ?? "Untitled Product"),
        description: product.description ? String(product.description) : null,
        price: Number(product.price ?? 0),
        stock: Number(product.stock ?? 0),
        similarity,
      } as CatalogSearchMatch;
    });

    return scored
      .filter((item) => item.similarity > 0 || products.length <= limit)
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, limit);
  }

  async chatWithCopilot(dto: CopilotChatDto) {
    const matches = await this.semanticSearch(
      dto.storeId,
      dto.query,
      dto.limit,
    ).catch(() => [] as CatalogSearchMatch[]);

    const stockById = new Map<string, number>();
    const products = (await this.prisma.product.findMany({
      where: { storeId: dto.storeId },
    })) as ProductRecord[];
    for (const p of products) {
      if (typeof p.id === "string") {
        stockById.set(p.id, Number(p.stock ?? 0));
      }
    }

    const catalogContext = matches.length
      ? matches
          .map((m) => {
            const stockVal = stockById.has(m.id) ? stockById.get(m.id) : "unknown";
            return `- ${m.title} (${m.price}, stock=${stockVal}) [similarity=${Number(m.similarity).toFixed(2)}]: ${m.description ?? ""}`;
          })
          .join("\n")
      : undefined;

    const response = await generateCopilotReply({
      storeName: dto.storeName,
      query: dto.query,
      catalogContext,
    });

    return { response, matches };
  }

  async reindexStoreVectors(dto: ReindexVectorsDto) {
    try {
      const products = (await this.prisma.product.findMany({
        where: { storeId: dto.storeId },
      })) as ProductRecord[];

      let indexed = 0;
      for (const product of products) {
        const text = buildProductEmbeddingText({
          title: String(product.title ?? product.name ?? ""),
          description: product.description ? String(product.description) : undefined,
        });
        const embedding = await generateEmbeddingVector(text);

        if (typeof product.id === "string" && product.id.length > 0) {
          await this.prisma.product.update({
            where: { id: product.id },
            data: { embedding, vectorIndexedAt: new Date().toISOString() },
          });
        }
        indexed += 1;
      }

      return { storeId: dto.storeId, indexed, total: products.length };
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error(
        `Failed to reindex vectors for store "${dto.storeId}": ${message}`,
        err instanceof Error ? err.stack : undefined,
      );
      throw new InternalServerErrorException(`Vector reindex failed: ${message}`);
    }
  }
}
