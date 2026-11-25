// Configuration for the Customer Success & Follow-Up system. Central place
// for timing defaults and response options so they are not hardcoded per
// page/handler, per the approved audit. These are starting defaults, meant
// to be tuned after seeing real customer responses - changing a number here
// does not require touching any handler.
//
// IMPORTANT: no scheduler reads FOLLOW_UP_TIMING_DAYS yet. Sending is
// admin-triggered only in this phase - see the separately-proposed (not
// implemented) Cron Trigger scheduler design in the final report.

/** Days after delivery the first follow-up is targeted for, per service type. */
export const FOLLOW_UP_TIMING_DAYS: Record<string, number> = {
  cv_polish: 8, // "approximately 7-10 days after delivery" per the brief
  cv_executive: 8, // same delivery follow-up window as field-sales CV polish
  interview_prep: 3, // "after the interview period" - no exact number specified, starting estimate
};

/** Stopping condition: at most this many follow-ups per service request, then stop sending. */
export const MAX_FOLLOW_UPS = 2;

export interface FollowUpResponseOption {
  value: string;
  label: string;
  /** True if this response should surface on the admin dashboard as needing Oded's personal attention. */
  requiresAttention: boolean;
}

/**
 * Response paths per service type. Values are the six (CV) / five (interview)
 * paths from the brief - labels are editable copy, not forced Hebrew strings,
 * but the underlying logic (which responses need human attention) matches
 * the brief exactly. "Consult" and "didn't go as wanted" always require
 * attention; routine updates do not.
 */
const CV_FOLLOW_UP_OPTIONS: FollowUpResponseOption[] = [
  { value: "sent_cv", label: "כבר שלחתי את קורות החיים", requiresAttention: false },
  { value: "got_responses", label: "קיבלתי תגובות / פניות", requiresAttention: false },
  { value: "got_interview", label: "קיבלתי ראיון", requiresAttention: false },
  { value: "not_sent_yet", label: "עדיין לא שלחתי", requiresAttention: false },
  { value: "sent_no_response", label: "שלחתי אבל עדיין אין תגובות", requiresAttention: false },
  { value: "want_consult", label: "אני רוצה להתייעץ", requiresAttention: true },
];

export const FOLLOW_UP_RESPONSE_OPTIONS: Record<string, FollowUpResponseOption[]> = {
  cv_polish: CV_FOLLOW_UP_OPTIONS,
  cv_executive: CV_FOLLOW_UP_OPTIONS,
  interview_prep: [
    { value: "went_great", label: "הלך מצוין", requiresAttention: false },
    { value: "went_ok", label: "הלך בסדר", requiresAttention: false },
    { value: "not_as_wanted", label: "לא הלך כמו שרציתי", requiresAttention: true },
    { value: "no_interview_yet", label: "עדיין לא היה ראיון", requiresAttention: false },
    { value: "want_consult", label: "אני רוצה להתייעץ", requiresAttention: true },
  ],
};
