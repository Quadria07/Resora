"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BarChart3, ExternalLink, FilePlus2, Globe2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ProvenanceBadge, StatusBadge } from "@/components/Badges";
import {
  api,
  formatDscr,
  formatMoneyMinor,
  getStoredUser,
} from "@/lib/api";
import type {
  AssessmentSummary,
  InclusionInsightsResponse,
  UserProfile,
} from "@/types/api";

export default function ApplicantDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [insights, setInsights] = useState<InclusionInsightsResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.replace("/");
      return;
    }
    if (stored.role === "reviewer") {
      router.replace("/reviewer");
      return;
    }
    setUser(stored);

    Promise.all([api.listAssessments(), api.getInclusionInsights("NGA")])
      .then(([list, ml]) => {
        setAssessments(list);
        setInsights(ml);
      })
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load dashboard data"
        );
      })
      .finally(() => setLoading(false));
  }, [router]);

  return (
    <AppShell user={user}>
      <div className="space-y-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              MSME Resource &amp; Financing Assessments
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Create and manage resource-efficiency proposals and view projected cashflow and DSCR readiness.
            </p>
          </div>
          <Link
            href="/assessments/new"
            className="inline-flex items-center justify-center gap-2 rounded-md bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-hover)]"
          >
            <FilePlus2 className="h-4 w-4" strokeWidth={1.75} />
            <span>New Assessment</span>
          </Link>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)]">
          <div className="border-b border-[var(--border-default)] px-5 py-3.5">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Your Assessments
            </h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              Loading assessments...
            </div>
          ) : assessments.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-sm text-[var(--text-secondary)]">
                No assessments submitted yet. Start your first resource-efficiency assessment.
              </p>
              <Link
                href="/assessments/new"
                className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--brand-primary)] hover:underline"
              >
                <FilePlus2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Create Assessment</span>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase tracking-wide text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Business</th>
                    <th className="px-4 py-3 font-medium">Country</th>
                    <th className="px-4 py-3 font-medium text-right">
                      Est. Monthly Savings
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      Base DSCR
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      Post DSCR
                    </th>
                    <th className="px-4 py-3 font-medium text-right">
                      Readiness
                    </th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-5 py-3 font-medium text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {assessments.map((a) => (
                    <tr key={a.id} className="hover:bg-[var(--bg-page)]">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-[var(--text-primary)]">
                          {a.business_name}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {a.sector}
                        </p>
                      </td>
                      <td className="px-4 py-3.5 text-[var(--text-secondary)]">
                        {a.country_iso3}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[var(--text-primary)]">
                        {formatMoneyMinor(
                          a.total_monthly_savings_minor,
                          a.currency_code
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums text-[var(--text-secondary)]">
                        {formatDscr(a.dscr_baseline)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums font-medium text-[var(--brand-primary)]">
                        {formatDscr(a.dscr_post_base)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
                        {a.screening_score}/100
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={a.status} />
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <Link
                          href={`/assessments/${a.id}`}
                          className="inline-flex items-center gap-1 text-sm font-medium text-[var(--brand-primary)] hover:underline"
                        >
                          <span>Inspect</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {insights?.available && (
          <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[var(--border-default)] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <Globe2
                    className="h-4 w-4 text-[var(--brand-primary)]"
                    strokeWidth={1.75}
                  />
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Country-Level Financial Inclusion ML Insights
                  </h2>
                  <ProvenanceBadge tag="BENCHMARK_CONTEXT" />
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">
                  {insights.model_scope} ({insights.selected_model}, {insights.usable_records} observations across {insights.unique_countries} countries, 2011 to 2024).
                </p>
              </div>
              {insights.grouped_holdout_metrics && (
                <div className="flex gap-4 text-xs tabular-nums">
                  <div>
                    <span className="text-[var(--text-secondary)]">
                      Unseen-Country R2:{" "}
                    </span>
                    <strong className="font-mono text-[var(--text-primary)]">
                      {insights.grouped_holdout_metrics.holdout_r2}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[var(--text-secondary)]">
                      Holdout MAE:{" "}
                    </span>
                    <strong className="font-mono text-[var(--text-primary)]">
                      {insights.grouped_holdout_metrics.holdout_mae} pp
                    </strong>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-4 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span>Top Country-Level Drivers (Permutation Importance)</span>
                </h3>
                <div className="space-y-2.5">
                  {insights.permutation_importance_on_holdout?.map((item) => {
                    const widthPct = Math.min(
                      100,
                      Math.max(4, Math.round(item.importance_mean * 140))
                    );
                    return (
                      <div key={item.feature_id} className="space-y-1">
                        <div className="flex justify-between text-xs">
                          <span className="text-[var(--text-primary)]">
                            {item.feature_name}
                          </span>
                          <span className="font-mono tabular-nums text-[var(--text-secondary)]">
                            {item.importance_mean.toFixed(3)}
                          </span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded bg-[var(--bg-subtle)]">
                          <div
                            className="h-full rounded bg-[var(--brand-primary)]"
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-3 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4 text-xs text-[var(--text-secondary)]">
                <p className="font-semibold text-[var(--text-primary)]">
                  Model Scope &amp; Limitations
                </p>
                <ul className="list-disc space-y-1.5 pl-4">
                  {insights.limitations?.map((lim) => (
                    <li key={lim}>{lim}</li>
                  ))}
                </ul>
                <p className="pt-1 text-[11px]">
                  Source: {insights.dataset_source}
                </p>
              </div>
            </div>
          </section>
        )}
      </div>
    </AppShell>
  );
}

