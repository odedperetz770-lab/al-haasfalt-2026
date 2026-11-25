import { INITIAL_PRODUCT_CATALOG } from "../product-platform/catalog";
import { FOLLOW_UP_RULES, applyFollowUpEvent, scheduleFollowUp } from "./follow-up";
import { SERVICE_COMMUNICATION_FLOWS, getFlow } from "./flows";
import { createAuditEntry, createIdempotency, createTimelineEntry, evaluatePriority, purchaseTimelineRecommendation, uploadTimelineRecommendation } from "./operations";
import { PROVIDER_ROUTING_RULES, routeProvider } from "./providers";
import { COMMUNICATION_LABELS, classifyIncomingMessage, evaluateAutomationPermission, evaluateHumanHandoff, getSuggestedLabels, handleDeliveryFailure } from "./rules";
import { transitionMeeting } from "./scheduling";
import { getCustomerStatus, getNeedsAttention } from "./status";
import { buildAcknowledgment, COMMUNICATION_TEMPLATES, renderTemplate, TONE_GUIDANCE } from "./templates";
import { validateFlows, validatePurchaseCommunication, validateTemplates } from "./validation";
import { getCommunicationHealth } from "./view-models";
export const CustomerCommunicationPlatform = {
  labels: COMMUNICATION_LABELS, templates: COMMUNICATION_TEMPLATES, followUpRules: FOLLOW_UP_RULES, serviceFlows: SERVICE_COMMUNICATION_FLOWS, providerRoutingRules: PROVIDER_ROUTING_RULES, toneGuidance: TONE_GUIDANCE,
  classifyIncomingMessage, getSuggestedLabels, evaluateHumanHandoff, evaluateAutomationPermission, buildAcknowledgment, renderTemplate,
  scheduleFollowUp, cancelFollowUp: applyFollowUpEvent, handleDeliveryFailure, routeProvider, transitionMeeting,
  createTimelineEntry, createAuditEntry, createIdempotency, purchaseTimelineRecommendation, uploadTimelineRecommendation,
  getFlow, getCustomerStatus, getNeedsAttention, getCommunicationHealth, evaluatePriority,
  validateConfiguration: () => ({ templates: validateTemplates(COMMUNICATION_TEMPLATES), flows: validateFlows(SERVICE_COMMUNICATION_FLOWS, INITIAL_PRODUCT_CATALOG.map((p) => p.code), FOLLOW_UP_RULES) }),
  validatePurchaseCommunication,
} as const;
export type CustomerCommunicationPlatformApi = typeof CustomerCommunicationPlatform;
