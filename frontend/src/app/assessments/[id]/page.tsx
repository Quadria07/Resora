"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Globe2,
  ShieldAlert,
} from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { ProvenanceBadge, StatusBadge } from "@/components/Badges";
import {
  api,
  formatDscr,
  formatMoneyMinor,
  getStoredUser,
} from "@/lib/api";
import type {
  AssessmentDetail,
  AuditEventResponse,
  CountryBenchmarksResponse,
  InclusionInsightsResponse,
  ReviewDecisionValue,
  UserProfile,
} from "@/types/api";

export default function AssessmentDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const assessmentId = params.id;

  const [user, setUser] = useState<UserProfile | null>(null);
  const [detail, setDetail] = useState<AssessmentDetail | null>(null);
  const [benchmarks, setBenchmarks] =
    useState<CountryBenchmarksResponse | null>(null);
  const [mlInsights, setMlInsights] =
    useState<InclusionInsightsResponse | null>(null);
  const [auditEvents, setAuditEvents] = useState<AuditEventResponse[]>([]);

  const [decision, setDecision] = useState<ReviewDecisionValue>("RECOMMENDED");
  const [rationale, setRationale] = useState("");
  const [submittingDecision, setSubmittingDecision] = useState(false);
  const [decisionMsg, setDecisionMsg] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadAll(currentUser: UserProfile) {
    const a = await api.getAssessment(assessmentId);
    setDetail(a);

    const [bench, ml] = await Promise.all([
      api.getCountryBenchmarks(a.country_iso3),
      api.getInclusionInsights(a.country_iso3),
    ]);
    setBenchmarks(bench);
    setMlInsights(ml);

    if (currentUser.role === "reviewer" || currentUser.role === "admin") {
      const audit = await api.getAuditLog(assessmentId);
      setAuditEvents(audit);
    }
  }

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.replace("/");
      return;
    }
    setUser(stored);
    loadAll(stored)
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Failed to load assessment"
        );
      })
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assessmentId, router]);

  async function handleDecisionSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setDecisionMsg(null);
    setError(null);
    setSubmittingDecision(true);
    try {
      await api.recordDecision(assessmentId, { decision, rationale });
      setRationale("");
      setDecisionMsg("Review decision recorded and appended to audit log.");
      await loadAll(user);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to record decision"
      );
    } finally {
      setSubmittingDecision(false);
    }
  }

  const isReviewer = user?.role === "reviewer" || user?.role === "admin";
  const canEdit =
    user?.role === "applicant" &&
    detail &&
    (detail.status === "SUBMITTED" || detail.status === "NEEDS_INFO");

  return (
    <AppShell user={user}>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <Link
              href={isReviewer ? "/reviewer" : "/dashboard"}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>
                {isReviewer ? "Back to Reviewer Queue" : "Back to Assessments"}
              </span>
            </Link>
            {detail && (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
                  {detail.business_name}
                </h1>
                <StatusBadge status={detail.status} />
              </div>
            )}
          </div>

          {canEdit && (
            <Link
              href={`/assessments/new?edit=${detail.id}`}
              className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3.5 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
            >
              <Edit3 className="h-4 w-4" strokeWidth={1.75} />
              <span>Edit Inputs</span>
            </Link>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B]"
          >
            {error}
          </div>
        )}

        {loading || !detail ? (
          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            Loading assessment details...
          </div>
        ) : (
          <>
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Est. Monthly Savings
                  </span>
                  <ProvenanceBadge tag="PROJECTED" />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--brand-primary)]">
                  {formatMoneyMinor(
                    detail.total_monthly_savings_minor,
                    detail.currency_code
                  )}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  {formatMoneyMinor(
                    detail.total_annual_savings_minor,
                    detail.currency_code
                  )}{" "}
                  / year
                </p>
              </div>

              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Simple Payback
                  </span>
                  <ProvenanceBadge tag="PROJECTED" />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {detail.simple_payback_months
                    ? `${Number(detail.simple_payback_months).toFixed(1)} mo`
                    : "N/A"}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  CapEx:{" "}
                  {formatMoneyMinor(
                    detail.total_investment_cost_minor,
                    detail.currency_code
                  )}
                </p>
              </div>

              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Baseline DSCR
                  </span>
                  <ProvenanceBadge tag="USER_PROVIDED" />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--text-primary)]">
                  {formatDscr(detail.dscr_baseline)}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  Existing debt svc:{" "}
                  {formatMoneyMinor(
                    detail.existing_monthly_debt_service_minor,
                    detail.currency_code
                  )}
                </p>
              </div>

              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    Post-Upgrade Base DSCR
                  </span>
                  <ProvenanceBadge tag="PROJECTED" />
                </div>
                <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[var(--brand-primary)]">
                  {formatDscr(detail.dscr_post_base)}
                </p>
                <p className="mt-1 text-xs text-[var(--text-secondary)] tabular-nums">
                  New installment:{" "}
                  {formatMoneyMinor(
                    detail.proposed_monthly_debt_service_minor,
                    detail.currency_code
                  )}
                </p>
              </div>
            </section>

            <div className="grid gap-6 lg:grid-cols-12">
              <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                  <h2 className="text-base font-semibold">
                    Scenario &amp; Sensitivity Analysis
                  </h2>
                  <ProvenanceBadge tag="PROJECTED" />
                </div>
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                      <tr>
                        <th className="px-3 py-2 font-medium">Scenario</th>
                        <th className="px-3 py-2 font-medium">Assumptions</th>
                        <th className="px-3 py-2 font-medium text-right">
                          Monthly Savings
                        </th>
                        <th className="px-3 py-2 font-medium text-right">
                          Net Cashflow Delta
                        </th>
                        <th className="px-3 py-2 font-medium text-right">
                          Post DSCR
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-default)]">
                      {detail.scenarios.map((s) => (
                        <tr key={s.scenario_name}>
                          <td className="px-3 py-2.5 font-medium">
                            {s.scenario_name}
                          </td>
                          <td className="px-3 py-2.5 text-xs text-[var(--text-secondary)]">
                            {s.efficiency_realization_pct}% savings, +
                            {s.opex_stress_pct}% OpEx
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                            {formatMoneyMinor(
                              s.total_monthly_savings_minor,
                              detail.currency_code
                            )}
                          </td>
                          <td
                            className={`px-3 py-2.5 text-right font-mono tabular-nums ${
                              s.net_monthly_cashflow_delta_minor >= 0
                                ? "text-[#14532D]"
                                : "text-[#991B1B]"
                            }`}
                          >
                            {formatMoneyMinor(
                              s.net_monthly_cashflow_delta_minor,
                              detail.currency_code
                            )}
                          </td>
                          <td className="px-3 py-2.5 text-right font-mono font-semibold tabular-nums">
                            {formatDscr(s.dscr_post)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="mt-5 space-y-2 border-t border-[var(--border-default)] pt-4">
                  <p className="text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
                    Monthly Savings vs. Proposed Installment (Base Case)
                  </p>
                  <div className="space-y-1.5 text-xs">
                    <div className="flex justify-between">
                      <span>Projected Monthly Savings</span>
                      <span className="font-mono tabular-nums">
                        {formatMoneyMinor(
                          detail.total_monthly_savings_minor,
                          detail.currency_code
                        )}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded bg-[var(--brand-primary)]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (detail.total_monthly_savings_minor /
                                Math.max(
                                  detail.total_monthly_savings_minor,
                                  detail.proposed_monthly_debt_service_minor,
                                  1
                                )) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <div className="flex justify-between pt-1">
                      <span>Proposed Monthly Debt Service</span>
                      <span className="font-mono tabular-nums">
                        {formatMoneyMinor(
                          detail.proposed_monthly_debt_service_minor,
                          detail.currency_code
                        )}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded bg-[var(--bg-subtle)]">
                      <div
                        className="h-full rounded bg-[var(--accent-amber)]"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.round(
                              (detail.proposed_monthly_debt_service_minor /
                                Math.max(
                                  detail.total_monthly_savings_minor,
                                  detail.proposed_monthly_debt_service_minor,
                                  1
                                )) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </section>

              <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                  <h2 className="text-base font-semibold">
                    Financial Readiness Scorecard
                  </h2>
                  <span className="font-mono text-lg font-semibold tabular-nums text-[var(--brand-primary)]">
                    {detail.scorecard.score}/100
                  </span>
                </div>
                <p className="mt-3 text-sm font-medium text-[var(--text-primary)]">
                  Tier: {detail.scorecard.tier}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">
                  Method: {detail.scorecard.method} (Deterministic rules, not ML)
                </p>
                <ul className="mt-3 space-y-2 text-sm">
                  {detail.scorecard.drivers.map((drv) => (
                    <li
                      key={drv}
                      className="flex items-start gap-2 rounded bg-[var(--bg-page)] px-3 py-2 text-xs"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--brand-primary)]"
                        strokeWidth={1.75}
                      />
                      <span>{drv}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 rounded border border-[var(--border-default)] bg-[var(--bg-subtle)] p-3 text-xs text-[var(--text-secondary)]">
                  {detail.scorecard.disclaimer}
                </p>
              </section>
            </div>

            <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
              <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                <h2 className="text-base font-semibold">
                  Resource-Efficiency Breakdown
                </h2>
                <div className="flex gap-2">
                  <ProvenanceBadge tag="USER_PROVIDED" />
                  <ProvenanceBadge tag="EQUIPMENT_QUOTE" />
                  <ProvenanceBadge tag="PROJECTED" />
                </div>
              </div>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[var(--border-default)] bg-[var(--bg-subtle)] text-xs uppercase text-[var(--text-secondary)]">
                    <tr>
                      <th className="px-3 py-2 font-medium">Resource</th>
                      <th className="px-3 py-2 font-medium text-right">
                        Baseline Units
                      </th>
                      <th className="px-3 py-2 font-medium text-right">
                        Projected Saved
                      </th>
                      <th className="px-3 py-2 font-medium text-right">
                        Post-Upgrade Units
                      </th>
                      <th className="px-3 py-2 font-medium text-right">
                        Est. Monthly Savings
                      </th>
                      <th className="px-3 py-2 font-medium text-right">
                        Equipment CapEx
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--border-default)]">
                    {detail.resource_items.map((ri) => (
                      <tr key={ri.id}>
                        <td className="px-3 py-2.5 capitalize font-medium">
                          {ri.resource_type} ({ri.proposed_efficiency_gain_pct}%)
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {Number(ri.current_monthly_units).toLocaleString()}{" "}
                          <span className="text-xs text-[var(--text-secondary)]">
                            {ri.unit_label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums text-[#14532D]">
                          -{Number(ri.projected_units_saved).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {Number(ri.projected_units_after).toLocaleString()}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums font-medium">
                          {formatMoneyMinor(
                            ri.monthly_savings_minor,
                            detail.currency_code
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                          {formatMoneyMinor(
                            ri.investment_cost_minor,
                            detail.currency_code
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                  <div className="flex items-center gap-2">
                    <Globe2 className="h-4 w-4 text-[var(--brand-primary)]" />
                    <h2 className="text-base font-semibold">
                      Country Operational Context ({detail.country_iso3})
                    </h2>
                  </div>
                  <ProvenanceBadge tag="BENCHMARK_CONTEXT" />
                </div>
                {benchmarks?.available ? (
                  <div className="mt-3 space-y-2.5">
                    {benchmarks.indicators.map((ind) => (
                      <div
                        key={ind.indicator_id}
                        className="flex items-center justify-between rounded bg-[var(--bg-page)] px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-medium text-[var(--text-primary)]">
                            {ind.indicator_name}
                          </p>
                          <p className="text-[var(--text-secondary)]">
                            {ind.indicator_id} ({ind.year})
                          </p>
                        </div>
                        <span className="font-mono text-sm font-semibold tabular-nums text-[#1E3A5F]">
                          {Number(ind.value).toFixed(1)}%
                        </span>
                      </div>
                    ))}
                    <p className="pt-1 text-[11px] text-[var(--text-secondary)]">
                      {benchmarks.source_attribution}
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">
                    {benchmarks?.message ??
                      "No country benchmark records available."}
                  </p>
                )}
              </div>

              <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5">
                <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                  <h2 className="text-base font-semibold">
                    Contextual Inclusion ML Snapshot ({detail.country_iso3})
                  </h2>
                  <ProvenanceBadge tag="BENCHMARK_CONTEXT" />
                </div>
                {mlInsights?.available && mlInsights.country_context ? (
                  <div className="mt-3 space-y-3 text-sm">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded bg-[var(--bg-page)] p-3">
                        <p className="text-xs text-[var(--text-secondary)]">
                          Actual Account Ownership (
                          {mlInsights.country_context.latest_year})
                        </p>
                        <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                          {
                            mlInsights.country_context
                              .actual_account_ownership_pct
                          }
                          %
                        </p>
                      </div>
                      <div className="rounded bg-[var(--bg-page)] p-3">
                        <p className="text-xs text-[var(--text-secondary)]">
                          OOF Model Estimate ({mlInsights.selected_model})
                        </p>
                        <p className="mt-1 font-mono text-lg font-semibold tabular-nums">
                          {
                            mlInsights.country_context
                              .oof_predicted_account_ownership_pct
                          }
                          %
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Country-level macro inclusion context (ages 15+), not an MSME credit eligibility prediction.
                    </p>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[var(--text-secondary)]">
                    Country-level ML snapshot unavailable for {detail.country_iso3}.
                  </p>
                )}
              </div>
            </section>

            {isReviewer && (
              <section className="grid gap-6 lg:grid-cols-12">
                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:col-span-5">
                  <div className="flex items-center gap-2 border-b border-[var(--border-default)] pb-3">
                    <ClipboardCheck className="h-4 w-4 text-[var(--brand-primary)]" />
                    <h2 className="text-base font-semibold">
                      Record Reviewer Decision
                    </h2>
                  </div>
                  <form
                    onSubmit={handleDecisionSubmit}
                    className="mt-4 space-y-4"
                  >
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Decision
                      </label>
                      <select
                        value={decision}
                        onChange={(e) =>
                          setDecision(e.target.value as ReviewDecisionValue)
                        }
                        className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                      >
                        <option value="RECOMMENDED">
                          Recommended for Financing Review
                        </option>
                        <option value="NEEDS_INFO">
                          Needs Additional Information
                        </option>
                        <option value="DECLINED">Declined</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-sm font-medium">
                        Documented Rationale (min 10 characters)
                      </label>
                      <textarea
                        required
                        minLength={10}
                        rows={4}
                        value={rationale}
                        onChange={(e) => setRationale(e.target.value)}
                        placeholder="Explain DSCR resilience, payback horizon, or missing evidence..."
                        className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 text-sm"
                      />
                    </div>
                    {decisionMsg && (
                      <div className="rounded border border-[#BBF7D0] bg-[#DCFCE7] px-3 py-2 text-xs text-[#14532D]">
                        {decisionMsg}
                      </div>
                    )}
                    <button
                      type="submit"
                      disabled={submittingDecision}
                      className="w-full rounded-md bg-[var(--brand-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--brand-hover)] disabled:opacity-60"
                    >
                      {submittingDecision
                        ? "Recording..."
                        : "Submit Decision & Append Audit Event"}
                    </button>
                  </form>
                </div>

                <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-5 lg:col-span-7">
                  <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                    <div className="flex items-center gap-2">
                      <ShieldAlert className="h-4 w-4 text-[var(--brand-primary)]" />
                      <h2 className="text-base font-semibold">
                        Tamper-Evident Audit Trail
                      </h2>
                    </div>
                    <span className="text-xs text-[var(--text-secondary)]">
                      SHA-256 Hash Chain
                    </span>
                  </div>
                  <div className="mt-4 space-y-2.5">
                    {auditEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded border border-[var(--border-default)] bg-[var(--bg-page)] p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-[var(--text-primary)]">
                            {ev.event_type}
                          </span>
                          <span
                            className={`rounded px-2 py-0.5 font-medium ${
                              ev.chain_valid
                                ? "bg-[#DCFCE7] text-[#14532D]"
                                : "bg-[#FEE2E2] text-[#991B1B]"
                            }`}
                          >
                            {ev.chain_valid ? "CHAIN VALID" : "TAMPERED"}
                          </span>
                        </div>
                        <p className="mt-1 font-mono text-[11px] text-[var(--text-secondary)]">
                          Hash: {ev.event_hash.slice(0, 24)}...
                        </p>
                      </div>
                    ))}
                  </div>
                  <p className="mt-3 text-[11px] text-[var(--text-secondary)]">
                    Limitation: Application-managed hash chaining detects intra-sequence tampering but does not prevent privileged database administrator rewrites without external WORM anchoring.
                  </p>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </AppShell>
  );
}

