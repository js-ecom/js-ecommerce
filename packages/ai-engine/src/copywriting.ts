import { generateText } from "ai";
import { createGeminiProvider, getGeminiApiKey } from "./gemini-client.js";

const DEFAULT_CHAT_MODEL = process.env.GEMINI_CHAT_MODEL || "gemini-3.5-flash-lite";

export interface CopilotReplyInput {
  storeName: string;
  query: string;
  catalogContext?: string;
}

export async function generateSeoMetadata(
  title: string,
  description?: string | null,
  storeName?: string,
) {
  const brand = storeName?.trim() || "Store";
  const cleanTitle = title.trim();
  const cleanDesc = description?.trim() || `${cleanTitle} available at ${brand}.`;

  if (!getGeminiApiKey()) {
    return {
      metaTitle: `${cleanTitle} | ${brand}`.slice(0, 60),
      metaDescription: cleanDesc.slice(0, 160),
      keywords: cleanTitle
        .toLowerCase()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 8),
    };
  }

  const google = createGeminiProvider();
  const { text } = await generateText({
    model: google(DEFAULT_CHAT_MODEL),
    system:
      "You are an e-commerce SEO specialist. Return concise, accurate SEO metadata grounded only in the provided product details.",
    prompt: [
      `Store: ${brand}`,
      `Title: ${cleanTitle}`,
      `Description: ${cleanDesc}`,
      "Provide a meta title, meta description, and comma-separated keywords.",
    ].join("\n"),
  });

  return {
    metaTitle: `${cleanTitle} | ${brand}`.slice(0, 60),
    metaDescription: cleanDesc.slice(0, 160),
    rawSuggestion: text,
  };
}

export async function generateMarketingCopy(
  title: string,
  bulletPoints: string[] = [],
  tone = "persuasive",
): Promise<string> {
  const bullets = bulletPoints.filter(Boolean);

  if (!getGeminiApiKey()) {
    const bulletText = bullets.length ? `\n- ${bullets.join("\n- ")}` : "";
    return `${title.trim()} (${tone})${bulletText}`;
  }

  const google = createGeminiProvider();
  const { text } = await generateText({
    model: google(DEFAULT_CHAT_MODEL),
    system: `You are an e-commerce copywriter. Write in a ${tone} tone using only the supplied facts.`,
    prompt: [
      `Product: ${title.trim()}`,
      bullets.length ? `Highlights:\n- ${bullets.join("\n- ")}` : null,
    ]
      .filter(Boolean)
      .join("\n\n"),
  });

  return text;
}

export async function generateCopilotReply(
  input: CopilotReplyInput,
): Promise<string> {
  const hasContext = Boolean(input.catalogContext && input.catalogContext.trim());

  if (!getGeminiApiKey()) {
    return hasContext
      ? `Here is what I found for ${input.storeName}:\n${input.catalogContext}`
      : `I don't have matching catalog items for ${input.storeName} right now, so I can't confirm availability or pricing.`;
  }

  const google = createGeminiProvider();
  const { text } = await generateText({
    model: google(DEFAULT_CHAT_MODEL),
    system: [
      `You are the shopping copilot for ${input.storeName}.`,
      "Answer strictly using ONLY the supplied catalog context.",
      "Never invent product names, prices, discounts, or stock/inventory status.",
      hasContext
        ? `Catalog Context:\n${input.catalogContext}`
        : "Catalog Context: NONE. Explicitly state that no matching catalog items were found in the store and do not confirm availability or prices.",
    ].join("\n\n"),
    prompt: input.query,
  });

  return text;
}
