export type MatchTerritory = "north" | "center" | "south" | "jerusalem" | "national";

/** Real geographic adjacency used for partial territory credit. Distant pairs get near-zero, not a fake 1.0. */
const ADJACENT: Record<string, string[]> = {
  north: ["center"],
  center: ["north", "south", "jerusalem"],
  south: ["center"],
  jerusalem: ["center"],
};

export interface AgentProfile {
  id?: string;
  region: MatchTerritory;
  categories: string[]; // up to 16 categories
  customer_type: 'b2b' | 'b2c' | 'both';
  b2b_exp_years: number;
  salary_base_min: number; // in ILS
  has_eshel_policy: boolean;
  has_license: boolean;
  languages: string[];
  /** MATCH only: CV uploaded to the MATCH profile. Never a GoReady flag. */
  cvOnFile?: boolean;
}

export interface EmployerJob {
  id?: string;
  region: MatchTerritory;
  category: string;
  customer_type: 'b2b' | 'b2c' | 'both';
  min_exp_years: number;
  salary_base_offered: number;
  provides_eshel: boolean;
  requires_license: boolean;
  required_languages: string[];
}

export interface MatchScoreResult {
  score: number; // 0.0 to 10.0
  percentage: number; // 0% to 100%
  grade: 'EXCELLENT' | 'GOOD' | 'LOW';
  color: 'green' | 'yellow' | 'red';
  labelHebrew: string;
  breakdown: {
    territoryScore: number; // Max 2.5
    categoryCustomerTypeScore: number; // Max 2.5
    experienceLicenseLanguageScore: number; // Max 2.0
    salaryPerksScore: number; // Max 1.5
    videoVerificationScore: number; // Max 1.5
  };
}

export interface Candidate {
  id?: string;
  territory: string;
  industry: string;
  years_experience: number;
  has_active_portfolio: boolean;
  achievements?: string[];
  current_company_masked?: string;
}

export interface EmployerRequest {
  id?: string;
  company_name: string;
  contact_person: string;
  contact_email: string;
  required_territory: string;
  required_industry: string;
  min_years_experience: number;
  requires_active_portfolio: boolean;
  job_description?: string;
}

export interface CandidateMatchResult {
  score: number;
  is_hot_match: boolean;
  breakdown: { territoryScore: number; industryScore: number; experienceScore: number; bonusScore: number };
}

export function isAdjacentTerritory(t1: string, t2: string): boolean {
  const adjacent: Record<string, string[]> = {
    'north': ['center'],
    'center': ['north', 'shfela', 'jerusalem'],
    'shfela': ['center', 'south', 'jerusalem'],
    'south': ['shfela'],
    'jerusalem': ['center', 'shfela']
  };
  return adjacent[t1]?.includes(t2) || false;
}

export function isRelatedIndustry(i1: string, i2: string): boolean {
  const related: Record<string, string[]> = {
    'ceramics': ['sanitary', 'building_materials', 'coatings'],
    'sanitary': ['ceramics', 'plumbing', 'hardware'],
    'tools': ['machining_cnc', 'hardware', 'heavy_equipment'],
    'building_materials': ['ceramics', 'metals', 'coatings'],
    'automotive': ['lubricants_fuels', 'heavy_equipment', 'two_wheel']
  };
  return related[i1]?.includes(i2) || false;
}

export function createShadowProfile(candidate: Candidate) {
  return {
    anonymous_id: `סוכן #${(candidate.id || 'TEMP').slice(0, 6).toUpperCase()}`,
    territory: getTerritoryLabel(candidate.territory),
    industry: candidate.industry,
    years_experience: candidate.years_experience,
    achievements: candidate.achievements || [],
    current_company_description: candidate.current_company_masked || 'חברה פעילה בענף'
  };
}

function getTerritoryLabel(t: string): string {
  const map: Record<string, string> = {
    'north': 'צפון הארץ',
    'center': 'מרכז ושרון',
    'shfela': 'שפלה ומישור החוף',
    'south': 'דרום הארץ',
    'jerusalem': 'ירושלים והסביבה'
  };
  return map[t] || t;
}

