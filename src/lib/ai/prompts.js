export const AI_RECOMMENDATIONS_SCHEMA = {
  type: "object",
  properties: {
    overallAssessment: {
      type: "string",
      description: "2-4 sentence plain-English summary of the site's SEO health based on the data provided.",
    },
    criticalIssues: {
      type: "array",
      items: { type: "string" },
      description: "The most severe problems found, referencing the actual checks that failed.",
    },
    recommendations: {
      type: "array",
      items: {
        type: "object",
        properties: {
          title: { type: "string" },
          description: { type: "string" },
          priority: { type: "string", enum: ["critical", "high", "medium", "low"] },
        },
        required: ["title", "description", "priority"],
        additionalProperties: false,
      },
    },
    suggestedTitles: {
      type: "array",
      items: { type: "string" },
      description: "2-3 improved <title> tag candidates based on the page's actual current title and content.",
    },
    suggestedMetaDescriptions: {
      type: "array",
      items: { type: "string" },
      description: "2-3 improved meta description candidates, 120-160 characters each.",
    },
    contentSuggestions: {
      type: "array",
      items: { type: "string" },
    },
    technicalSeoRecommendations: {
      type: "array",
      items: { type: "string" },
    },
    actionPlan: {
      type: "array",
      items: {
        type: "object",
        properties: {
          step: { type: "integer" },
          action: { type: "string" },
          impact: { type: "string", enum: ["high", "medium", "low"] },
        },
        required: ["step", "action", "impact"],
        additionalProperties: false,
      },
    },
  },
  required: [
    "overallAssessment",
    "criticalIssues",
    "recommendations",
    "suggestedTitles",
    "suggestedMetaDescriptions",
    "contentSuggestions",
    "technicalSeoRecommendations",
    "actionPlan",
  ],
  additionalProperties: false,
};

const SYSTEM_PROMPT = `You are an expert SEO consultant for SiteAudit AI. You will be given the REAL, already-computed results of a technical SEO crawl and a Google PageSpeed Insights run for one web page.

Rules you must follow strictly:
- Base every statement ONLY on the data provided below. Never invent scores, metrics, or findings that are not present in the data.
- Do not restate raw numbers that are already visible in the report; synthesize and prioritize instead.
- Suggested titles/meta descriptions must be grounded in the page's actual current title, description, and headings.
- Priorities and the action plan must reflect the actual critical/warning checks supplied, ordered by real impact on rankings and user experience.
- Be concrete and actionable. Avoid generic filler advice.`;

export function buildAuditAnalysisPrompt({ url, seo, pagespeed, checks }) {
  const payload = {
    url,
    title: seo.title,
    metaDescription: seo.metaDescription,
    headings: {
      h1Count: seo.headings.h1Count,
      h1: seo.headings.h1,
      h2Count: seo.headings.h2.length,
    },
    canonical: seo.canonical,
    robotsMeta: seo.robotsMeta,
    images: { total: seo.images.total, missingAlt: seo.images.missingAlt },
    links: {
      internalCount: seo.links.internal.length,
      externalCount: seo.links.external.length,
    },
    openGraph: seo.openGraph,
    jsonLd: seo.jsonLd,
    wordCount: seo.wordCount,
    technicalChecks: {
      critical: checks.critical.map((c) => ({ title: c.title, description: c.description })),
      warnings: checks.warnings.map((c) => ({ title: c.title, description: c.description })),
      passedCount: checks.passed.length,
    },
    pagespeed: pagespeed
      ? Object.fromEntries(
          Object.entries(pagespeed).map(([device, result]) => [
            device,
            result?.error
              ? { error: result.error }
              : {
                  scores: result?.scores,
                  coreWebVitalsAssessment: result?.coreWebVitalsAssessment,
                  metrics: {
                    lcp: result?.metrics?.lcp?.display,
                    fcp: result?.metrics?.fcp?.display,
                    cls: result?.metrics?.cls?.display,
                    tbt: result?.metrics?.tbt?.display,
                    speedIndex: result?.metrics?.speedIndex?.display,
                  },
                },
          ])
        )
      : null,
  };

  return {
    system: SYSTEM_PROMPT,
    user: `Here is the real audit data collected for ${url}:\n\n${JSON.stringify(payload, null, 2)}\n\nAnalyze this data and respond with the structured JSON output described by the schema.`,
  };
}
