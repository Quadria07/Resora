import type {
  AssessmentCreateRequest,
  AssessmentDetail,
  AssessmentStatus,
  AssessmentSummary,
  AuditEventResponse,
  CountryBenchmarksResponse,
  InclusionInsightsResponse,
  ReviewDecisionRequest,
  ReviewDecisionResponse,
  TokenResponse,
  UserProfile,
} from "@/types/api";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000";

const TOKEN_KEY = "resora_access_token";
const USER_KEY = "resora_user";

export function saveSession(tokenResponse: TokenResponse): void {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, tokenResponse.access_token);
  localStorage.setItem(USER_KEY, JSON.stringify(tokenResponse.user));
}

export function clearSession(): void {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): UserProfile | null {
  if (typeof window === "undefined") return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as UserProfile;
  } catch {
    return null;
  }
}

export function formatMoneyMinor(minor: number, currencyCode: string): string {
  const major = minor / 100;
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currencyCode,
      maximumFractionDigits: 2,
    }).format(major);
  } catch {
    return `${currencyCode} ${major.toLocaleString("en-US", { maximumFractionDigits: 2 })}`;
  }
}

export function formatDscr(value: string | null): string {
  if (value === null || value === undefined) return "No Debt";
  const num = Number(value);
  if (Number.isNaN(num)) return value;
  return `${num.toFixed(2)}x`;
}

async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  withAuth = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body) {
    headers.set("Content-Type", "application/json");
  }
  if (withAuth) {
    const token = getToken();
    if (token) {
      headers.set("Authorization", `Bearer ${token}`);
    }
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === "string") {
        message = errBody.detail;
      } else if (Array.isArray(errBody?.detail)) {
        message = errBody.detail
          .map((d: { loc?: unknown[]; msg?: string }) =>
            d?.loc ? `${d.loc.slice(-1)[0]}: ${d.msg}` : d?.msg
          )
          .filter(Boolean)
          .join("; ");
      }
    } catch {
      // keep fallback message
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const api = {
  login: (email: string, password: string) =>
    apiFetch<TokenResponse>(
      "/api/v1/auth/login",
      { method: "POST", body: JSON.stringify({ email, password }) },
      false
    ),

  register: (email: string, password: string, full_name: string) =>
    apiFetch<TokenResponse>(
      "/api/v1/auth/register",
      { method: "POST", body: JSON.stringify({ email, password, full_name }) },
      false
    ),

  me: () => apiFetch<UserProfile>("/api/v1/auth/me"),

  listAssessments: (status?: AssessmentStatus) =>
    apiFetch<AssessmentSummary[]>(
      status ? `/api/v1/assessments?status=${encodeURIComponent(status)}` : "/api/v1/assessments"
    ),

  getAssessment: (id: string) =>
    apiFetch<AssessmentDetail>(`/api/v1/assessments/${encodeURIComponent(id)}`),

  createAssessment: (payload: AssessmentCreateRequest) =>
    apiFetch<AssessmentDetail>("/api/v1/assessments", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateAssessment: (id: string, payload: AssessmentCreateRequest) =>
    apiFetch<AssessmentDetail>(`/api/v1/assessments/${encodeURIComponent(id)}`, {
      method: "PUT",
      body: JSON.stringify(payload),
    }),

  recordDecision: (id: string, payload: ReviewDecisionRequest) =>
    apiFetch<ReviewDecisionResponse>(
      `/api/v1/assessments/${encodeURIComponent(id)}/decisions`,
      { method: "POST", body: JSON.stringify(payload) }
    ),

  getAuditLog: (id: string) =>
    apiFetch<AuditEventResponse[]>(
      `/api/v1/assessments/${encodeURIComponent(id)}/audit`
    ),

  getCountryBenchmarks: (iso3: string) =>
    apiFetch<CountryBenchmarksResponse>(
      `/api/v1/benchmarks/countries/${encodeURIComponent(iso3)}`
    ),

  getInclusionInsights: (countryIso3?: string) =>
    apiFetch<InclusionInsightsResponse>(
      countryIso3
        ? `/api/v1/ml/inclusion-insights?country_iso3=${encodeURIComponent(countryIso3)}`
        : "/api/v1/ml/inclusion-insights"
    ),
};

