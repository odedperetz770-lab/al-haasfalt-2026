import {
  ZODIAC_CAREER_MATRIX,
  getZodiacCareerProfile,
  getZodiacActionGuidance,
  mapActionToDilemmaKey,
} from "./zodiac-career-matrix.ts";

function assert(cond: unknown, message: string) {
  if (!cond) throw new Error(message);
}

assert(ZODIAC_CAREER_MATRIX.length === 12, "Matrix must have exactly 12 zodiac signs");

const expectedSignsHe = [
  "טלה", "שור", "תאומים", "סרטן", "אריה", "בתולה",
  "מאזניים", "עקרב", "קשת", "גדי", "דלי", "דגים"
];

for (const sign of expectedSignsHe) {
  const profile = getZodiacCareerProfile(sign);
  assert(profile !== undefined, `Missing profile for sign: ${sign}`);
  if (!profile) continue;
  assert(profile.sign_he === sign, `Profile sign_he mismatch for ${sign}`);
  assert(profile.sales_archetype.length > 0, `Profile sales_archetype missing for ${sign}`);
  assert(profile.sales_style.length > 0, `Profile sales_style missing for ${sign}`);
  assert(profile.strengths.length === 3, `Profile must have exactly 3 strengths for ${sign}`);
  assert(profile.blindspots.length === 3, `Profile must have exactly 3 blindspots for ${sign}`);
  assert(profile.ideal_sectors.length > 0, `Profile ideal_sectors missing for ${sign}`);
  assert(profile.compensation_preference.length > 0, `Profile compensation_preference missing for ${sign}`);
  assert(Boolean(profile.dilemma_guidance.job_change), `Missing job_change dilemma guidance for ${sign}`);
  assert(Boolean(profile.dilemma_guidance.contract_signing), `Missing contract_signing dilemma guidance for ${sign}`);
  assert(Boolean(profile.dilemma_guidance.salary_negotiation), `Missing salary_negotiation dilemma guidance for ${sign}`);
  assert(Boolean(profile.dilemma_guidance.new_venture), `Missing new_venture dilemma guidance for ${sign}`);
}

// Check English name lookup
assert(getZodiacCareerProfile("Aries")?.sign_he === "טלה", "Aries lookup failed");
assert(getZodiacCareerProfile("scorpio")?.sign_he === "עקרב", "Scorpio lookup failed");
assert(getZodiacCareerProfile("קשת")?.sign_en === "Sagittarius", "Sagittarius lookup failed");

// Check dilemma mappings
assert(mapActionToDilemmaKey("job_change") === "job_change", "job_change map failed");
assert(mapActionToDilemmaKey("sign_contract") === "contract_signing", "sign_contract map failed");
assert(mapActionToDilemmaKey("raise") === "salary_negotiation", "raise map failed");
assert(mapActionToDilemmaKey("negotiation") === "salary_negotiation", "negotiation map failed");
assert(mapActionToDilemmaKey("new_route") === "new_venture", "new_route map failed");

// Check action guidance
const ariesGuidance = getZodiacActionGuidance("טלה", "job_change");
assert(ariesGuidance?.includes("עצמאות בשטח"), "Aries job_change guidance mismatch");

const taurusContractGuidance = getZodiacActionGuidance("שור", "sign_contract");
assert(taurusContractGuidance?.includes("סוציאליים"), "Taurus contract guidance mismatch");
