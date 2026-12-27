import { generateObject, generateText } from "ai";
import { createGeminiProvider, getGeminiApiKey } from "./gemini-client.js";
import { CopyTone, SeoMetadata, SeoMetadataSchema } from "./types.js";

const DEFAULT_CHAT_MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

export async function generateSeoMetadata(
  productTitle: string,
  rawDescription: string,
  storeName = "JS Ecommerce",
): Promise<SeoMetadata> {
  if (!getGeminiApiKey()) {
    const cleanTitle = `${productTitle} | ${storeName}`.slice(0, 60);
    const cleanDesc = rawDescription.trim().slice(0, 160);
    return {
      seoTitle: cleanTitle,
      metaDescription: cleanDesc,
      keywords: [
        storeName.toLowerCase(),
        productTitle.toLowerCase(),
        "storefront",
      ],
    };
  }

  const google = createGeminiProvider();
  const { object } = await generateObject({
    model: google(DEFAULT_CHAT_MODEL),
    schema: SeoMetadataSchema,
    system: [
      "You are an e-commerce SEO specialist.",
      "Keep seoTitle <= 60 chars and metaDescription <= 160 chars.",
      "Do not invent certifications, prices, or legal claims not present in the input.",
    ].join(" "),
    prompt: `Store: ${storeName}\nProduct: ${productTitle}\nDescription: ${rawDescription}`,
  });

  return object;
}

export async function generateMarketingCopy(
  productTitle: string,
  bulletPoints: string[],
  tone: CopyTone,
): Promise<string> {
  const formattedBullets = bulletPoints.map((b) => `- ${b}`).join("\n");

  if (!getGeminiApiKey()) {
    return `### ${productTitle}\n\n${formattedBullets}`;
  }

  const google = createGeminiProvider();
  const { text } = await generateText({
    model: google(DEFAULT_CHAT_MODEL),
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
  if (!getGeminiApiKey()) {
    return input.catalogContext
      ? `Here is what I found for ${input.storeName}:\n${input.catalogContext}`
      : `I can help with ${input.storeName} products once catalog context is available.`;
  }

  const google = createGeminiProvider();
  const { text } = await generateText({
    model: google(DEFAULT_CHAT_MODEL),
    system: [
      `You are the shopping copilot for ${input.storeName}.`,
      "Answer concisely using only the supplied catalog context and checkout facts.",
      "If inventory, shipping, or payment status is unknown, state that clearly.",
      input.catalogContext ? `Catalog Context:\n${input.catalogContext}` : "",
    ]
      .filter(Boolean)
      .join("\n\n"),
    prompt: input.query,
  });

  return text;
}
