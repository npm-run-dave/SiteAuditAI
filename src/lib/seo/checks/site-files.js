import { safeFetchText } from "@/lib/seo/fetcher";

export async function checkRobotsTxt(baseUrl) {
  const robotsUrl = new URL("/robots.txt", baseUrl).toString();
  const result = await safeFetchText(robotsUrl, { timeoutMs: 8000 });

  if (!result || result.statusCode >= 400) {
    return { exists: false, url: robotsUrl, disallowsAll: false, sitemapUrls: [] };
  }

  const body = result.html || "";
  const disallowsAll = /user-agent:\s*\*[\s\S]*?disallow:\s*\/\s*(\n|$)/i.test(body);
  const sitemapUrls = [...body.matchAll(/sitemap:\s*(\S+)/gi)].map((m) => m[1]);

  return { exists: true, url: robotsUrl, disallowsAll, sitemapUrls };
}

export async function checkSitemap(baseUrl, sitemapHints = []) {
  const candidates = [...new Set([...sitemapHints, new URL("/sitemap.xml", baseUrl).toString()])];

  for (const candidate of candidates) {
    const result = await safeFetchText(candidate, { timeoutMs: 8000 });
    if (result && result.statusCode < 400) {
      const urls = [...result.html.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1]);
      return { exists: true, url: candidate, urlCount: urls.length, urls };
    }
  }

  return { exists: false, url: candidates[0], urlCount: 0, urls: [] };
}
