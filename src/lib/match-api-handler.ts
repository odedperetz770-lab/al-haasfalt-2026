// Isolated API handler for /api/matches (Cloudflare D1 / SQLite)
//
// NOT WIRED INTO src/worker.ts ON PURPOSE. It reads every active candidate and
// employer request with no session check, ignores company confidentiality, and
// computes matches for whichever row happens to be first - so even behind a
// login it would show one user's matches to everyone. The dashboard uses the
// session-scoped /api/match/dashboard (src/lib/match-platform/router.ts)
// instead. See src/worker-routing.test.ts.
import { calculateMatchScore, createShadowProfile, type Candidate, type EmployerRequest } from "./match-engine";

export async function handleApiMatches(db: any): Promise<Response> {
  try {
    // 1. Fetch active candidates
    const candidatesRes = await db.prepare(`
      SELECT id, full_name, phone, email, territory, industry, years_experience, has_active_portfolio, achievements, current_company_masked
      FROM match_candidates
      WHERE is_active = 1
      ORDER BY created_at DESC
      LIMIT 50
    `).all().catch(() => ({ results: [] }));

    // 2. Fetch active employer requests
    const employersRes = await db.prepare(`
      SELECT id, company_name, contact_person, contact_email, required_territory, required_industry, min_years_experience, requires_active_portfolio, job_description
      FROM match_employer_requests
      WHERE is_active = 1
      ORDER BY created_at DESC
      LIMIT 50
    `).all().catch(() => ({ results: [] }));

    const rawCandidates = (candidatesRes?.results || []) as any[];
    const rawEmployers = (employersRes?.results || []) as any[];

    // Convert raw DB rows into typed models
    const candidates: Candidate[] = rawCandidates.map((r) => {
      let achievements: string[] = [];
      if (r.achievements) {
        try {
          achievements = typeof r.achievements === "string" ? JSON.parse(r.achievements) : r.achievements;
        } catch {
          achievements = [String(r.achievements)];
        }
      }
      return {
        id: r.id,
        territory: r.territory,
        industry: r.industry,
        years_experience: Number(r.years_experience || 0),
        has_active_portfolio: Boolean(r.has_active_portfolio),
        achievements,
        current_company_masked: r.current_company_masked,
      };
    });

    const employers: EmployerRequest[] = rawEmployers.map((r) => ({
      id: r.id,
      company_name: r.company_name,
      contact_person: r.contact_person,
      contact_email: r.contact_email,
      required_territory: r.required_territory,
      required_industry: r.required_industry,
      min_years_experience: Number(r.min_years_experience || 0),
      requires_active_portfolio: Boolean(r.requires_active_portfolio),
      job_description: r.job_description,
    }));

    // Generate real matches for candidate view
    const candidateRealMatches: any[] = [];
    if (candidates.length > 0 && employers.length > 0) {
      const topCand = candidates[0];
      for (const emp of employers) {
        const match = calculateMatchScore(topCand, emp);
        if (match.score >= 50) {
          candidateRealMatches.push({
            id: `real_emp_${emp.id}`,
            isReal: true,
            score: match.score,
            isHot: match.is_hot_match,
            title: emp.company_name,
            region: emp.required_territory,
            industry: emp.required_industry,
            exp: `${emp.min_years_experience}+ שנות ניסיון`,
            requirements: emp.job_description ? [emp.job_description] : ["התאמה גבוהה לדרישות הטריטוריה והענף"],
            actionText: "צפה בפרטי המשרה",
          });
        }
      }
    }

    // Generate real matches for employer view
    const employerRealMatches: any[] = [];
    if (employers.length > 0 && candidates.length > 0) {
      const topEmp = employers[0];
      for (const cand of candidates) {
        const match = calculateMatchScore(cand, topEmp);
        const shadow = createShadowProfile(cand);
        if (match.score >= 50) {
          employerRealMatches.push({
            id: `real_cand_${cand.id}`,
            isReal: true,
            score: match.score,
            isHot: match.is_hot_match,
            title: shadow.anonymous_id,
            region: shadow.territory,
            industry: shadow.industry,
            exp: `${shadow.years_experience} שנות ניסיון`,
            extraTag: cand.has_active_portfolio ? "תיק לקוחות פעיל" : "",
            requirements: shadow.achievements.length > 0 ? shadow.achievements : [`ניסיון של ${shadow.years_experience} שנים ב${shadow.industry}`],
            actionText: "אשר חשיפת פרטי קשר",
          });
        }
      }
    }

    // Sort descending by score
    candidateRealMatches.sort((a, b) => b.score - a.score);
    employerRealMatches.sort((a, b) => b.score - a.score);

    return Response.json({
      ok: true,
      candidate: {
        stats: [
          { label: "התאמות פעילות", value: candidateRealMatches.length, change: "נתוני אמת מהמאגר" },
          { label: "ציון התאמה ממוצע", value: candidateRealMatches.length ? `${Math.round(candidateRealMatches.reduce((acc, m) => acc + m.score, 0) / candidateRealMatches.length)}%` : "0%", change: "מחושב בזמן אמת" },
          { label: "מעסיקים במאגר", value: employers.length, change: "מאומתים ב-D1" },
          { label: "סטטוס פרופיל", value: "פעיל ✓", change: "דיסקרטיות מלאה" },
        ],
        matches: candidateRealMatches,
      },
      employer: {
        stats: [
          { label: "סוכנים במאגר", value: candidates.length, change: "נתוני אמת מהמאגר" },
          { label: "התאמות חמות (85%+)", value: employerRealMatches.filter((m) => m.isHot).length, change: "חישוב מנוע MATCH" },
          { label: "פניות פעילות", value: employers.length, change: "משרות מאומתות" },
          { label: "בקשה פעילה", value: employers[0]?.required_industry || "כללית", change: "מעודכן" },
        ],
        matches: employerRealMatches,
      },
    }, {
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  } catch (err: any) {
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
}
