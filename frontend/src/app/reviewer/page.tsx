"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { StatusBadge } from "@/components/Badges";
import {
  api,
  formatDscr,
  formatMoneyMinor,
  getStoredUser,
} from "@/lib/api";
import type {
  AssessmentStatus,
  AssessmentSummary,
  UserProfile,
} from "@/types/api";

const FILTERS: Array<{ label: string; value?: AssessmentStatus }> = [
  { label: "All" },
  { label: "Submitted", value: "SUBMITTED" },
  { label: "Needs Info", value: "NEEDS_INFO" },
  { label: "Recommended", value: "RECOMMENDED" },
  { label: "Declined", value: "DECLINED" },
];

export default function ReviewerQueuePage() {
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [statusFilter, setStatusFilter] = useState<
    AssessmentStatus | undefined
  >(undefined);
  const [assessments, setAssessments] = useState<AssessmentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.replace("/");
      return;
    }
    if (stored.role === "applicant") {
      router.replace("/dashboard");
      return;
    }
    setUser(stored);
  }, [router]);

  useEffect(() => {
    if (!user) return;
    setLoading(true);
    api
      .listAssessments(statusFilter)
      .then(setAssessments)
      .catch((err) =>
        setError(err instanceof Error ? err.message : "Failed to load queue")
      )
      .finally(() => setLoading(false));
  }, [user, statusFilter]);

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              Financing Reviewer Queue
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Evaluate MSME resource-efficiency proposals, inspect DSCR stress tests, and record documented decisions.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <button
                  key={f.label}
                  type="button"
                  onClick={() => setStatusFilter(f.value)}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white"
                      : "border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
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
          {loading ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              Loading reviewer queue...
            </div>
          ) : assessments.length === 0 ? (
            <div className="p-8 text-center text-sm text-[var(--text-secondary)]">
              No assessments match the selected filter.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase tracking-wide text-[var(--text-secondary)]">
                  <tr>
                    <th className="px-5 py-3 font-medium">Business</th>
                    <th className="px-4 py-3 font-medium">Country</th>
                    <th className="px-4 py-3 font-medium text-right">
                      Monthly Savings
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
                    <th className="px-5 py-3 font-medium text-right">Review</th>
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
                      <td className="px-4 py-3.5 text-right font-mono tabular-nums">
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
                          <span>Evaluate</span>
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
      </div>
    </AppShell>
  );
}

