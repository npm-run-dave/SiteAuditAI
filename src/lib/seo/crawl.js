import "server-only";
import { safeFetchHtml, FetchError } from "@/lib/seo/fetcher";
import { parseHtml } from "@/lib/seo/parser";

const CONCURRENCY = 5;
const TIME_BUDGET_MS = 45_000;
const FETCH_TIMEOUT_MS = 8000;

function normalizeKey(text) {
  return text.trim().toLowerCase().replace(/\s+/g, " ");
}

function stripTrailingSlash(url) {
  return url.replace(/\/$/, "");
}

function pickCrawlCandidates({ seedUrl, sitemapUrls, internalLinks, limit }) {
  const seedHost = new URL(seedUrl).hostname;
  const seen = new Set([stripTrailingSlash(seedUrl)]);
  const pool = [];

  const addCandidate = (rawUrl) => {
    let parsed;
    try {
      parsed = new URL(rawUrl);
    } catch {
      return;
    }
    if (parsed.hostname !== seedHost) return;
    const key = stripTrailingSlash(parsed.toString());
    if (seen.has(key)) return;
    seen.add(key);
    pool.push(parsed.toString());
  };

  // Sitemap URLs are preferred — they're a more representative sample of the
  // site than whatever happens to be linked from the homepage.
  for (const url of sitemapUrls) addCandidate(url);
  for (const link of internalLinks) addCandidate(link.url);

  return { candidates: pool.slice(0, limit), truncated: pool.length > limit };
}

function groupDuplicates(pages, getValue) {
  const groups = new Map();
  for (const page of pages) {
    const value = (getValue(page) || "").trim();
    if (!value) continue;
    const key = normalizeKey(value);
    if (!groups.has(key)) groups.set(key, { value, urls: [] });
    groups.get(key).urls.push(page.url);
  }
  return [...groups.values()].filter((g) => g.urls.length > 1);
}

/**
 * Crawls a bounded number of additional same-site pages beyond the already-
 * audited seed page, to catch issues that only show up across multiple
 * pages: duplicate titles/meta descriptions and multi-hop redirect chains.
 * Every entry comes from a real fetched page — nothing here is invented.
 * Returns null when the plan doesn't allow crawling beyond the seed page.
 */
export async function crawlSite({ seedUrl, seedSeo, sitemapUrls, internalLinks, maxPages }) {
  if (maxPages <= 1) return null;

  const { candidates, truncated: truncatedByPoolSize } = pickCrawlCandidates({
    seedUrl,
    sitemapUrls,
    internalLinks,
    limit: maxPages - 1, // the seed page already counts as page 1
  });

  const pages = [{ url: seedUrl, title: seedSeo.title.text, metaDescription: seedSeo.metaDescription.text }];
  const brokenPages = [];
  const redirectChains = [];

  const startedAt = Date.now();
  let truncatedByTime = false;

  for (let i = 0; i < candidates.length; i += CONCURRENCY) {
    if (Date.now() - startedAt > TIME_BUDGET_MS) {
      truncatedByTime = true;
      break;
    }

    const batch = candidates.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (url) => {
        try {
          const fetched = await safeFetchHtml(url, { timeoutMs: FETCH_TIMEOUT_MS });
          return { url, fetched };
        } catch (err) {
          return { url, error: err instanceof FetchError ? err : new FetchError(err.message, "NETWORK") };
        }
      })
    );

    for (const result of results) {
      if (result.error) {
        brokenPages.push({ url: result.url, status: null, reason: result.error.code || "ERROR" });
        continue;
      }

      const { fetched } = result;
      if (fetched.statusCode >= 400) {
        brokenPages.push({ url: result.url, status: fetched.statusCode, reason: null });
        continue;
      }

      // A single redirect (http->https, trailing slash) is normal; 2+ hops
      // is the pattern that actually costs crawl budget and link equity.
      if (fetched.redirectChain.length > 2) {
        redirectChains.push({ startUrl: result.url, hops: fetched.redirectChain, finalUrl: fetched.finalUrl });
      }

      const pageSeo = parseHtml(fetched.html, fetched.finalUrl);
      pages.push({ url: fetched.finalUrl, title: pageSeo.title.text, metaDescription: pageSeo.metaDescription.text });
    }
  }

  return {
    pagesCrawled: pages.length,
    pagesRequested: maxPages,
    truncated: truncatedByPoolSize || truncatedByTime,
    brokenPages,
    redirectChains,
    duplicateTitles: groupDuplicates(pages, (p) => p.title),
    duplicateMetaDescriptions: groupDuplicates(pages, (p) => p.metaDescription),
  };
}
