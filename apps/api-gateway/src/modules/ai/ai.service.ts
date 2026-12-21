import { Injectable } from '@nestjs/common';
import { generateText, Output } from 'ai';
import { openai } from '@ai-sdk/openai';
import { z } from 'zod';

@Injectable()
export class AiService {
  // 1. Auto-SEO Metadata Generator with Structured Output (Zod Schema)
  async generateSeoMetadata(productTitle: string, rawDescription: string) {
    const { output } = await generateText({
      model: openai('gpt-4o'),
      system: 'You are an expert e-commerce SEO specialist. Generate high-ranking search engine metadata.',
      prompt: `Product: ${productTitle}\nDescription: ${rawDescription}`,
      output: Output.object({
        schema: z.object({
          seoTitle: z.string().max(60).describe('Optimized title tag under 60 characters'),
          metaDescription: z.string().max(160).describe('Compelling meta description under 160 characters'),
          keywords: z.array(z.string()).describe('5-7 high-intent search keywords'),
        }),
      }),
    });

    return output;
  }

  // 2. AI Copywriter (Transforms rough features into persuasive product descriptions)
  async generateMarketingCopy(productTitle: string, bulletPoints: string[], tone: 'luxury' | 'urgent' | 'minimalist') {
    const { text } = await generateText({
      model: openai('gpt-4o'),
      system: `You are a world-class conversion copywriter. Write in a ${tone} tone of voice. Output clean Markdown.`,
      prompt: `Write a compelling product description and bullet features for "${productTitle}" based on these points:\n- ${bulletPoints.join('\n- ')}`,
    });

    return { copy: text };
  }

  // 3. Storefront Copilot / RAG Chat Assistant
  async chatWithCopilot(storeName: string, customerQuery: string, catalogContext?: string) {
    const { text } = await generateText({
      model: openai('gpt-4o'),
      system: `You are an AI shopping assistant for "${storeName}". Help customers find products, answer shipping questions, and recommend items based on the provided catalog context:\n\n${catalogContext || 'General e-commerce store.'}`,
      prompt: customerQuery,
    });

    return { response: text };
  }
}