export function calculateMatchScore(candidate: Candidate, employer: EmployerRequest): CandidateMatchResult;
export function calculateMatchScore(agent: AgentProfile, job: EmployerJob): MatchScoreResult;
export function calculateMatchScore(first: any, second: any): any {
  // Check if call matches Candidate / EmployerRequest signature
  if ('territory' in first || 'required_territory' in second) {
    const candidate = first as Candidate;
    const employer = second as EmployerRequest;

    // 1. התאמת טריטוריה (עד 40 נקודות)
    let territoryScore = 0;
    if (candidate.territory === employer.required_territory) {
      territoryScore = 40;
    } else if (isAdjacentTerritory(candidate.territory, employer.required_territory)) {
      territoryScore = 20;
    }

    // 2. התאמת ענף מתוך 16 הקטגוריות המסחריות (עד 35 נקודות)
    let industryScore = 0;
    if (candidate.industry === employer.required_industry) {
      industryScore = 35;
    } else if (isRelatedIndustry(candidate.industry, employer.required_industry)) {
      industryScore = 20;
    }

    // 3. ניסיון מקצועי (עד 15 נקודות - ניסיון עודף מקבל ניקוד מלא)
    let experienceScore = 0;
    if (candidate.years_experience >= employer.min_years_experience) {
      experienceScore = 15;
    } else {
      const gap = employer.min_years_experience - candidate.years_experience;
      if (gap === 1) experienceScore = 10;
      else if (gap === 2) experienceScore = 5;
      else experienceScore = 0;
    }

    // 4. בונוס תיק לקוחות פעיל בשטח (10 נקודות)
    let bonusScore = 0;
    if (candidate.has_active_portfolio && employer.requires_active_portfolio) {
      bonusScore = 10;
    }

    const totalScore = Math.min(territoryScore + industryScore + experienceScore + bonusScore, 100);

    return {
      score: totalScore,
      is_hot_match: totalScore >= 85,
      breakdown: { territoryScore, industryScore, experienceScore, bonusScore }
    };
  }

  // Original ASPHALT 5-Vector Weighted Engine
  const agent = first as AgentProfile;
  const job = second as EmployerJob;
  // Vector 1: Territory / Region overlap (25% = Max 2.5 pts)
  let territoryScore = 0;
  if (agent.region === "national" || job.region === "national") {
    territoryScore = agent.region === job.region ? 2.5 : 2.0;
  } else if (agent.region === job.region) {
    territoryScore = 2.5;
  } else if (ADJACENT[agent.region]?.includes(job.region)) {
    territoryScore = 1.2;
  } else {
    territoryScore = 0.2;
  }

  // Vector 2: Category (1-16) & Customer Type B2B/B2C overlap (25% = Max 2.5 pts)
  let categoryScore = 0;
  if (agent.categories.includes(job.category)) {
    categoryScore += 1.5;
  } else if (agent.categories.length > 0) {
    categoryScore += 0.5;
  }

  if (agent.customer_type === job.customer_type || agent.customer_type === 'both' || job.customer_type === 'both') {
    categoryScore += 1.0;
  } else {
    categoryScore += 0.3;
  }
  const categoryCustomerTypeScore = Math.min(2.5, categoryScore);

  // Vector 3: Experience, Languages & Driver's License (20% = Max 2.0 pts)
  let expScore = 0;
  if (agent.b2b_exp_years >= job.min_exp_years) {
    expScore += 1.0;
  } else if (agent.b2b_exp_years > 0) {
    expScore += 0.5;
  }

  if (job.requires_license ? agent.has_license : true) {
    expScore += 0.5;
  }

  const langOverlap = job.required_languages.filter(l => agent.languages.includes(l));
  if (job.required_languages.length === 0 || langOverlap.length >= job.required_languages.length) {
    expScore += 0.5;
  } else if (langOverlap.length > 0) {
    expScore += 0.25;
  }
  const experienceLicenseLanguageScore = Math.min(2.0, expScore);

  // Vector 4: Salary Expectations & Perks / Eshel (15% = Max 1.5 pts)
  let salaryScore = 0;
  if (job.salary_base_offered >= agent.salary_base_min) {
    salaryScore += 1.0;
  } else if (job.salary_base_offered >= agent.salary_base_min * 0.85) {
    salaryScore += 0.6;
  }

  if (agent.has_eshel_policy === job.provides_eshel) {
    salaryScore += 0.5;
  } else {
    salaryScore += 0.25;
  }
  const salaryPerksScore = Math.min(1.5, salaryScore);

  // Vector 5: CV on MATCH file (15% = Max 1.5 pts). Isolated from GoReady.
  const videoVerificationScore = agent.cvOnFile ? 1.5 : 0.4;

  // Total calculation
  const rawTotal = territoryScore + categoryCustomerTypeScore + experienceLicenseLanguageScore + salaryPerksScore + videoVerificationScore;
  const score = Math.round(Math.min(10.0, Math.max(0.0, rawTotal)) * 10) / 10;
  const percentage = Math.round((score / 10) * 100);

  let grade: 'EXCELLENT' | 'GOOD' | 'LOW' = 'LOW';
  let color: 'green' | 'yellow' | 'red' = 'red';
  let labelHebrew = 'התאמה נמוכה 🔴';

  if (score >= 8.0) {
    grade = 'EXCELLENT';
    color = 'green';
    labelHebrew = 'התאמה גבוהה מאוד 🟢';
  } else if (score >= 6.0) {
    grade = 'GOOD';
    color = 'yellow';
    labelHebrew = 'התאמה בינונית/טובה 🟡';
  }

  return {
    score,
    percentage,
    grade,
    color,
    labelHebrew,
    breakdown: {
      territoryScore,
      categoryCustomerTypeScore,
      experienceLicenseLanguageScore,
      salaryPerksScore,
      videoVerificationScore,
    },
  };
}

