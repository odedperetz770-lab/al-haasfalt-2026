# Document Intelligence Foundation

Frontend-neutral contracts for reliable PDF, DOCX, image, scanned and mixed-set processing. This module does not perform OCR and does not offer legal advice.

The intended pipeline is validation → ingestion → provider extraction → quality assessment → structured facts/clauses/tables → confidence and provenance → mandatory review where needed → approved result. Hebrew and mixed Hebrew/English are first-class; Arabic is representable. Direction is recorded independently from language.

Important values are never plain strings: each value carries confidence, page/block evidence, source text, alternatives and verification state. Salary, commission/percentage, dates, notice and termination use a stricter default threshold. Missing/duplicate/unreadable pages, ambiguous tables and conflicting candidates block downstream automation.

The intake view model provides simple Hebrew status and exact re-upload pages without exposing OCR jargon. The Customer Communication bridge emits normalized processing state. The Legal Intelligence bridge sends evidence and uncertainty with `legalAdviceRequested: false`; a future legal layer must independently verify law and human approval.

Idempotency uses file fingerprint + processor + version. Audit records input hash, provider/version, steps, provider job reference, human corrections and the final review decision. File bytes and sensitive extracted text require a separately approved retention/access policy; logs should contain identifiers and safe metadata only.

Deferred: actual binary validation, malware scanning, storage, OCR vendor research/selection, provider credentials, job orchestration, human-review UI, legal interpretation and production persistence.
