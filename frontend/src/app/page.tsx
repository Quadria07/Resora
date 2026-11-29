"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, ShieldCheck } from "lucide-react";

import { AppShell } from "@/components/AppShell";
import { api, getStoredUser, saveSession } from "@/lib/api";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const existing = getStoredUser();
    if (existing) {
      router.replace(existing.role === "reviewer" ? "/reviewer" : "/dashboard");
    }
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const resp =
        mode === "login"
          ? await api.login(email, password)
          : await api.register(email, password, fullName);
      saveSession(resp);
      router.push(resp.user.role === "reviewer" ? "/reviewer" : "/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(role: "applicant" | "reviewer") {
    setMode("login");
    setError(null);
    if (role === "applicant") {
      setEmail("applicant@resora.demo");
      setPassword("ResoraDemo123!");
    } else {
      setEmail("reviewer@resora.demo");
      setPassword("ResoraReview123!");
    }
  }

  return (
    <AppShell user={null}>
      <div className="grid gap-10 lg:grid-cols-12 lg:items-start lg:py-6">
        <section className="space-y-6 lg:col-span-7">
          <div className="space-y-3">
            <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary)] sm:text-4xl">
              Quantify MSME resource savings and financing affordability in one transparent assessment.
            </h1>
            <p className="max-w-[68ch] text-base leading-relaxed text-[var(--text-secondary)]">
              Resora helps small and medium businesses model efficiency upgrades across electricity, diesel fuel, water, and raw materials, translating operational reductions into deterministic cashflow and Debt Service Coverage Ratio (DSCR) evidence for financing reviewers.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)]">
                <CheckCircle2 className="h-4 w-4" strokeWidth={1.75} />
                <span>Deterministic Cashflow &amp; DSCR</span>
              </div>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Exact minor-unit calculations for monthly savings, payback period, loan amortization, and Conservative / Base / Stress scenarios.
              </p>
            </div>
            <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-4">
              <div className="flex items-center gap-2 text-sm font-semibold text-[var(--brand-primary)]">
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                <span>Provenance &amp; Audit Trail</span>
              </div>
              <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
                Separates user inputs, equipment quotes, World Bank benchmarks, and projected outputs with role-based review decisions.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-subtle)] p-4 text-sm text-[var(--text-secondary)]">
            <strong className="font-medium text-[var(--text-primary)]">
              Decision-Support Scope:
            </strong>{" "}
            Resora does not automatically approve loans, guarantee financing, or claim that efficiency improvements eliminate credit risk.
          </div>
        </section>

        <section className="rounded-lg border border-[var(--border-default)] bg-[var(--bg-surface)] p-6 shadow-sm lg:col-span-5">
          <div className="mb-5 flex border-b border-[var(--border-default)]">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`flex-1 pb-2.5 text-sm font-medium transition-colors ${
                mode === "login"
                  ? "border-b-2 border-[var(--brand-primary)] text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`flex-1 pb-2.5 text-sm font-medium transition-colors ${
                mode === "register"
                  ? "border-b-2 border-[var(--brand-primary)] text-[var(--brand-primary)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              Create MSME account
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === "register" && (
              <div>
                <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
                  Full name
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Amina Okafor"
                  className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60"
                />
              </div>
            )}

            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
                Email address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@business.com"
                className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60"
              />
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-[var(--text-primary)]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60"
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-md border border-[#FECACA] bg-[#FEE2E2] px-3 py-2 text-sm text-[#991B1B]"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[var(--brand-hover)] disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span>
                {loading
                  ? "Authenticating..."
                  : mode === "login"
                    ? "Sign in to Resora"
                    : "Create account and continue"}
              </span>
              <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
            </button>
          </form>

          <div className="mt-6 border-t border-[var(--border-default)] pt-4">
            <p className="mb-2.5 text-xs font-medium uppercase tracking-wide text-[var(--text-secondary)]">
              Demo Credentials (Hypothetical Seed Accounts)
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillDemo("applicant")}
                className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--border-default)]"
              >
                Fill Applicant Demo
              </button>
              <button
                type="button"
                onClick={() => fillDemo("reviewer")}
                className="rounded-md border border-[var(--border-default)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--border-default)]"
              >
                Fill Reviewer Demo
              </button>
            </div>
          </div>
        </section>
      </div>
    </AppShell>
  );
}
