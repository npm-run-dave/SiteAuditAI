import "server-only";

const PSI_ENDPOINT = "https://www.googleapis.com/pagespeedonline/v5/runPagespeed";
const CATEGORIES = ["performance", "accessibility", "best-practices", "seo"];
const TIMEOUT_MS = 55_000; // PSI audits commonly take 20-45s server-side

export class PageSpeedError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "PageSpeedError";
    this.code = code;
  }
}

const CWV_THRESHOLDS = {
  lcp: { good: 2500, needsImprovement: 4000 },
  cls: { good: 0.1, needsImprovement: 0.25 },
  tbt: { good: 200, needsImprovement: 600 },
  fcp: { good: 1800, needsImprovement: 3000 },
  speedIndex: { good: 3400, needsImprovement: 5800 },
};

function rate(value, metric) {
  const t = CWV_THRESHOLDS[metric];
  if (value == null) return null;
  if (value <= t.good) return "good";
  if (value <= t.needsImprovement) return "needs-improvement";
  return "poor";
}

function pctScore(categories, key) {
  const score = categories?.[key]?.score;
  return score == null ? null : Math.round(score * 100);
}

function metricValue(audits, id) {
  const audit = audits?.[id];
  if (!audit) return null;
  return { value: audit.numericValue ?? null, display: audit.displayValue ?? null };
}

/**
 * Calls Google PageSpeed Insights for one device strategy and normalizes the
 * response into the fields this app's reports/AI prompt actually use.
 * Every number here is read straight from Google's response — nothing is
 * estimated or hardcoded.
 */
export async function runPageSpeed(targetUrl, strategy = "mobile") {
  const apiKey = process.env.GOOGLE_PAGESPEED_API_KEY;
  if (!apiKey) {
    throw new PageSpeedError("Google PageSpeed API key is not configured", "MISSING_API_KEY");
  }

  const params = new URLSearchParams({ url: targetUrl, strategy, key: apiKey });
  CATEGORIES.forEach((c) => params.append("category", c));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  let response;
  try {
    response = await fetch(`${PSI_ENDPOINT}?${params.toString()}`, {
      signal: controller.signal,
      cache: "no-store",
    });
  } catch (err) {
    if (err.name === "AbortError") {
      throw new PageSpeedError("PageSpeed Insights request timed out", "TIMEOUT");
    }
    throw new PageSpeedError(`PageSpeed Insights request failed: ${err.message}`, "NETWORK");
  } finally {
    clearTimeout(timeout);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = body?.error?.message || `PageSpeed Insights returned HTTP ${response.status}`;
    throw new PageSpeedError(message, response.status === 429 ? "RATE_LIMITED" : "API_ERROR");
  }

  const data = await response.json();
  const categories = data?.lighthouseResult?.categories;
  const audits = data?.lighthouseResult?.audits;

  const lcp = metricValue(audits, "largest-contentful-paint");
  const fcp = metricValue(audits, "first-contentful-paint");
  const cls = metricValue(audits, "cumulative-layout-shift");
  const tbt = metricValue(audits, "total-blocking-time");
  const speedIndex = metricValue(audits, "speed-index");

  const ratings = {
    lcp: rate(lcp?.value, "lcp"),
    cls: rate(cls?.value, "cls"),
    tbt: rate(tbt?.value, "tbt"),
    fcp: rate(fcp?.value, "fcp"),
    speedIndex: rate(speedIndex?.value, "speedIndex"),
  };

  const coreWebVitalsRatings = [ratings.lcp, ratings.cls, ratings.tbt].filter(Boolean);
  const coreWebVitalsAssessment = coreWebVitalsRatings.includes("poor")
    ? "poor"
    : coreWebVitalsRatings.includes("needs-improvement")
      ? "needs-improvement"
      : coreWebVitalsRatings.length > 0
        ? "good"
        : null;

  return {
    strategy,
    fetchedAt: new Date().toISOString(),
    scores: {
      performance: pctScore(categories, "performance"),
      accessibility: pctScore(categories, "accessibility"),
      bestPractices: pctScore(categories, "best-practices"),
      seo: pctScore(categories, "seo"),
    },
    metrics: { lcp, fcp, cls, tbt, speedIndex },
    ratings,
    coreWebVitalsAssessment,
    fieldData: data?.loadingExperience?.overall_category || null,
  };
}

/**
 * Runs mobile (always) and optionally desktop PSI audits in parallel.
 * Failures are captured per-device rather than failing the whole audit,
 * since PSI occasionally times out or rate-limits independently of the crawl.
 */
export async function runPageSpeedForDevices(targetUrl, devices) {
  const results = {};

  await Promise.all(
    devices.map(async (device) => {
      try {
        results[device] = await runPageSpeed(targetUrl, device);
      } catch (err) {
        results[device] = {
          strategy: device,
          error: err instanceof PageSpeedError ? err.message : "Unexpected PageSpeed error",
          code: err instanceof PageSpeedError ? err.code : "UNKNOWN",
        };
      }
    })
  );

  return results;
}
