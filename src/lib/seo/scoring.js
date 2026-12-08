const CRITICAL_PENALTY = 15;
const WARNING_PENALTY = 5;

function check(id, title, category, status, description) {
  return { id, title, category, status, description };
}

/**
 * Builds the full list of pass/warning/critical technical SEO checks from
 * real parsed page data. Nothing here is guessed — every check reads a
 * concrete field produced by lib/seo/parser.js or the site-file probes.
 */
export function buildSeoChecks({ seo, robotsTxt, sitemap, brokenLinks, siteWide, isHttps }) {
  const checks = [];

  // --- Title tag -----------------------------------------------------------
  if (!seo.title.text) {
    checks.push(check("title-missing", "Title tag", "On-page", "critical", "The page has no <title> tag."));
  } else if (seo.title.length < 30) {
    checks.push(
      check("title-short", "Title tag", "On-page", "warning", `Title is ${seo.title.length} characters — aim for 30-60.`)
    );
  } else if (seo.title.length > 60) {
    checks.push(
      check("title-long", "Title tag", "On-page", "warning", `Title is ${seo.title.length} characters and may be truncated in search results.`)
    );
  } else {
    checks.push(check("title-ok", "Title tag", "On-page", "passed", "Title tag is present and well-sized."));
  }

  // --- Meta description ------------------------------------------------------
  if (!seo.metaDescription.text) {
    checks.push(
      check("meta-description-missing", "Meta description", "On-page", "critical", "No meta description was found.")
    );
  } else if (seo.metaDescription.length < 70) {
    checks.push(
      check(
        "meta-description-short",
        "Meta description",
        "On-page",
        "warning",
        `Meta description is ${seo.metaDescription.length} characters — aim for 70-160.`
      )
    );
  } else if (seo.metaDescription.length > 160) {
    checks.push(
      check(
        "meta-description-long",
        "Meta description",
        "On-page",
        "warning",
        `Meta description is ${seo.metaDescription.length} characters and may be truncated.`
      )
    );
  } else {
    checks.push(check("meta-description-ok", "Meta description", "On-page", "passed", "Meta description is present and well-sized."));
  }

  // --- Headings --------------------------------------------------------------
  if (seo.headings.h1Count === 0) {
    checks.push(check("h1-missing", "H1 heading", "Content", "critical", "No H1 heading found on the page."));
  } else if (seo.headings.h1Count > 1) {
    checks.push(
      check("h1-duplicate", "H1 heading", "Content", "warning", `Found ${seo.headings.h1Count} H1 tags — use only one per page.`)
    );
  } else {
    checks.push(check("h1-ok", "H1 heading", "Content", "passed", "Exactly one H1 heading found."));
  }

  if (seo.headings.h2.length === 0 && seo.wordCount > 300) {
    checks.push(check("h2-missing", "Heading structure", "Content", "warning", "No H2 subheadings found for a content-heavy page."));
  } else {
    checks.push(check("h2-ok", "Heading structure", "Content", "passed", "Subheadings are present."));
  }

  // --- Canonical ---------------------------------------------------------------
  if (!seo.canonical.href) {
    checks.push(check("canonical-missing", "Canonical URL", "Technical", "warning", "No canonical link tag found."));
  } else if (!seo.canonical.isSelfReferencing) {
    checks.push(
      check("canonical-mismatch", "Canonical URL", "Technical", "warning", `Canonical points to a different URL: ${seo.canonical.href}`)
    );
  } else {
    checks.push(check("canonical-ok", "Canonical URL", "Technical", "passed", "Canonical URL correctly self-references the page."));
  }

  // --- Robots meta -----------------------------------------------------------
  if (seo.robotsMeta.noindex) {
    checks.push(check("noindex", "Robots meta", "Technical", "critical", "Page has a noindex directive and will be excluded from search results."));
  } else {
    checks.push(check("robots-meta-ok", "Robots meta", "Technical", "passed", "Page is indexable."));
  }

  // --- HTTPS -------------------------------------------------------------------
  if (!isHttps) {
    checks.push(check("https-missing", "HTTPS", "Technical", "critical", "Page is not served over HTTPS."));
  } else {
    checks.push(check("https-ok", "HTTPS", "Technical", "passed", "Page is served over HTTPS."));
  }

  // --- Images ------------------------------------------------------------------
  if (seo.images.total > 0 && seo.images.missingAlt > 0) {
    const severity = seo.images.missingAlt === seo.images.total ? "critical" : "warning";
    checks.push(
      check(
        "images-missing-alt",
        "Image alt attributes",
        "Accessibility",
        severity,
        `${seo.images.missingAlt} of ${seo.images.total} images are missing alt text.`
      )
    );
  } else if (seo.images.total > 0) {
    checks.push(check("images-alt-ok", "Image alt attributes", "Accessibility", "passed", "All images have alt text."));
  }

  // --- Open Graph ----------------------------------------------------------------
  if (!seo.openGraph.present) {
    checks.push(check("og-missing", "Open Graph tags", "Social", "warning", "No Open Graph metadata found — social shares will look unstyled."));
  } else {
    checks.push(check("og-ok", "Open Graph tags", "Social", "passed", "Open Graph metadata is present."));
  }

  // --- Structured data -------------------------------------------------------------
  if (!seo.jsonLd.present) {
    checks.push(check("jsonld-missing", "Structured data", "Technical", "warning", "No JSON-LD structured data found."));
  } else if (seo.jsonLd.hasParseErrors) {
    checks.push(check("jsonld-invalid", "Structured data", "Technical", "warning", "JSON-LD was found but failed to parse as valid JSON."));
  } else {
    checks.push(
      check("jsonld-ok", "Structured data", "Technical", "passed", `Structured data present (${seo.jsonLd.types.join(", ") || "unspecified type"}).`)
    );
  }

  // --- robots.txt ------------------------------------------------------------------
  if (!robotsTxt.exists) {
    checks.push(check("robots-txt-missing", "robots.txt", "Technical", "warning", "No robots.txt file found."));
  } else if (robotsTxt.disallowsAll) {
    checks.push(check("robots-txt-blocks-all", "robots.txt", "Technical", "critical", "robots.txt disallows all crawlers from the entire site."));
  } else {
    checks.push(check("robots-txt-ok", "robots.txt", "Technical", "passed", "robots.txt is present and does not block the whole site."));
  }

  // --- sitemap.xml -----------------------------------------------------------------
  if (!sitemap.exists) {
    checks.push(check("sitemap-missing", "sitemap.xml", "Technical", "warning", "No sitemap.xml file found."));
  } else {
    checks.push(check("sitemap-ok", "sitemap.xml", "Technical", "passed", `sitemap.xml found with ${sitemap.urlCount} URL(s).`));
  }

  // --- Broken links -------------------------------------------------------------------
  if (brokenLinks && brokenLinks.broken.length > 0) {
    checks.push(
      check(
        "broken-links",
        "Broken internal links",
        "Technical",
        "critical",
        `${brokenLinks.broken.length} of ${brokenLinks.checked} checked internal links are broken.`
      )
    );
  } else if (brokenLinks) {
    checks.push(check("broken-links-ok", "Broken internal links", "Technical", "passed", `Checked ${brokenLinks.checked} internal links — none broken.`));
  }

  // --- Site-wide duplicate content & redirect chains --------------------------------------
  if (siteWide) {
    if (siteWide.duplicateTitles.length > 0) {
      checks.push(
        check(
          "duplicate-titles",
          "Duplicate title tags",
          "Technical",
          "critical",
          `${siteWide.duplicateTitles.length} title tag(s) are duplicated across ${siteWide.pagesCrawled} crawled pages.`
        )
      );
    } else {
      checks.push(
        check(
          "duplicate-titles-ok",
          "Duplicate title tags",
          "Technical",
          "passed",
          `No duplicate title tags found across ${siteWide.pagesCrawled} crawled pages.`
        )
      );
    }

    if (siteWide.duplicateMetaDescriptions.length > 0) {
      checks.push(
        check(
          "duplicate-meta-descriptions",
          "Duplicate meta descriptions",
          "Technical",
          "warning",
          `${siteWide.duplicateMetaDescriptions.length} meta description(s) are duplicated across crawled pages.`
        )
      );
    } else {
      checks.push(
        check(
          "duplicate-meta-descriptions-ok",
          "Duplicate meta descriptions",
          "Technical",
          "passed",
          "No duplicate meta descriptions found across crawled pages."
        )
      );
    }

    if (siteWide.redirectChains.length > 0) {
      checks.push(
        check(
          "redirect-chains",
          "Redirect chains",
          "Technical",
          "warning",
          `${siteWide.redirectChains.length} internal URL(s) redirect through 2+ hops before resolving.`
        )
      );
    } else {
      checks.push(
        check("redirect-chains-ok", "Redirect chains", "Technical", "passed", "No multi-hop redirect chains found among crawled pages.")
      );
    }

    if (siteWide.brokenPages.length > 0) {
      checks.push(
        check(
          "site-wide-broken-pages",
          "Broken pages (site-wide crawl)",
          "Technical",
          "critical",
          `${siteWide.brokenPages.length} of ${siteWide.pagesCrawled} crawled pages returned an error.`
        )
      );
    }
  }

  // --- Thin content ---------------------------------------------------------------------
  if (seo.wordCount < 300) {
    checks.push(check("thin-content", "Content length", "Content", "warning", `Page has only ${seo.wordCount} words of visible text.`));
  } else {
    checks.push(check("content-length-ok", "Content length", "Content", "passed", `Page has ${seo.wordCount} words of visible text.`));
  }

  // --- Viewport ------------------------------------------------------------------------
  if (!seo.viewport) {
    checks.push(check("viewport-missing", "Mobile viewport", "Technical", "critical", "No viewport meta tag — page is not mobile-responsive ready."));
  } else {
    checks.push(check("viewport-ok", "Mobile viewport", "Technical", "passed", "Viewport meta tag is present."));
  }

  // --- Lang attribute --------------------------------------------------------------------
  if (!seo.lang) {
    checks.push(check("lang-missing", "HTML lang attribute", "Accessibility", "warning", "No lang attribute on the <html> element."));
  } else {
    checks.push(check("lang-ok", "HTML lang attribute", "Accessibility", "passed", `Language declared as "${seo.lang}".`));
  }

  const critical = checks.filter((c) => c.status === "critical");
  const warnings = checks.filter((c) => c.status === "warning");
  const passed = checks.filter((c) => c.status === "passed");

  const score = Math.max(
    0,
    Math.round(100 - critical.length * CRITICAL_PENALTY - warnings.length * WARNING_PENALTY)
  );

  return { checks, critical, warnings, passed, score };
}