export const D1_SCHEMA_SMART_MATCH = `
CREATE TABLE IF NOT EXISTS agents_profiles (
  id TEXT PRIMARY KEY,
  region TEXT NOT NULL,
  categories_json TEXT NOT NULL,
  customer_type TEXT DEFAULT 'b2b',
  b2b_exp_years INTEGER DEFAULT 0,
  salary_base_min INTEGER DEFAULT 0,
  has_eshel_policy BOOLEAN DEFAULT 1,
  has_license BOOLEAN DEFAULT 1,
  languages_json TEXT,
  cv_on_file BOOLEAN DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employers_jobs (
  id TEXT PRIMARY KEY,
  region TEXT NOT NULL,
  category TEXT NOT NULL,
  customer_type TEXT DEFAULT 'b2b',
  min_exp_years INTEGER DEFAULT 0,
  salary_base_offered INTEGER DEFAULT 0,
  provides_eshel BOOLEAN DEFAULT 1,
  requires_license BOOLEAN DEFAULT 1,
  required_languages_json TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
`;

export const D1_SCHEMA_MATCH_V2 = `
CREATE TABLE IF NOT EXISTS match_candidates (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now')),
    is_active INTEGER DEFAULT 1,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT NOT NULL,
    territory TEXT NOT NULL,
    industry TEXT NOT NULL,
    years_experience INTEGER NOT NULL,
    has_active_portfolio INTEGER DEFAULT 0,
    achievements TEXT,
    current_company_masked TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS match_employer_requests (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now')),
    is_active INTEGER DEFAULT 1,
    company_name TEXT NOT NULL,
    contact_person TEXT NOT NULL,
    contact_email TEXT NOT NULL,
    required_territory TEXT NOT NULL,
    required_industry TEXT NOT NULL,
    min_years_experience INTEGER NOT NULL,
    requires_active_portfolio INTEGER DEFAULT 0,
    job_description TEXT
);

CREATE TABLE IF NOT EXISTS match_results (
    id TEXT PRIMARY KEY,
    created_at TEXT DEFAULT (datetime('now')),
    candidate_id TEXT NOT NULL,
    employer_request_id TEXT NOT NULL,
    match_score INTEGER NOT NULL,
    status TEXT DEFAULT 'pending',
    FOREIGN KEY(candidate_id) REFERENCES match_candidates(id),
    FOREIGN KEY(employer_request_id) REFERENCES match_employer_requests(id)
);
`;

