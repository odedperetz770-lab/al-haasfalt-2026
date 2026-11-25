import type { AudienceId } from "../product-platform/models";

export type CommunicationLanguage = "he" | "ar" | "en";
export type CommunicationChannel = "email" | "gmail" | "resend" | "whatsapp" | "phone" | "calendar" | "system-notification";
export type CommunicationProvider = "gmail" | "resend" | "google-calendar" | "manual" | "system";
export type CommunicationDirection = "incoming" | "outgoing" | "internal";
export type CommunicationPriority = "low" | "normal" | "high" | "urgent";
export type CommunicationStatus = "open" | "awaiting-customer" | "awaiting-internal" | "in-progress" | "completed" | "closed" | "exception";
export type CommunicationCategory = "new-inquiry" | "question" | "document-submission" | "payment-issue" | "scheduling-request" | "complaint" | "follow-up-response" | "cancellation" | "information-request" | "employer-inquiry" | "candidate-inquiry" | "database-product-inquiry" | "legal-privacy" | "unknown";
export type CommunicationIntent = "acknowledge" | "inform" | "request-action" | "answer" | "schedule" | "deliver" | "resolve" | "escalate";
export type DeliveryState = "queued" | "sending" | "sent" | "delivered" | "bounced" | "failed" | "deferred" | "retrying" | "permanently-failed";
export type FollowUpState = "not-required" | "scheduled" | "due" | "sent" | "canceled" | "completed" | "escalated";
export type MeetingState = "requested" | "awaiting-slot-selection" | "booked" | "confirmed" | "reminder-due" | "completed" | "reschedule-requested" | "rescheduled" | "canceled" | "no-show";
export type WaitingState = "none" | "waiting-for-customer" | "waiting-for-document" | "waiting-for-payment" | "waiting-for-human-review" | "waiting-for-meeting" | "waiting-for-delivery" | "waiting-for-internal-action";
export type CustomerFacingStatus = "received" | "under-review" | "waiting-for-you" | "scheduled" | "in-progress" | "ready" | "completed" | "needs-attention";

export interface ContactPreferences { preferredChannel?: CommunicationChannel; emailAllowed?: boolean; phoneAllowed?: boolean; whatsappAllowed?: boolean; consentReference?: string; consentUpdatedAt?: string; }
export interface CustomerIdentity { customerId: string; fullName?: string; email?: string; phone?: string; company?: string; role?: string; preferredLanguage: CommunicationLanguage; timezone?: string; preferredChannel?: CommunicationChannel; relatedProductCode?: string; relatedRequestId?: string; relatedOrderId?: string; externalProviderIds?: Partial<Record<CommunicationProvider, string>>; preferences?: ContactPreferences; }
export interface CustomerCommunicationContext { customer: CustomerIdentity; productCode?: string; requestId?: string; orderId?: string; correlationId: string; language: CommunicationLanguage; timezone?: string; entryPoint?: string; attribution?: { source?: string; medium?: string; campaign?: string; content?: string }; privacy?: PrivacyMetadata; }

export interface MessageAddress { name?: string; address: string; customerId?: string; }
export interface AttachmentMetadata { id: string; fileName: string; mediaType?: string; sizeBytes?: number; providerReference?: string; sensitive?: boolean; documentStatus?: DocumentIntelligenceStatus; }
export interface MessageClassification { category: CommunicationCategory; confidence: number; suggestedLabelIds: string[]; requiresHumanResponse: boolean; urgency: CommunicationPriority; recommendedNextAction: string; reason: string; ruleId?: string; }
export interface CommunicationMessage { id: string; threadId?: string; providerReference?: string; provider?: CommunicationProvider; subject?: string; body: string; bodyFormat: "plain" | "html"; sender: MessageAddress; recipients: MessageAddress[]; cc?: MessageAddress[]; bcc?: MessageAddress[]; replyTo?: MessageAddress; direction: CommunicationDirection; channel: CommunicationChannel; timestamp: string; attachments: AttachmentMetadata[]; classification?: MessageClassification; urgency: CommunicationPriority; requiresResponse: boolean; customerId?: string; productCode?: string; requestId?: string; automated: boolean; deliveryState?: DeliveryState; failure?: DeliveryFailure; }
export interface CommunicationThread { id: string; customerId: string; subject?: string; channel: CommunicationChannel; provider?: CommunicationProvider; providerThreadId?: string; messageIds: string[]; labelIds: string[]; status: CommunicationStatus; priority: CommunicationPriority; productCode?: string; requestId?: string; createdAt: string; updatedAt: string; }

