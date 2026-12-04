import { checkUrlStatus } from "@/lib/seo/fetcher";

const MAX_LINKS_TO_CHECK = 15;
const CONCURRENCY = 5;

/**
 * Samples up to MAX_LINKS_TO_CHECK internal links and checks reachability.
 * Bounded in both count and concurrency to keep audit execution time predictable.
 */
export async function findBrokenInternalLinks(internalLinks) {
  const sample = internalLinks.slice(0, MAX_LINKS_TO_CHECK);
  const broken = [];

  for (let i = 0; i < sample.length; i += CONCURRENCY) {
    const batch = sample.slice(i, i + CONCURRENCY);
    const results = await Promise.all(
      batch.map(async (link) => ({ link, result: await checkUrlStatus(link.url) }))
    );

    for (const { link, result } of results) {
      if (!result.ok) {
        broken.push({ url: link.url, text: link.text, status: result.status, reason: result.reason });
      }
    }
  }

  return { checked: sample.length, broken };
}
