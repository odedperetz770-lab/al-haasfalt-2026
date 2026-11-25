import type { CommunicationMessage } from "./models";
import { FOLLOW_UP_RULES, scheduleFollowUp } from "./follow-up";
import { purchaseTimelineRecommendation } from "./operations";
import { classifyIncomingMessage, evaluateAutomationPermission, evaluateHumanHandoff, handleDeliveryFailure } from "./rules";
import { transitionMeeting } from "./scheduling";
import { CustomerCommunicationPlatform } from "./platform";

const incoming = (body: string, attachments: CommunicationMessage["attachments"] = []): CommunicationMessage => ({ id: `fixture-${body.length}`, body, bodyFormat: "plain", sender: { address: "customer@example.test" }, recipients: [{ address: "support@example.test" }], direction: "incoming", channel: "email", timestamp: "2026-08-17T09:00:00.000Z", attachments, urgency: "normal", requiresResponse: true, automated: false });
export interface CommunicationExerciseResult { id: string; passed: boolean; detail: string; }
export function runCommunicationExercises(): CommunicationExerciseResult[] {
  const results: CommunicationExerciseResult[] = []; const check = (id: string, condition: boolean, detail: string) => results.push({ id, passed: condition, detail });
  const configuration = CustomerCommunicationPlatform.validateConfiguration(); check("cv-polish-form", Boolean(CustomerCommunicationPlatform.getFlow("cv-polish")?.steps.some((s) => s.event === "form-submitted" && s.acknowledgment)), "CV Polish form acknowledgment exists.");
  check("interview-file", Boolean(CustomerCommunicationPlatform.getFlow("interview-prep")?.steps.some((s) => s.event === "document-received")), "Interview Prep accepts document receipt.");
  const employer = classifyIncomingMessage(incoming("מעסיק מבקש אבחון מועמד")); check("employer-assessment", employer.category === "employer-inquiry" && employer.requiresHumanResponse, employer.reason);
  const question = classifyIncomingMessage(incoming("יש לי שאלה, מתי אפשר לקבל תשובה?")); check("customer-question", question.category === "question" && question.requiresHumanResponse, question.reason);
  const complaint = classifyIncomingMessage(incoming("אני לא מרוצה ורוצה להגיש תלונה")); const complaintHandoff = evaluateHumanHandoff({ classification: complaint }); check("complaint", complaintHandoff.required && !evaluateAutomationPermission({ action: "reply", category: complaint.category, confidence: complaint.confidence, handoff: complaintHandoff }).allowed, complaintHandoff.reason ?? "");
  check("payment-success", purchaseTimelineRecommendation({ event: "payment-successful", orderId: "o1", productCode: "business-database-packs", paymentVerified: true }).safeToConfirm, "Verified payment can be confirmed.");
  check("payment-failure", purchaseTimelineRecommendation({ event: "payment-failed", orderId: "o2", productCode: "cv-polish", paymentVerified: false }).humanReview, "Payment failure requires review.");
  const bounce = handleDeliveryFailure("hard-bounce"); check("hard-bounce", !bounce.retry && bounce.humanHandoff && bounce.customerRecordFlag === "email-invalid", bounce.auditAction);
  const followUp = scheduleFollowUp(FOLLOW_UP_RULES[0], "c1", "corr1", "2026-08-17T09:00:00.000Z", "cv-polish"); check("document-follow-up", followUp.state === "scheduled" && followUp.idempotency.key.includes("corr1"), followUp.scheduledFor);
  const booked = transitionMeeting("awaiting-slot-selection", "booked", "calendar-event-1"); check("meeting-booking", booked.state === "booked" && booked.timelineEvent === "meeting-booked", booked.eventReference ?? "");
  const canceled = transitionMeeting("booked", "canceled"); check("meeting-cancellation", canceled.timelineEvent === "meeting-canceled", canceled.state);
  const unknown = classifyIncomingMessage(incoming("שלום")); const unknownHandoff = evaluateHumanHandoff({ classification: unknown }); check("unknown-low-confidence", unknown.category === "unknown" && unknownHandoff.required && !evaluateAutomationPermission({ action: "reply", category: unknown.category, confidence: unknown.confidence, handoff: unknownHandoff }).allowed, unknown.reason);
  const legal = classifyIncomingMessage(incoming("אני צריך פרשנות משפטית לחוזה")); check("legal-question", legal.category === "legal-privacy" && evaluateAutomationPermission({ action: "reply", category: legal.category, confidence: legal.confidence }).outcome === "blocked", legal.reason);
  check("configuration", configuration.templates.valid && configuration.flows.valid, JSON.stringify(configuration));
  return results;
}
