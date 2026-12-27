import { Injectable } from "@nestjs/common";
import {
  buildProductEmbeddingText,
  CatalogSearchMatch,
  generateCopilotReply,
  generateEmbeddingVector,
  generateMarketingCopy,
  generateSeoMetadata,
  toPgVectorLiteral,
} from "@jsecommerce/ai-engine";
import { PrismaService } from "../prisma/prisma.service";
import {
  CopilotChatDto,
  GenerateCopyDto,
  GenerateSeoDto,
  ReindexVectorsDto,
} from "./ai.dto";

@Injectable()
export class AiService {
  constructor(private readonly prisma: PrismaService) {}

  async generateSeo(dto: GenerateSeoDto) {
    return generateSeoMetadata(dto.title, dto.description, dto.storeName);
  }

  async generateCopy(dto: GenerateCopyDto) {
    const copy = await generateMarketingCopy(
      dto.title,
      dto.bulletPoints,
      dto.tone,
    );
    return { copy };
  }

  async semanticSearch(
    storeId: string,
    query: string,
    limit = 5,
  ): Promise<CatalogSearchMatch[]> {
    const queryVector = await generateEmbeddingVector(query);
    const vectorLiteral = toPgVectorLiteral(queryVector);

    const rows = await this.prisma.$queryRaw`
      SELECT
        id,
        title,
        description,
        price,
        1 - (embedding <=> ${vectorLiteral}::vector) AS similarity
      FROM "Product"
      WHERE "storeId" = ${storeId}
        AND embedding IS NOT NULL
      ORDER BY embedding <=> ${vectorLiteral}::vector ASC
      LIMIT ${limit}
    `;

    return rows as CatalogSearchMatch[];
  }

  async chatWithCopilot(dto: CopilotChatDto) {
    const matches = await this.semanticSearch(
      dto.storeId,
      dto.query,
      dto.limit,
    ).catch(() => [] as CatalogSearchMatch[]);

    const catalogContext = matches.length
      ? matches
          .map(
            (m) =>
              `- ${m.title} (${m.price}) [similarity=${Number(m.similarity).toFixed(2)}]: ${m.description ?? ""}`,
          )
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
    const products = await this.prisma.product.findMany({
      where: { storeId: dto.storeId },
      select: { id: true, title: true, description: true },
    });

    let indexed = 0;
    for (const product of products) {
      const text = buildProductEmbeddingText({
        title: product.title,
        description: product.description,
      });
      const embedding = await generateEmbeddingVector(text);
      const vectorLiteral = toPgVectorLiteral(embedding);

      await this.prisma.$executeRaw`
        UPDATE "Product"
        SET embedding = ${vectorLiteral}::vector
        WHERE id = ${product.id}
      `;
      indexed += 1;
    }

    return { storeId: dto.storeId, indexed };
  }
}
