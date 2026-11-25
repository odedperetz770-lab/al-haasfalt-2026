import type { CommunicationMessage } from "../customer-communication/models";
import { classifyIncomingMessage, evaluateAutomationPermission, evaluateHumanHandoff } from "../customer-communication/rules";
import type { CustomerAssociationCandidate, CustomerAssociationResult, GmailIngestionResult, GmailThreadLink } from "./models";

const exactReference = (text: string, values: readonly string[] = []) => values.find((value) => value.length >= 4 && text.includes(value));
export function associateGmailMessage(message: CommunicationMessage, candidates: readonly CustomerAssociationCandidate[], links: readonly GmailThreadLink[]): CustomerAssociationResult {
  const linked = links.find((link) => link.gmailThreadId === message.threadId && link.customerId);
  if (linked) return { customerId: linked.customerId, requestId: linked.requestId, orderId: linked.orderId, confidence: 1, method: "thread-link", manualReviewRequired: false, reason: "Existing Gmail thread link." };
  const text = `${message.subject ?? ""}\n${message.body}`;
  const provider = candidates.find((c) => c.knownProviderMessageIds?.includes(message.providerReference ?? ""));
  if (provider) return { customerId: provider.customerId, confidence: 1, method: "provider-reference", manualReviewRequired: false, reason: "Known provider message reference." };
  const requestMatches = candidates.flatMap((c) => exactReference(text, c.requestIds) ? [c] : []);
  if (requestMatches.length === 1) return { customerId: requestMatches[0].customerId, requestId: exactReference(text, requestMatches[0].requestIds), confidence: .98, method: "request-reference", manualReviewRequired: false, reason: "Unique request identifier in message." };
  const sender = message.sender.address.toLowerCase(); const emailMatches = candidates.filter((c) => c.email?.toLowerCase() === sender);
  if (emailMatches.length === 1) return { customerId: emailMatches[0].customerId, confidence: .9, method: "exact-email", manualReviewRequired: false, reason: "Unique exact customer email." };
  return { confidence: 0, method: "none", manualReviewRequired: true, reason: "No strong unique operational association; names are intentionally ignored." };
}

export function ingestGmailMessage(message: CommunicationMessage, candidates: readonly CustomerAssociationCandidate[], links: readonly GmailThreadLink[], now = new Date().toISOString()): GmailIngestionResult {
  const association = associateGmailMessage(message, candidates, links); const classification = classifyIncomingMessage(message);
  const explicitHumanRequest = /(?:אדם|נציג|עודד|human|person)/iu.test(`${message.subject ?? ""} ${message.body}`);
  const handoff = evaluateHumanHandoff({ classification, explicitHumanRequest, privacyConcern: classification.category === "legal-privacy" });
  const permission = evaluateAutomationPermission({ action: "reply", confidence: classification.confidence, category: classification.category, handoff });
  const unknown = association.manualReviewRequired;
  if (unknown) { handoff.required = true; handoff.priority = "high"; handoff.reason = association.reason; handoff.customerFacingState = "under-review"; }
  return { message: { ...message, customerId: association.customerId, requestId: association.requestId, classification }, association, classification, handoff, suggestedLabelIds: [...new Set([...classification.suggestedLabelIds, ...(unknown ? ["manual-review"] : [])])], autoResponseAllowed: !unknown && permission.allowed, timeline: association.customerId ? [{ id: `timeline:${message.id}`, customerId: association.customerId, timestamp: now, eventType: "email-received", source: "gmail", requestId: association.requestId, channel: "gmail", summary: "Customer email received.", metadata: { category: classification.category, confidence: classification.confidence }, actor: { type: "customer", id: association.customerId }, execution: "automated", evidenceReference: message.providerReference, correlationId: `gmail:${message.providerReference ?? message.id}` }] : [], audit: [{ id: `audit:${message.id}`, timestamp: now, actor: { type: "system" }, action: "gmail-message-classified", reason: `${association.reason} ${classification.reason}`, ruleId: classification.ruleId, correlationId: `gmail:${message.providerReference ?? message.id}`, providerReference: message.providerReference }] };
}
