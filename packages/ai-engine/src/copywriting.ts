import { generateObject, generateText } from 'ai';
import { openai } from '@ai-sdk/openai';
import { CopyTone, SeoMetadata, SeoMetadataSchema } from './types';

export async function generateSeoMetadata(
  productTitle: string,
  rawDescription: string,
  storeName = 'JS Hardware Store',
): Promise<SeoMetadata> {
  const { object } = await generateObject({
    model: openai('gpt-4o-mini'),
    schema: SeoMetadataSchema,
    system: [
      'You are an e-commerce SEO specialist.',
      'Keep seoTitle <= 60 chars and metaDescription <= 160 chars.',
      'Do not invent certifications, prices, or legal claims not present in the input.',
    ].join(' '),
    prompt: `Store: ${storeName}\nProduct: ${productTitle}\nDescription: ${rawDescription}`,
  });

  return object;
}

export async function generateMarketingCopy(
  productTitle: string,
  bulletPoints: string[],
  tone: CopyTone,
): Promise<string> {
  const formattedBullets = bulletPoints.map((b) => `- ${b}`).join('\n');
  const { text } = await generateText({
    model: openai('gpt-4o-mini'),
    system: `You are a conversion copywriter. Write concise Markdown copy in a ${tone} tone.`,
    prompt: `Product: ${productTitle}\nHighlights:\n${formattedBullets}`,
  });

  return text;
}

export async function generateCopilotReply(input: {
  storeName: string;
  query: string;
  catalogContext?: string;
}): Promise<string> {
  const { text } = await generateText({
    model: openai('gpt-4o-mini'),
    system: [
      `You are the shopping copilot for ${input.storeName}.`,
      'Answer concisely using only the supplied catalog context and checkout facts.',
      'If inventory, shipping, or payment status is unknown, state that clearly.',
      input.catalogContext ? `Catalog Context:\n${input.catalogContext}` : '',
    ]
      .filter(Boolean)
      .join('\n\n'),
    prompt: input.query,
  });

  return text;
}