export type TimelineEventType = "lead-created" | "form-started" | "form-submitted" | "file-uploaded" | "purchase-started" | "purchase-completed" | "purchase-failed" | "acknowledgment-sent" | "email-received" | "email-sent" | "response-required" | "follow-up-scheduled" | "follow-up-sent" | "meeting-requested" | "meeting-booked" | "meeting-rescheduled" | "meeting-canceled" | "document-requested" | "document-received" | "human-review-requested" | "customer-waiting" | "internal-action-required" | "service-completed" | "communication-closed";
export interface TimelineActor { type: "customer" | "staff" | "system" | "provider"; id?: string; displayName?: string; }
export interface CustomerTimelineEntry { id: string; customerId: string; timestamp: string; eventType: TimelineEventType; source: string; productCode?: string; requestId?: string; orderId?: string; channel?: CommunicationChannel; summary: string; metadata: Record<string, string | number | boolean | null>; actor: TimelineActor; execution: "automated" | "manual"; evidenceReference?: string; correlationId: string; }
export interface CommunicationEvent { id: string; type: TimelineEventType | CommunicationAnalyticsEventName; occurredAt: string; customerId?: string; productCode?: string; requestId?: string; correlationId: string; metadata?: Record<string, string | number | boolean>; }

export interface HumanHandoffState { required: boolean; priority: CommunicationPriority; reason?: string; ruleId?: string; recommendedOwner?: "oded" | "finance" | "privacy" | "service-owner"; customerFacingState: CustomerFacingStatus; internalNote?: string; suggestedNextAction?: string; }
export type AutomationDecision = { outcome: "auto-execute" | "requires-human-approval" | "blocked"; allowed: boolean; reason: string; confidence: number; risk: "low" | "medium" | "high" | "critical"; ruleId?: string };

export interface RetryState { attemptCount: number; maxAttempts: number; nextRetryAt?: string; errorType?: DeliveryFailureType; providerErrorReference?: string; retryable: boolean; lastAttemptAt?: string; finalFailureAction?: "handoff" | "alternate-channel" | "close-with-audit"; }
export type DeliveryFailureType = "hard-bounce" | "soft-bounce" | "invalid-email" | "provider-timeout" | "provider-rate-limit" | "temporary-provider-failure" | "unknown-failure";
export interface DeliveryFailure { type: DeliveryFailureType; message?: string; providerReference?: string; occurredAt: string; }
export interface DeliveryFailureDecision { retry: boolean; humanHandoff: boolean; customerRecordFlag?: "email-invalid" | "delivery-risk"; alternateChannelSuggested?: CommunicationChannel; timelineEvent: TimelineEventType; auditAction: string; }

export interface PrivacyMetadata { sensitiveData: boolean; attachmentSensitivity?: "normal" | "sensitive" | "highly-sensitive"; retentionPolicyReference?: string; maskingHints?: string[]; auditSafeMetadataOnly: boolean; }
export interface IdempotencyDescriptor { scope: "acknowledgment" | "follow-up" | "calendar-event" | "label" | "timeline-event" | "message"; key: string; correlationId: string; expiresAt?: string; }
export interface AuditEntry { id: string; timestamp: string; actor: TimelineActor; action: string; reason: string; ruleId?: string; correlationId: string; before?: Record<string, unknown>; after?: Record<string, unknown>; providerReference?: string; }

