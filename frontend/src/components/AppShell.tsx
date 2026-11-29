"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ClipboardCheck,
  FilePlus2,
  LayoutDashboard,
  Leaf,
  LogOut,
} from "lucide-react";

import { clearSession } from "@/lib/api";
import type { UserProfile } from "@/types/api";

interface AppShellProps {
  user: UserProfile | null;
  children: React.ReactNode;
}

export function AppShell({ user, children }: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();

  function handleLogout() {
    clearSession();
    router.push("/");
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-page)] text-[var(--text-primary)]">
      <header className="border-b border-[var(--border-default)] bg-[var(--bg-surface)]">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <Link
              href={user ? (user.role === "reviewer" ? "/reviewer" : "/dashboard") : "/"}
              className="flex items-center gap-2 font-semibold tracking-tight text-[var(--text-primary)]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-[var(--brand-primary)] text-white">
                <Leaf className="h-4 w-4" strokeWidth={1.75} />
              </span>
              <span className="text-base">Resora</span>
            </Link>

            {user && (
              <nav className="flex items-center gap-1 sm:gap-2">
                {user.role !== "reviewer" && (
                  <>
                    <Link
                      href="/dashboard"
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                        pathname === "/dashboard"
                          ? "bg-[var(--bg-subtle)] text-[var(--brand-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <LayoutDashboard className="h-4 w-4" strokeWidth={1.75} />
                      <span>Assessments</span>
                    </Link>
                    <Link
                      href="/assessments/new"
                      className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                        pathname === "/assessments/new"
                          ? "bg-[var(--bg-subtle)] text-[var(--brand-primary)]"
                          : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      <FilePlus2 className="h-4 w-4" strokeWidth={1.75} />
                      <span>New Assessment</span>
                    </Link>
                  </>
                )}

                {(user.role === "reviewer" || user.role === "admin") && (
                  <Link
                    href="/reviewer"
                    className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                      pathname === "/reviewer"
                        ? "bg-[var(--bg-subtle)] text-[var(--brand-primary)]"
                        : "text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <ClipboardCheck className="h-4 w-4" strokeWidth={1.75} />
                    <span>Reviewer Queue</span>
                  </Link>
                )}
              </nav>
            )}
          </div>

          {user && (
            <div className="flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {user.full_name}
                </p>
                <p className="text-xs uppercase tracking-wide text-[var(--text-secondary)]">
                  {user.role}
                </p>
              </div>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-surface)] px-3 py-1.5 text-sm font-medium text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]"
              >
                <LogOut className="h-4 w-4" strokeWidth={1.75} />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>

      <footer className="border-t border-[var(--border-default)] bg-[var(--bg-surface)] py-4">
        <div className="mx-auto flex max-w-6xl flex-col gap-1 px-4 text-xs text-[var(--text-secondary)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p>
            Resora is a decision-support platform. Projected resource savings and DSCR estimates do not guarantee loan approval or actual savings.
          </p>
          <p>
            Benchmark source: World Bank Enterprise Surveys &amp; Global Findex (CC BY 4.0).
          </p>
        </div>
      </footer>
    </div>
  );
}

