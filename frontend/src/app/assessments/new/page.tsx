"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { api, getStoredUser } from "@/lib/api";
import type {
  AssessmentCreateRequest,
  ResourceType,
  UserProfile,
} from "@/types/api";

interface ResourceDraft {
  resource_type: ResourceType;
  unit_label: string;
  current_monthly_units: string;
  current_monthly_spend_major: string;
  proposed_efficiency_gain_pct: string;
  investment_cost_major: string;
}

const DEFAULT_UNITS: Record<ResourceType, string> = {
  diesel: "liters/month",
  electricity: "kWh/month",
  water: "m3/month",
  materials: "kg/month",
};

function AssessmentFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("edit");

  const [user, setUser] = useState<UserProfile | null>(null);
  const [businessName, setBusinessName] = useState("");
  const [sector, setSector] = useState("Food Processing");
  const [countryIso3, setCountryIso3] = useState("NGA");
  const [currencyCode, setCurrencyCode] = useState("NGN");
  const [revenueMajor, setRevenueMajor] = useState("");
  const [opexMajor, setOpexMajor] = useState("");
  const [existingDebtSvcMajor, setExistingDebtSvcMajor] = useState("0");
  const [existingTotalDebtMajor, setExistingTotalDebtMajor] = useState("0");
  const [financingMajor, setFinancingMajor] = useState("");
  const [interestRatePct, setInterestRatePct] = useState("18.0");
  const [tenorMonths, setTenorMonths] = useState("24");
  const [items, setItems] = useState<ResourceDraft[]>([
    {
      resource_type: "diesel",
      unit_label: "liters/month",
      current_monthly_units: "",
      current_monthly_spend_major: "",
      proposed_efficiency_gain_pct: "40",
      investment_cost_major: "",
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [loadingExisting, setLoadingExisting] = useState(Boolean(editId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const stored = getStoredUser();
    if (!stored) {
      router.replace("/");
      return;
    }
    setUser(stored);

    if (editId) {
      api
        .getAssessment(editId)
        .then((d) => {
          setBusinessName(d.business_name);
          setSector(d.sector);
          setCountryIso3(d.country_iso3);
          setCurrencyCode(d.currency_code);
          setRevenueMajor(String(d.monthly_revenue_minor / 100));
          setOpexMajor(String(d.monthly_opex_minor / 100));
          setExistingDebtSvcMajor(
            String(d.existing_monthly_debt_service_minor / 100)
          );
          setExistingTotalDebtMajor(String(d.existing_total_debt_minor / 100));
          setFinancingMajor(String(d.proposed_financing_amount_minor / 100));
          setInterestRatePct(String(Number(d.annual_interest_rate_pct)));
          setTenorMonths(String(d.tenor_months));
          setItems(
            d.resource_items.map((ri) => ({
              resource_type: ri.resource_type,
              unit_label: ri.unit_label,
              current_monthly_units: String(Number(ri.current_monthly_units)),
              current_monthly_spend_major: String(
                ri.current_monthly_spend_minor / 100
              ),
              proposed_efficiency_gain_pct: String(
                Number(ri.proposed_efficiency_gain_pct)
              ),
              investment_cost_major: String(ri.investment_cost_minor / 100),
            }))
          );
        })
        .catch((err) => {
          setError(
            err instanceof Error ? err.message : "Failed to load assessment"
          );
        })
        .finally(() => setLoadingExisting(false));
    }
  }, [editId, router]);

  function updateItem(index: number, patch: Partial<ResourceDraft>) {
    setItems((prev) =>
      prev.map((item, i) => (i === index ? { ...item, ...patch } : item))
    );
  }

  function addItem() {
    if (items.length >= 10) return;
    setItems((prev) => [
      ...prev,
      {
        resource_type: "electricity",
        unit_label: DEFAULT_UNITS.electricity,
        current_monthly_units: "",
        current_monthly_spend_major: "",
        proposed_efficiency_gain_pct: "25",
        investment_cost_major: "",
      },
    ]);
  }

  function removeItem(index: number) {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function toMinor(val: string): number {
    const num = Number(val || "0");
    return Math.round(num * 100);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const payload: AssessmentCreateRequest = {
        business_name: businessName,
        sector,
        country_iso3: countryIso3.toUpperCase(),
        currency_code: currencyCode.toUpperCase(),
        monthly_revenue_minor: toMinor(revenueMajor),
        monthly_opex_minor: toMinor(opexMajor),
        existing_monthly_debt_service_minor: toMinor(existingDebtSvcMajor),
        existing_total_debt_minor: toMinor(existingTotalDebtMajor),
        proposed_financing_amount_minor: toMinor(financingMajor),
        annual_interest_rate_pct: interestRatePct || "0",
        tenor_months: Number(tenorMonths),
        resource_items: items.map((it) => ({
          resource_type: it.resource_type,
          unit_label: it.unit_label,
          current_monthly_units: it.current_monthly_units,
          current_monthly_spend_minor: toMinor(it.current_monthly_spend_major),
          proposed_efficiency_gain_pct: it.proposed_efficiency_gain_pct,
          investment_cost_minor: toMinor(it.investment_cost_major),
        })),
      };

      const saved = editId
        ? await api.updateAssessment(editId, payload)
        : await api.createAssessment(payload);
      router.push(`/assessments/${saved.id}`);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to submit assessment"
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <AppShell user={user}>
      <div className="mx-auto max-w-4xl space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back to assessments</span>
            </Link>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--text-primary)]">
              {editId ? "Edit Resource-Efficiency Assessment" : "New MSME Resource-Efficiency Assessment"}
            </h1>
          </div>
        </div>

        {loadingExisting ? (
          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-8 text-center text-sm text-[var(--text-secondary)]">
            Loading existing assessment...
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                1. Business Profile &amp; Baseline Financials (USER_PROVIDED)
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                Enter monthly figures in major currency units (for example, 4500000 for 4.5M). Values are converted to integer minor units for exact calculation.
              </p>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Business name
                  </label>
                  <input
                    type="text"
                    required
                    value={businessName}
                    onChange={(e) => setBusinessName(e.target.value)}
                    placeholder="SunCrust Bakery Ltd"
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Sector
                  </label>
                  <input
                    type="text"
                    required
                    value={sector}
                    onChange={(e) => setSector(e.target.value)}
                    placeholder="Food Processing"
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Country (ISO3)
                  </label>
                  <select
                    value={countryIso3}
                    onChange={(e) => setCountryIso3(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                  >
                    <option value="NGA">Nigeria (NGA)</option>
                    <option value="KEN">Kenya (KEN)</option>
                    <option value="GHA">Ghana (GHA)</option>
                    <option value="ZAF">South Africa (ZAF)</option>
                    <option value="EGY">Egypt (EGY)</option>
                    <option value="IND">India (IND)</option>
                    <option value="BRA">Brazil (BRA)</option>
                    <option value="IDN">Indonesia (IDN)</option>
                    <option value="VNM">Viet Nam (VNM)</option>
                    <option value="MEX">Mexico (MEX)</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Currency (ISO 4217)
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    value={currencyCode}
                    onChange={(e) =>
                      setCurrencyCode(e.target.value.toUpperCase())
                    }
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 text-sm uppercase"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Monthly revenue ({currencyCode})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={revenueMajor}
                    onChange={(e) => setRevenueMajor(e.target.value)}
                    placeholder="4500000"
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Monthly operating expenses ({currencyCode})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={opexMajor}
                    onChange={(e) => setOpexMajor(e.target.value)}
                    placeholder="3400000"
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Existing monthly debt service ({currencyCode})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={existingDebtSvcMajor}
                    onChange={(e) => setExistingDebtSvcMajor(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Existing total debt ({currencyCode})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={existingTotalDebtMajor}
                    onChange={(e) => setExistingTotalDebtMajor(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
            </section>

            <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    2. Resource Baseline &amp; Proposed Upgrade (EQUIPMENT_QUOTE)
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">
                    Efficiency gain % is capped at 80% in MVP validation.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addItem}
                  className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--border-default)]"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add resource</span>
                </button>
              </div>

              <div className="mt-4 space-y-4">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className="rounded-md border border-[var(--border-default)] bg-[var(--bg-page)] p-4"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--text-secondary)]">
                        Resource #{idx + 1}
                      </span>
                      {items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeItem(idx)}
                          className="inline-flex items-center gap-1 text-xs text-[#991B1B] hover:underline"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Remove</span>
                        </button>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Resource type
                        </label>
                        <select
                          value={item.resource_type}
                          onChange={(e) => {
                            const rt = e.target.value as ResourceType;
                            updateItem(idx, {
                              resource_type: rt,
                              unit_label: DEFAULT_UNITS[rt],
                            });
                          }}
                          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                        >
                          <option value="diesel">Diesel / Generator Fuel</option>
                          <option value="electricity">Electricity / Grid</option>
                          <option value="water">Water</option>
                          <option value="materials">Raw Materials / Waste</option>
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Unit label
                        </label>
                        <input
                          type="text"
                          required
                          value={item.unit_label}
                          onChange={(e) =>
                            updateItem(idx, { unit_label: e.target.value })
                          }
                          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Current monthly units
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0.01"
                          required
                          value={item.current_monthly_units}
                          onChange={(e) =>
                            updateItem(idx, {
                              current_monthly_units: e.target.value,
                            })
                          }
                          placeholder="1400"
                          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Current monthly spend ({currencyCode})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          required
                          value={item.current_monthly_spend_major}
                          onChange={(e) =>
                            updateItem(idx, {
                              current_monthly_spend_major: e.target.value,
                            })
                          }
                          placeholder="1680000"
                          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Expected efficiency gain (%)
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="0.1"
                          max="80"
                          required
                          value={item.proposed_efficiency_gain_pct}
                          onChange={(e) =>
                            updateItem(idx, {
                              proposed_efficiency_gain_pct: e.target.value,
                            })
                          }
                          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">
                          Equipment investment cost ({currencyCode})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          required
                          value={item.investment_cost_major}
                          onChange={(e) =>
                            updateItem(idx, {
                              investment_cost_major: e.target.value,
                            })
                          }
                          placeholder="7500000"
                          className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 font-mono text-sm tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                3. Proposed Financing Scenario
              </h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Financing amount ({currencyCode})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={financingMajor}
                    onChange={(e) => setFinancingMajor(e.target.value)}
                    placeholder="6000000"
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Annual interest rate (%)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="100"
                    required
                    value={interestRatePct}
                    onChange={(e) => setInterestRatePct(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-sm font-medium">
                    Tenor (months, 3 to 120)
                  </label>
                  <input
                    type="number"
                    min="3"
                    max="120"
                    required
                    value={tenorMonths}
                    onChange={(e) => setTenorMonths(e.target.value)}
                    className="w-full rounded-md border border-[var(--border-default)] px-3 py-2 font-mono text-sm tabular-nums"
                  />
                </div>
              </div>
            </section>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-4 py-3 text-sm text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <div className="flex justify-end gap-3">
              <Link
                href="/dashboard"
                className="rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-2.5 text-sm font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]"
              >
                Cancel
              </Link>
              <button
                type="submit"
                disabled={loading}
                className="rounded-md bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-hover)] disabled:opacity-60"
              >
                {loading
                  ? "Calculating & Saving..."
                  : editId
                    ? "Recalculate & Update Assessment"
                    : "Calculate & Submit Assessment"}
              </button>
            </div>
          </form>
        )}
      </div>
    </AppShell>
  );
}

export default function NewAssessmentPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading form...</div>}>
      <AssessmentFormContent />
    </Suspense>
  );
}

