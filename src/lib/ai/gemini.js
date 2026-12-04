import "server-only";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { AI_RECOMMENDATIONS_SCHEMA, buildAuditAnalysisPrompt } from "./prompts";

// "-latest" aliases track Google's current model lineup, so this default
// doesn't go stale when a dated snapshot (e.g. gemini-2.5-flash) is retired.
// Free-tier API keys get zero quota on "-pro" tier models — keep this on
// the flash-lite tier unless the deployment has a paid Gemini plan.
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";

export class AiRecommendationError extends Error {
  constructor(message) {
    super(message);
    this.name = "AiRecommendationError";
  }
}

let client = null;
function getClient() {
  if (!client) {
    if (!process.env.GEMINI_API_KEY) {
      throw new AiRecommendationError("Gemini API key is not configured");
    }
    client = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
  }
  return client;
}

function stripCodeFence(text) {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenced ? fenced[1] : trimmed;
}

const RETRYABLE_STATUSES = new Set([429, 503]);
const RETRY_DELAYS_MS = [1000, 2500];

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Gemini occasionally returns a transient 503 ("high demand") or 429 (rate
// limit) that clears up within seconds. Retrying here protects the user's
// monthly audit quota from being spent on a report with no AI section just
// because Google's API had a momentary blip.
async function generateContentWithRetry(model, prompt) {
  let lastErr;
  for (let attempt = 0; attempt <= RETRY_DELAYS_MS.length; attempt++) {
    try {
      return await model.generateContent(prompt);
    } catch (err) {
      lastErr = err;
      const retryable = RETRYABLE_STATUSES.has(err?.status);
      if (!retryable || attempt === RETRY_DELAYS_MS.length) break;
      await sleep(RETRY_DELAYS_MS[attempt]);
    }
  }
  throw lastErr;
}

/**
 * Asks Gemini to analyze the REAL audit + PageSpeed results already computed
 * by the crawl/scoring engine and produce a prioritized recommendations
 * report. Gemini never generates scores — it only reasons over scores and
 * findings that were already measured.
 */
export async function generateAiRecommendations({ url, seo, pagespeed, checks }) {
  const genAI = getClient();
  const { system, user } = buildAuditAnalysisPrompt({ url, seo, pagespeed, checks });

  const model = genAI.getGenerativeModel({
    model: MODEL,
    systemInstruction: system,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.3,
    },
  });

  const schemaReminder = `Respond with ONLY a single JSON object matching this exact shape (no markdown fences, no commentary):\n${JSON.stringify(
    AI_RECOMMENDATIONS_SCHEMA,
    null,
    2
  )}`;

  let result;
  try {
    result = await generateContentWithRetry(model, `${user}\n\n${schemaReminder}`);
  } catch (err) {
    const message =
      err?.status === 503
        ? "Gemini is temporarily overloaded. Please re-run the audit in a moment."
        : err?.status === 429
          ? "Gemini rate limit reached. Please re-run the audit in a moment."
          : err.message || "Gemini request failed";
    throw new AiRecommendationError(message);
  }

  const response = result.response;
  const blockReason = response?.promptFeedback?.blockReason;
  if (blockReason) {
    throw new AiRecommendationError(`AI analysis was declined for this content (${blockReason})`);
  }

  const text = response?.text();
  if (!text) {
    throw new AiRecommendationError("AI analysis returned no content");
  }

  try {
    return JSON.parse(stripCodeFence(text));
  } catch {
    throw new AiRecommendationError("AI analysis returned malformed output");
  }
}
