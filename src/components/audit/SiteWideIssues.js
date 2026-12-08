import { Link2Off, Repeat, Copy } from "lucide-react";

function DuplicateGroup({ label, group }) {
  return (
    <li className="rounded-xl bg-warning-bg p-3">
      <p className="text-sm font-medium text-foreground">&quot;{group.value}&quot;</p>
      <p className="mt-0.5 text-xs text-foreground-muted">
        {label} used on {group.urls.length} pages:
      </p>
      <ul className="mt-1 space-y-0.5">
        {group.urls.map((url) => (
          <li key={url} className="truncate text-xs text-foreground-muted">
            {url}
          </li>
        ))}
      </ul>
    </li>
  );
}

export function SiteWideIssues({ siteWide }) {
  const hasIssues =
    siteWide.duplicateTitles.length > 0 ||
    siteWide.duplicateMetaDescriptions.length > 0 ||
    siteWide.redirectChains.length > 0 ||
    siteWide.brokenPages.length > 0;

  return (
    <div className="space-y-5">
      <p className="text-xs text-foreground-muted">
        Crawled {siteWide.pagesCrawled} of {siteWide.pagesRequested} requested pages
        {siteWide.truncated ? " (more pages were available but the per-audit page limit was reached)" : ""}.
      </p>

      {!hasIssues && (
        <p className="text-sm text-foreground-muted">
          No duplicate titles, duplicate meta descriptions, redirect chains, or broken pages found.
        </p>
      )}

      {siteWide.duplicateTitles.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-danger">
            <Copy className="size-4" /> Duplicate title tags ({siteWide.duplicateTitles.length})
          </h3>
          <ul className="space-y-2">
            {siteWide.duplicateTitles.map((group) => (
              <DuplicateGroup key={group.value} label="Title" group={group} />
            ))}
          </ul>
        </div>
      )}

      {siteWide.duplicateMetaDescriptions.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-warning">
            <Copy className="size-4" /> Duplicate meta descriptions ({siteWide.duplicateMetaDescriptions.length})
          </h3>
          <ul className="space-y-2">
            {siteWide.duplicateMetaDescriptions.map((group) => (
              <DuplicateGroup key={group.value} label="Description" group={group} />
            ))}
          </ul>
        </div>
      )}

      {siteWide.redirectChains.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-warning">
            <Repeat className="size-4" /> Redirect chains ({siteWide.redirectChains.length})
          </h3>
          <ul className="space-y-2">
            {siteWide.redirectChains.map((chain) => (
              <li key={chain.startUrl} className="rounded-xl bg-warning-bg p-3">
                <p className="truncate text-xs text-foreground">{chain.hops.join(" → ")}</p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {siteWide.brokenPages.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-danger">
            <Link2Off className="size-4" /> Broken pages ({siteWide.brokenPages.length})
          </h3>
          <ul className="space-y-2">
            {siteWide.brokenPages.map((page) => (
              <li key={page.url} className="rounded-xl bg-danger-bg p-3">
                <p className="truncate text-xs text-foreground">{page.url}</p>
                <p className="mt-0.5 text-xs text-foreground-muted">{page.status ? `HTTP ${page.status}` : page.reason}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
