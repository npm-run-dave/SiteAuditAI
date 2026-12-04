import * as cheerio from "cheerio";

const MAX_LINKS_TRACKED = 200;
const MAX_IMAGES_TRACKED = 200;

function absoluteUrl(href, baseUrl) {
  try {
    return new URL(href, baseUrl).toString();
  } catch {
    return null;
  }
}

function textOf($el) {
  return $el.text().replace(/\s+/g, " ").trim();
}

function parseHeadings($) {
  const headings = { h1: [], h2: [], h3: [], h4: [], h5: [], h6: [] };
  for (const level of Object.keys(headings)) {
    $(level).each((_, el) => {
      const text = textOf($(el));
      if (text) headings[level].push(text);
    });
  }
  return headings;
}

function parseImages($, baseUrl) {
  const all = $("img").toArray();
  let missingAlt = 0;
  const list = [];

  for (const el of all) {
    const $el = $(el);
    const alt = $el.attr("alt");
    const src = $el.attr("src") || $el.attr("data-src") || "";
    const hasAlt = typeof alt === "string" && alt.trim().length > 0;
    if (!hasAlt) missingAlt += 1;
    if (list.length < MAX_IMAGES_TRACKED) {
      list.push({ src: absoluteUrl(src, baseUrl) || src, alt: alt ?? null, hasAlt });
    }
  }

  return { total: all.length, missingAlt, list };
}

function parseLinks($, baseUrl) {
  const pageHost = new URL(baseUrl).hostname;
  const internal = [];
  const external = [];
  let nofollowCount = 0;
  const seen = new Set();

  $("a[href]").each((_, el) => {
    const $el = $(el);
    const href = $el.attr("href");
    if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
      return;
    }

    const abs = absoluteUrl(href, baseUrl);
    if (!abs) return;
    if (seen.has(abs)) return;
    seen.add(abs);

    const rel = ($el.attr("rel") || "").toLowerCase();
    const isNofollow = rel.includes("nofollow");
    if (isNofollow) nofollowCount += 1;

    let host;
    try {
      host = new URL(abs).hostname;
    } catch {
      return;
    }

    const entry = { url: abs, text: textOf($el).slice(0, 140), nofollow: isNofollow };

    if (host === pageHost) {
      if (internal.length < MAX_LINKS_TRACKED) internal.push(entry);
    } else if (external.length < MAX_LINKS_TRACKED) {
      external.push(entry);
    }
  });

  return { internal, external, nofollowCount };
}

function parseOpenGraph($) {
  const get = (prop) => $(`meta[property="og:${prop}"]`).attr("content") || null;
  const title = get("title");
  const description = get("description");
  const image = get("image");
  const type = get("type");
  const url = get("url");
  const siteName = get("site_name");

  return {
    present: Boolean(title || description || image),
    title,
    description,
    image,
    type,
    url,
    siteName,
  };
}

function parseTwitterCard($) {
  const get = (name) => $(`meta[name="twitter:${name}"]`).attr("content") || null;
  return {
    card: get("card"),
    title: get("title"),
    description: get("description"),
    image: get("image"),
  };
}

function parseJsonLd($) {
  const blocks = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    const raw = $(el).contents().text();
    try {
      const parsed = JSON.parse(raw);
      blocks.push(parsed);
    } catch {
      blocks.push({ __parseError: true });
    }
  });

  const types = new Set();
  for (const block of blocks) {
    const items = Array.isArray(block) ? block : [block];
    for (const item of items) {
      if (item && typeof item === "object" && item["@type"]) {
        const t = item["@type"];
        (Array.isArray(t) ? t : [t]).forEach((v) => types.add(v));
      }
    }
  }

  return {
    present: blocks.length > 0,
    count: blocks.length,
    types: [...types],
    hasParseErrors: blocks.some((b) => b && b.__parseError),
  };
}

export function parseHtml(html, finalUrl) {
  const $ = cheerio.load(html);

  const title = textOf($("title").first());
  const metaDescription = $('meta[name="description"]').attr("content")?.trim() || "";
  const canonicalHref = $('link[rel="canonical"]').attr("href") || null;
  const canonicalAbsolute = canonicalHref ? absoluteUrl(canonicalHref, finalUrl) : null;

  const robotsContent = ($('meta[name="robots"]').attr("content") || "").toLowerCase();
  const metaCharset = $("meta[charset]").attr("charset") || $('meta[http-equiv="Content-Type"]').attr("content") || null;
  const viewport = $('meta[name="viewport"]').attr("content") || null;
  const lang = $("html").attr("lang") || null;

  const headings = parseHeadings($);
  const images = parseImages($, finalUrl);
  const links = parseLinks($, finalUrl);
  const openGraph = parseOpenGraph($);
  const twitterCard = parseTwitterCard($);
  const jsonLd = parseJsonLd($);

  const bodyText = textOf($("body"));
  const wordCount = bodyText ? bodyText.split(/\s+/).filter(Boolean).length : 0;

  return {
    url: finalUrl,
    title: { text: title, length: title.length },
    metaDescription: { text: metaDescription, length: metaDescription.length },
    canonical: {
      href: canonicalAbsolute,
      isSelfReferencing: canonicalAbsolute ? canonicalAbsolute.replace(/\/$/, "") === finalUrl.replace(/\/$/, "") : false,
    },
    robotsMeta: {
      content: robotsContent || null,
      noindex: robotsContent.includes("noindex"),
      nofollow: robotsContent.includes("nofollow"),
    },
    metaCharset,
    viewport,
    lang,
    headings: {
      ...headings,
      h1Count: headings.h1.length,
    },
    images,
    links,
    openGraph,
    twitterCard,
    jsonLd,
    wordCount,
    htmlSizeBytes: Buffer.byteLength(html, "utf-8"),
  };
}
