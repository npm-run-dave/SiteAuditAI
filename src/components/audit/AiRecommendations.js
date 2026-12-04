import { Sparkles, ListChecks } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

const PRIORITY_TONE = { critical: "danger", high: "warning", medium: "info", low: "neutral" };

export function AiRecommendations({ data }) {
  if (data?.error) {
    return (
      <div className="rounded-xl border border-dashed border-border p-4 text-sm text-foreground-muted">
        AI recommendations could not be generated for this audit: {data.error}
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-6">
      <div>
        <h3 className="flex items-center gap-2 text-sm font-semibold text-foreground">
          <Sparkles className="size-4 text-brand-violet-500" /> Overall assessment
        </h3>
        <p className="mt-2 text-sm text-foreground-muted">{data.overallAssessment}</p>
      </div>

      {data.recommendations?.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Recommendations</h3>
          <div className="space-y-2">
            {data.recommendations.map((rec, i) => (
              <div key={i} className="rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm font-medium text-foreground">{rec.title}</p>
                  <Badge tone={PRIORITY_TONE[rec.priority] || "neutral"}>{rec.priority}</Badge>
                </div>
                <p className="mt-1 text-xs text-foreground-muted">{rec.description}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {(data.suggestedTitles?.length > 0 || data.suggestedMetaDescriptions?.length > 0) && (
        <div className="grid gap-4 sm:grid-cols-2">
          {data.suggestedTitles?.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Suggested titles</h3>
              <ul className="space-y-1.5">
                {data.suggestedTitles.map((t, i) => (
                  <li key={i} className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-foreground">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {data.suggestedMetaDescriptions?.length > 0 && (
            <div>
              <h3 className="mb-2 text-sm font-semibold text-foreground">Suggested meta descriptions</h3>
              <ul className="space-y-1.5">
                {data.suggestedMetaDescriptions.map((t, i) => (
                  <li key={i} className="rounded-lg bg-surface-muted px-3 py-2 text-xs text-foreground">
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {data.contentSuggestions?.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Content optimization</h3>
          <ul className="list-inside list-disc space-y-1 text-xs text-foreground-muted">
            {data.contentSuggestions.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      {data.technicalSeoRecommendations?.length > 0 && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-foreground">Technical SEO</h3>
          <ul className="list-inside list-disc space-y-1 text-xs text-foreground-muted">
            {data.technicalSeoRecommendations.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      )}

      {data.actionPlan?.length > 0 && (
        <div>
          <h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-foreground">
            <ListChecks className="size-4" /> Prioritized action plan
          </h3>
          <ol className="space-y-2">
            {data.actionPlan
              .sort((a, b) => a.step - b.step)
              .map((item) => (
                <li key={item.step} className="flex items-start gap-3 rounded-xl border border-border p-3">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-blue-50 text-xs font-bold text-brand-blue-700">
                    {item.step}
                  </span>
                  <div>
                    <p className="text-sm text-foreground">{item.action}</p>
                    <Badge tone={item.impact === "high" ? "danger" : item.impact === "medium" ? "warning" : "neutral"} className="mt-1">
                      {item.impact} impact
                    </Badge>
                  </div>
                </li>
              ))}
          </ol>
        </div>
      )}
    </div>
  );
}
