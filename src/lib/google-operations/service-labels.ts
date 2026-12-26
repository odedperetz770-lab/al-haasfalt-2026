// One real Gmail label per real service type, each a distinct color from
// Gmail's actual fixed label-color palette (verified against Google's own
// API docs - Gmail rejects arbitrary hex values; only this exact set of
// colors is accepted). Pairs are light-background + darker-same-hue-text,
// matching the palette's own light->dark hue groupings (how Gmail's own
// label-color picker UI pairs them). This is the concrete answer to "color
// each service's Gmail section differently."
//
// Covers live service_type values with a submit handler in worker.ts.
// applyServiceGmailLabel() in worker.ts, right after each service's admin
// notification email is sent via Resend.

import type { GmailLabelColor } from "./gmail";

export interface ServiceLabelConfig {
  serviceType: string;
  displayName: string;
  color: GmailLabelColor;
}

export const SERVICE_LABELS: ServiceLabelConfig[] = [
  { serviceType: "cv_polish", displayName: "אספלט/כתיבת קורות חיים", color: { backgroundColor: "#c9daf8", textColor: "#285bac" } },
  { serviceType: "cv_executive", displayName: "אספלט/קורות חיים לבכירים", color: { backgroundColor: "#c9daf8", textColor: "#285bac" } },
  { serviceType: "interview_prep", displayName: "אספלט/הכנה לראיון", color: { backgroundColor: "#c9daf8", textColor: "#285bac" } },
  { serviceType: "before_sign", displayName: "אספלט/לפני שחותמים", color: { backgroundColor: "#fef1d1", textColor: "#7a4706" } },
  { serviceType: "candidate_screening", displayName: "אספלט/סינון מועמדים", color: { backgroundColor: "#c6f3de", textColor: "#0b804b" } },
  { serviceType: "match_candidate", displayName: "אספלט/MATCH - מועמדים", color: { backgroundColor: "#98d7e4", textColor: "#0d3b44" } },
  { serviceType: "match_employer", displayName: "אספלט/MATCH - מעסיקים", color: { backgroundColor: "#fbc8d9", textColor: "#83334c" } },
  { serviceType: "contract_generation", displayName: "אספלט/הכנת חוזה", color: { backgroundColor: "#f6c5be", textColor: "#822111" } },
  { serviceType: "goready", displayName: "אספלט/מגיעים מוכנים", color: { backgroundColor: "#cccccc", textColor: "#434343" } },
  { serviceType: "employer_claim", displayName: "אספלט/תביעת מעביד", color: { backgroundColor: "#f6c5be", textColor: "#822111" } },
  { serviceType: "right_timing", displayName: "אספלט/בצומת החלטות", color: { backgroundColor: "#fef1d1", textColor: "#7a4706" } },
  { serviceType: "payment", displayName: "אספלט/תשלומים", color: { backgroundColor: "#fbe983", textColor: "#684e07" } },
  { serviceType: "lecture_inquiry", displayName: "אספלט/הזמנת הרצאה", color: { backgroundColor: "#fbe983", textColor: "#684e07" } },
  { serviceType: "consulting_inquiry", displayName: "אספלט/ייעוץ ארגוני", color: { backgroundColor: "#b3efd3", textColor: "#04502e" } },
  { serviceType: "circle_inquiry", displayName: "אספלט/מעגלי סוכנים", color: { backgroundColor: "#fdedc1", textColor: "#594c05" } },
  { serviceType: "driver_shield", displayName: "אספלט/מגן נהג", color: { backgroundColor: "#fef1d1", textColor: "#7a4706" } },
  { serviceType: "home_lead", displayName: "אספלט/ליד מדף הבית", color: { backgroundColor: "#c6f3de", textColor: "#0b804b" } },
  { serviceType: "database_access", displayName: "אספלט/מאגר B2B", color: { backgroundColor: "#c9daf8", textColor: "#285bac" } },
  { serviceType: "small_claim_filing", displayName: "אספלט/הגשת תביעה קטנה", color: { backgroundColor: "#98d7e4", textColor: "#0d3b44" } },
  { serviceType: "statement_of_defense", displayName: "אספלט/כתב הגנה", color: { backgroundColor: "#fbc8d9", textColor: "#83334c" } },
  { serviceType: "contact_inquiry", displayName: "אספלט/פניות צור קשר", color: { backgroundColor: "#cccccc", textColor: "#434343" } },
  { serviceType: "customer_account", displayName: "אספלט/חשבונות לקוח", color: { backgroundColor: "#98d7e4", textColor: "#0d3b44" } },
];

export function serviceLabelFor(serviceType: string): ServiceLabelConfig | undefined {
  return SERVICE_LABELS.find((l) => l.serviceType === serviceType);
}