export type AcknowledgmentEvent = "form-submission" | "registration" | "file-upload" | "purchase-success" | "purchase-failure" | "inquiry" | "meeting-request" | "document-submission";
export type ToneId = "warm-professional" | "concise-operational" | "reassuring" | "action-required" | "payment-problem" | "high-touch-employer" | "completion";
export interface MessageSection { id: "greeting" | "received" | "status" | "next-step" | "timing" | "customer-action" | "support" | "footer"; template: string; required: boolean; }
export interface CommunicationTemplate { id: string; event: AcknowledgmentEvent | TimelineEventType; audienceIds?: AudienceId[]; productCodes?: string[]; language: CommunicationLanguage; subjectTemplate: string; sections: MessageSection[]; requiredVariables: string[]; optionalVariables: string[]; tone: ToneId; fallbackTemplateId?: string; version: number; active: boolean; createdAt: string; updatedAt: string; complianceFooterReference?: string; }
export type PersonalizationContext = Record<string, string | number | boolean | undefined> & { customerFirstName?: string; company?: string; productName?: string; serviceName?: string; submittedFileName?: string; requestId?: string; meetingDateTime?: string; paymentState?: string; nextStep?: string; assignedReviewer?: string; supportDetails?: string; };
export interface RenderedMessage { templateId: string; subject: string; plainBody: string; language: CommunicationLanguage; tone: ToneId; resolvedVariables: string[]; }
export interface AcknowledgmentRequest { event: AcknowledgmentEvent; context: CustomerCommunicationContext; productCode?: string; variables: PersonalizationContext; verifiedPaymentState?: "successful" | "failed" | "pending"; }
export interface AcknowledgmentModel { greeting: string; received: string; status: string; nextStep: string; timing: { kind: "configured-sla" | "shortly" | "manual-review"; value?: string }; customerAction?: string; supportFallback: string; templateId: string; automation: AutomationDecision; }

export interface FollowUpRule { id: string; triggerEvent: TimelineEventType; delay: { amount: number; unit: "minutes" | "hours" | "days" }; maximumAttempts: number; channel: CommunicationChannel; templateId: string; cancelOn: TimelineEventType[]; completeOn: TimelineEventType[]; escalateOn: (TimelineEventType | "max-attempts")[]; waitingState: WaitingState; productCodes?: string[]; businessHoursAware: boolean; timezoneSource: "customer" | "business" | "explicit"; enabled: boolean; }
export interface ScheduledFollowUp { id: string; ruleId: string; customerId: string; productCode?: string; scheduledFor: string; state: FollowUpState; attempt: number; idempotency: IdempotencyDescriptor; }

export type DocumentIntelligenceStatus = "document-received" | "parsing" | "parsed" | "low-quality" | "missing-pages" | "manual-review" | "failed";
export interface DocumentIntelligenceUpdate { documentId: string; status: DocumentIntelligenceStatus; pageCount?: number; unclearPages?: number[]; confidence?: number; reason?: string; occurredAt: string; }
export type UploadEvent = "upload-started" | "upload-succeeded" | "upload-rejected" | "unreadable-file" | "unsupported-format" | "file-too-large" | "file-requires-re-upload" | "document-processing-pending";
export interface UploadCommunicationContext { event: UploadEvent; fileName?: string; pageCount?: number; unclearPages?: number[]; documentStatus?: DocumentIntelligenceStatus; verified: boolean; }
export type PurchaseEvent = "purchase-initiated" | "payment-pending" | "payment-successful" | "payment-failed" | "access-ready" | "access-problem" | "refund-exception";
export interface PurchaseCommunicationContext { event: PurchaseEvent; orderId: string; productCode: string; paymentVerified: boolean; providerReference?: string; }

export type CommunicationAnalyticsEventName = "acknowledgment_sent" | "customer_reply_received" | "human_handoff_created" | "followup_scheduled" | "followup_sent" | "followup_canceled" | "email_delivery_failed" | "meeting_requested" | "meeting_booked" | "meeting_rescheduled" | "meeting_canceled" | "customer_waiting_started" | "customer_waiting_resolved" | "service_completed";
