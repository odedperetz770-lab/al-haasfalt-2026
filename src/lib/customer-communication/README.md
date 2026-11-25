# Customer Communication & Automation Foundation v1

This provider-neutral module models Asphalt's operational communication lifecycle: customer action, acknowledgment, timeline, classification, workflow labels, delivery, follow-up, scheduling, exception handling, human handoff, and completion.

## Architecture

- Core models separate customer identity, threads, messages, timeline entries, delivery state, waiting state, audit data, privacy hints, and idempotency from Gmail, Resend, and Calendar SDKs.
- The unified customer timeline records every important manual or automated event with actor, source, evidence, correlation, and related product/request/order identifiers.
- Gmail labels carry workflow meaning. Declarative transitions add and remove lifecycle, ownership, service, meeting, document, payment, and exception labels.
- A deterministic classifier uses explicit signals and returns `unknown` plus manual review when confidence is insufficient. Complaints, legal/privacy questions, payment disputes, high-touch employer work, conflicting data, and exhausted retries escalate to humans.
- Hebrew-first templates contain explicit received/status/next-step/timing/action/support sections. Required placeholders are validated and unresolved placeholders fail rendering. Arabic and English are supported metadata values, but no automatic translation exists.
- Follow-ups are bounded, cancelable, timezone-described, business-hours-aware contracts. Delivery rules distinguish retryable failures from hard bounces and never silently discard failure.
- Gmail, Resend, and Google Calendar are adapter interfaces only. Routing is configurable: transactional acknowledgment may use Resend, while existing or high-touch threads may use Gmail.
- Calendar models cover availability, slots, attendees, reminders, links, rescheduling, cancellation, conflicts, and guarded lifecycle transitions. Availability and service duration are deliberately not invented.
- Service flows cover CV Polish, Interview Prep, Candidate Final Assessment, Organizational Consulting, Agent Circles, Business Database Packs, and the disabled coming-soon Before You Sign flow.
- Payment success can be communicated only when upstream verification is explicit. Upload and future Document Intelligence states provide safe customer-status inputs without performing OCR.
- Status and attention engines summarize ownership, waiting, meetings, follow-ups, delivery risk, unanswered replies, payment failures, and handoffs for future admin views.
- Every automated operation can carry an audit entry and deterministic idempotency key. Automation decisions explicitly return auto-execute, approval-required, or blocked.

## Deferred intentionally

No persistence, queues, provider calls, OAuth, Gmail/Resend/Calendar SDKs, webhooks, retries, UI, OCR, localization engine, consent policy, or retention period is implemented. Existing worker, forms, payments, analytics ingestion, and marketing distribution remain unchanged.
