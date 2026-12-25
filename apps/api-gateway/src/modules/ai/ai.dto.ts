import { z } from 'zod';
import { CopyToneSchema } from '@jsecommerce/ai-engine';

export const GenerateSeoDtoSchema = z.object({
  title: z.string().min(1),
  description: z.string().min(1),
  storeName: z.string().min(1).optional(),
});

export const GenerateCopyDtoSchema = z.object({
  title: z.string().min(1),
  bulletPoints: z.array(z.string().min(1)).min(1),
  tone: CopyToneSchema.default('minimalist'),
});

export const CopilotChatDtoSchema = z.object({
  storeId: z.string().min(1),
  storeName: z.string().min(1).default('JS Hardware Store'),
  query: z.string().min(1),
  limit: z.number().int().min(1).max(10).default(5),
});

export const ReindexVectorsDtoSchema = z.object({
  storeId: z.string().min(1),
});

export type GenerateSeoDto = z.infer<typeof GenerateSeoDtoSchema>;
export type GenerateCopyDto = z.infer<typeof GenerateCopyDtoSchema>;
export type CopilotChatDto = z.infer<typeof CopilotChatDtoSchema>;
export type ReindexVectorsDto = z.infer<typeof ReindexVectorsDtoSchema>;