import { z } from 'zod';

export const CopyToneSchema = z.enum(['luxury', 'urgent', 'minimalist', 'technical']);
export type CopyTone = z.infer<typeof CopyToneSchema>;

export const SeoMetadataSchema = z.object({
  seoTitle: z.string().max(60),
  metaDescription: z.string().max(160),
  keywords: z.array(z.string()).min(3).max(10),
  jsonLdSummary: z.string().optional(),
});
export type SeoMetadata = z.infer<typeof SeoMetadataSchema>;

export interface CatalogSearchMatch {
  id: string;
  title: string;
  description: string | null;
  price: string | number;
  similarity: number;
}