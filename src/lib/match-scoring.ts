// Adapts real match_agent_profiles/match_employer_jobs rows to the
// AgentProfile/EmployerJob shapes calculateMatchScore() already expects
// (match-engine.ts) - that scoring function itself is real and correct, it
// was just never fed anything but hardcoded demo data. This file is the
// missing wiring, not a rewrite of the scoring logic.

import { calculateMatchScore, type AgentProfile, type EmployerJob, type MatchScoreResult } from "./match-engine";
import type { MatchAgentProfileRow, MatchEmployerJobRow } from "./match-db";

function parseSalaryNumber(value: string | null): number {
  if (!value) return 0;
  const digits = value.replace(/[^\d]/g, "");
  return digits ? parseInt(digits, 10) : 0;
}

export function agentRowToProfile(row: MatchAgentProfileRow): AgentProfile {
  const languages: string[] = [];
  if ((row.lang_hebrew_read ?? 0) > 0 || (row.lang_hebrew_speak ?? 0) > 0) languages.push("hebrew");
  if ((row.lang_english_read ?? 0) > 0 || (row.lang_english_speak ?? 0) > 0) languages.push("english");
  if ((row.lang_arabic_read ?? 0) > 0 || (row.lang_arabic_speak ?? 0) > 0) languages.push("arabic");
  if ((row.lang_russian_read ?? 0) > 0 || (row.lang_russian_speak ?? 0) > 0) languages.push("russian");

  return {
    region: row.region as AgentProfile["region"],
    categories: row.categories_json ? JSON.parse(row.categories_json) : [],
    customer_type: row.customer_type,
    b2b_exp_years: row.experience_years,
    salary_base_min: parseSalaryNumber(row.salary_expectation),
    has_eshel_policy: Boolean(row.wants_eshel),
    has_license: Boolean(row.license_types_json && JSON.parse(row.license_types_json).length > 0),
    languages,
    cvOnFile: Boolean(row.cv_file_key),
  };
}

export function jobRowToJob(row: MatchEmployerJobRow): EmployerJob {
  let requiredLanguages: string[] = [];
  try {
    if (row.required_languages_json) requiredLanguages = JSON.parse(row.required_languages_json);
  } catch {
    requiredLanguages = [];
  }
  return {
    region: row.region as EmployerJob["region"],
    category: row.category,
    customer_type: row.customer_type,
    min_exp_years: row.min_exp_years,
    salary_base_offered: parseSalaryNumber(row.salary_offered),
    provides_eshel: Boolean(row.provides_eshel),
    // Column exists only after 0023; missing field must not count as "requires license".
    requires_license: row.requires_license === 1,
    required_languages: Array.isArray(requiredLanguages) ? requiredLanguages : [],
  };
}

export function scoreAgentAgainstJob(agent: MatchAgentProfileRow, job: MatchEmployerJobRow): MatchScoreResult {
  return calculateMatchScore(agentRowToProfile(agent), jobRowToJob(job));
}
