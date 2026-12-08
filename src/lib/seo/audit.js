import "server-only";
import { safeFetchHtml, FetchError } from "@/lib/seo/fetcher";
import { parseHtml } from "@/lib/seo/parser";
import { checkRobotsTxt, checkSitemap } from "@/lib/seo/checks/site-files";
import { findBrokenInternalLinks } from "@/lib/seo/checks/broken-links";
import { crawlSite } from "@/lib/seo/crawl";
import { buildSeoChecks } from "@/lib/seo/scoring";

export class AuditFetchError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "AuditFetchError";
    this.code = code;
  }
}

/**
 * Runs the real technical SEO crawl against a single URL: fetches the page,
 * parses it, probes robots.txt/sitemap.xml, samples internal links for
 * breakage, then scores everything. No field in the return value is invented.
 */
export async function runSeoAudit(targetUrl, options = {}) {
  const maxCrawlPages = options.maxCrawlPages ?? 1;

  let fetchResult;
  try {
    fetchResult = await safeFetchHtml(targetUrl);
  } catch (err) {
    if (err instanceof FetchError) {
      throw new AuditFetchError(err.message, err.code);
    }
    throw err;
  }

  if (fetchResult.statusCode >= 400) {
    throw new AuditFetchError(`Website responded with HTTP ${fetchResult.statusCode}`, "HTTP_ERROR");
  }

  const seo = parseHtml(fetchResult.html, fetchResult.finalUrl);
  const isHttps = new URL(fetchResult.finalUrl).protocol === "https:";

  const robotsTxt = await checkRobotsTxt(fetchResult.finalUrl);
  const sitemap = await checkSitemap(fetchResult.finalUrl, robotsTxt.sitemapUrls);
  const brokenLinks = await findBrokenInternalLinks(seo.links.internal);
  const siteWide = await crawlSite({
    seedUrl: fetchResult.finalUrl,
    seedSeo: seo,
    sitemapUrls: sitemap.urls,
    internalLinks: seo.links.internal,
    maxPages: maxCrawlPages,
  });

  const scored = buildSeoChecks({ seo, robotsTxt, sitemap, brokenLinks, siteWide, isHttps });

  return {
    finalUrl: fetchResult.finalUrl,
    redirectChain: fetchResult.redirectChain,
    statusCode: fetchResult.statusCode,
    seo,
    robotsTxt,
    sitemap,
    brokenLinks,
    siteWide,
    technicalScore: scored.score,
    checks: scored.checks,
    critical: scored.critical,
    warnings: scored.warnings,
    passed: scored.passed,
  };
}
