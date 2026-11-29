export type UserRole = "applicant" | "reviewer" | "admin";
export type ResourceType = "electricity" | "diesel" | "water" | "materials";
export type ProvenanceTag =
  | "USER_PROVIDED"
  | "EQUIPMENT_QUOTE"
  | "BENCHMARK_CONTEXT"
  | "PROJECTED";
export type AssessmentStatus =
  | "SUBMITTED"
  | "NEEDS_INFO"
  | "RECOMMENDED"
  | "DECLINED";
export type ReviewDecisionValue = "NEEDS_INFO" | "RECOMMENDED" | "DECLINED";

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: UserProfile;
}

export interface ResourceItemCreate {
  resource_type: ResourceType;
  unit_label: string;
  current_monthly_units: string;
  current_monthly_spend_minor: number;
  proposed_efficiency_gain_pct: string;
  investment_cost_minor: number;
}

export interface AssessmentCreateRequest {
  business_name: string;
  sector: string;
  country_iso3: string;
  currency_code: string;
  monthly_revenue_minor: number;
  monthly_opex_minor: number;
  existing_monthly_debt_service_minor: number;
  existing_total_debt_minor: number;
  proposed_financing_amount_minor: number;
  annual_interest_rate_pct: string;
  tenor_months: number;
  resource_items: ResourceItemCreate[];
}

export interface ScenarioOutcome {
  scenario_name: string;
  efficiency_realization_pct: number;
  opex_stress_pct: number;
  total_monthly_savings_minor: number;
  proposed_monthly_debt_service_minor: number;
  net_monthly_cashflow_delta_minor: number;
  dscr_post: string | null;
}

export interface ResourceItemResult extends ResourceItemCreate {
  id: string;
  projected_units_saved: string;
  projected_units_after: string;
  monthly_savings_minor: number;
  annual_savings_minor: number;
}

export interface ScorecardResult {
  score: number;
  tier: string;
  method: string;
  drivers: string[];
  disclaimer: string;
}

export interface AssessmentSummary {
  id: string;
  business_name: string;
  sector: string;
  country_iso3: string;
  currency_code: string;
  status: AssessmentStatus;
  dscr_baseline: string | null;
  dscr_post_base: string | null;
  total_monthly_savings_minor: number;
  screening_score: number;
  created_at: string;
}

export interface AssessmentDetail extends AssessmentSummary {
  owner_user_id: string;
  monthly_revenue_minor: number;
  monthly_opex_minor: number;
  existing_monthly_debt_service_minor: number;
  existing_total_debt_minor: number;
  proposed_financing_amount_minor: number;
  annual_interest_rate_pct: string;
  tenor_months: number;
  total_investment_cost_minor: number;
  total_annual_savings_minor: number;
  proposed_monthly_debt_service_minor: number;
  net_monthly_cashflow_delta_minor: number;
  simple_payback_months: string | null;
  resource_items: ResourceItemResult[];
  scenarios: ScenarioOutcome[];
  scorecard: ScorecardResult;
  provenance_notes: Record<string, ProvenanceTag>;
}

export interface ReviewDecisionRequest {
  decision: ReviewDecisionValue;
  rationale: string;
}

export interface ReviewDecisionResponse {
  id: string;
  assessment_id: string;
  reviewer_id: string;
  decision: ReviewDecisionValue;
  rationale: string;
  created_at: string;
}

export interface AuditEventResponse {
  id: string;
  assessment_id: string;
  actor_id: string;
  event_type: string;
  prev_hash: string;
  event_hash: string;
  chain_valid: boolean;
  created_at: string;
}

export interface OutageBenchmarkResponse {
  country_iso3: string;
  country_name: string;
  year: number;
  indicator_id: string;
  indicator_name: string;
  value: string;
  provenance: ProvenanceTag;
  source_attribution: string;
}

export interface CountryBenchmarksResponse {
  country_iso3: string;
  available: boolean;
  message?: string | null;
  indicators: OutageBenchmarkResponse[];
  provenance: ProvenanceTag;
  source_attribution: string;
}

export interface InclusionInsightsResponse {
  available: boolean;
  message?: string;
  model_scope?: string;
  target_id?: string;
  target_name?: string;
  dataset_source?: string;
  usable_records?: number;
  unique_countries?: number;
  years_covered?: number[];
  selected_model?: string;
  cv_comparison?: Record<
    string,
    {
      group_cv_r2_mean: number;
      group_cv_r2_std: number;
      group_cv_mae_mean: number;
      group_cv_rmse_mean: number;
    }
  >;
  grouped_holdout_metrics?: {
    holdout_countries: number;
    holdout_rows: number;
    holdout_r2: number;
    holdout_mae: number;
    holdout_rmse: number;
  };
  temporal_holdout_metrics?: {
    train_max_year: number;
    test_years: number[];
    test_rows: number;
    temporal_r2: number;
    temporal_mae: number;
  };
  permutation_importance_on_holdout?: Array<{
    feature_id: string;
    feature_name: string;
    importance_mean: number;
    importance_std: number;
  }>;
  country_context?: {
    country_iso3: string;
    country_name: string;
    latest_year: number;
    actual_account_ownership_pct: number;
    oof_predicted_account_ownership_pct: number;
  } | null;
  limitations?: string[];
}
