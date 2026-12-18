# Unified file upload, 18.12.2026

One shared component: `src/components/FileUpload.astro` (markup) plus `src/components/FileUploadPreview.astro` (behavior, applies to every file field on the site).

- A large button with text that fits the page and the accepted file types, e.g. "העלאת קורות חיים (PDF או Word)".
- After a file is chosen: the file name with ✓ and a "החלפה" button (multi-file fields: "הוספה" plus × on each file).
- One privacy line: "מה נשמר ומתי נמחק: מדיניות הפרטיות" (wording already used on the site).
- Where there is both an upload and a paste box: a divider with "או".

Test: `upload-test-390.py` (Playwright, 390px). It uploads a matching file to every field and checks that the name with ✓ appears. It also scans every page for any fixed element covering a heading or "שלב X מתוך Y".
Result: 67/67 fields, 0 JavaScript errors, 0 overlaps.

- `before/`, `after/`: close-ups of the first field on each page (after = empty state, `-picked` = after choosing a file).
- `page-before/`, `page-after/`: the same screens as a full page view.

| Page | Fixed | Screenshots |
|---|---|---|
| `/services/driver-shield/` | fixed: 3 fields, name ✓ 3/3, privacy line ✓ | `before/services_driver-shield-390.jpg` · `after/services_driver-shield-390.jpg` · `after/services_driver-shield-picked-390.jpg` |
| `/documents/proofreading/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/documents_proofreading-390.jpg` · `after/documents_proofreading-390.jpg` · `after/documents_proofreading-picked-390.jpg` |
| `/documents/agreements/lease/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/documents_agreements_lease-390.jpg` · `after/documents_agreements_lease-390.jpg` · `after/documents_agreements_lease-picked-390.jpg` |
| `/documents/agreements/mou/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/documents_agreements_mou-390.jpg` · `after/documents_agreements_mou-390.jpg` · `after/documents_agreements_mou-picked-390.jpg` |
| `/documents/agreements/nda/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/documents_agreements_nda-390.jpg` · `after/documents_agreements_nda-390.jpg` · `after/documents_agreements_nda-picked-390.jpg` |
| `/services/deal-cancellation/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/services_deal-cancellation-390.jpg` · `after/services_deal-cancellation-390.jpg` · `after/services_deal-cancellation-picked-390.jpg` |
| `/services/deposit-recovery/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/services_deposit-recovery-390.jpg` · `after/services_deposit-recovery-390.jpg` · `after/services_deposit-recovery-picked-390.jpg` |
| `/services/worsened-terms/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/services_worsened-terms-390.jpg` · `after/services_worsened-terms-390.jpg` · `after/services_worsened-terms-picked-390.jpg` |
| `/services/employer-claim/` | fixed: 4 fields, name ✓ 4/4, privacy line ✓ | `before/services_employer-claim-390.jpg` · `after/services_employer-claim-390.jpg` · `after/services_employer-claim-picked-390.jpg` |
| `/services/statement-of-defense/` | fixed: 3 fields, name ✓ 3/3, privacy line ✓ | `before/services_statement-of-defense-390.jpg` · `after/services_statement-of-defense-390.jpg` · `after/services_statement-of-defense-picked-390.jpg` |
| `/services/match-employer/` | not checked: the page redirects to another page (service turned off). The field is converted in the code | — |
| `/services/match-candidate/` | not checked: the page redirects to another page (service turned off). The field is converted in the code | — |
| `/goready/` | fixed: 4 fields, name ✓ 4/4, privacy line ✓ | `before/goready-390.jpg` · `after/goready-390.jpg` · `after/goready-picked-390.jpg` |
| `/services/goready/` | fixed: 4 fields, name ✓ 4/4, privacy line ✓ | `before/services_goready-390.jpg` · `after/services_goready-390.jpg` · `after/services_goready-picked-390.jpg` |
| `/ar/goready/` | fixed: 4 fields, name ✓ 4/4, privacy line ✓ | `before/ar_goready-390.jpg` · `after/ar_goready-390.jpg` · `after/ar_goready-picked-390.jpg` |
| `/services/small-claim-filing/` | fixed: 5 fields, name ✓ 5/5, privacy line ✓ | `before/services_small-claim-filing-390.jpg` · `after/services_small-claim-filing-390.jpg` · `after/services_small-claim-filing-picked-390.jpg` |
| `/ar/services/small-claim-filing/` | fixed: 5 fields, name ✓ 5/5, privacy line ✓ | `before/ar_services_small-claim-filing-390.jpg` · `after/ar_services_small-claim-filing-390.jpg` · `after/ar_services_small-claim-filing-picked-390.jpg` |
| `/services/legal-tech/` | fixed: 4 fields, name ✓ 4/4, privacy line ✓ | `before/services_legal-tech-390.jpg` · `after/services_legal-tech-390.jpg` · `after/services_legal-tech-picked-390.jpg` |
| `/services/legal-tech/goready/` | fixed: 2 fields, name ✓ 2/2, privacy line ✓ | `before/services_legal-tech_goready-390.jpg` · `after/services_legal-tech_goready-390.jpg` · `after/services_legal-tech_goready-picked-390.jpg` |
| `/goready/secure-upload/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/goready_secure-upload-390.jpg` · `after/goready_secure-upload-390.jpg` · `after/goready_secure-upload-picked-390.jpg` |
| `/templates/b2b-field-agent-agreement/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_b2b-field-agent-agreement-390.jpg` · `after/templates_b2b-field-agent-agreement-390.jpg` · `after/templates_b2b-field-agent-agreement-picked-390.jpg` |
| `/templates/b2b-freelance-sales-agreement/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_b2b-freelance-sales-agreement-390.jpg` · `after/templates_b2b-freelance-sales-agreement-390.jpg` · `after/templates_b2b-freelance-sales-agreement-picked-390.jpg` |
| `/templates/b2b-sales-nda-agreement/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_b2b-sales-nda-agreement-390.jpg` · `after/templates_b2b-sales-nda-agreement-390.jpg` · `after/templates_b2b-sales-nda-agreement-picked-390.jpg` |
| `/templates/final-settlement-request/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_final-settlement-request-390.jpg` · `after/templates_final-settlement-request-390.jpg` · `after/templates_final-settlement-request-picked-390.jpg` |
| `/templates/memorandum-apartment/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_memorandum-apartment-390.jpg` · `after/templates_memorandum-apartment-390.jpg` · `after/templates_memorandum-apartment-picked-390.jpg` |
| `/templates/memorandum-car/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_memorandum-car-390.jpg` · `after/templates_memorandum-car-390.jpg` · `after/templates_memorandum-car-picked-390.jpg` |
| `/templates/memorandum-of-understanding/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_memorandum-of-understanding-390.jpg` · `after/templates_memorandum-of-understanding-390.jpg` · `after/templates_memorandum-of-understanding-picked-390.jpg` |
| `/templates/pay-documents-request/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_pay-documents-request-390.jpg` · `after/templates_pay-documents-request-390.jpg` · `after/templates_pay-documents-request-picked-390.jpg` |
| `/templates/residential-lease-agreement/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_residential-lease-agreement-390.jpg` · `after/templates_residential-lease-agreement-390.jpg` · `after/templates_residential-lease-agreement-picked-390.jpg` |
| `/templates/resignation-letter/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_resignation-letter-390.jpg` · `after/templates_resignation-letter-390.jpg` · `after/templates_resignation-letter-picked-390.jpg` |
| `/templates/work-conditions-notice/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/templates_work-conditions-notice-390.jpg` · `after/templates_work-conditions-notice-390.jpg` · `after/templates_work-conditions-notice-picked-390.jpg` |
| `/services/before-you-sign/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/services_before-you-sign-390.jpg` · `after/services_before-you-sign-390.jpg` · `after/services_before-you-sign-picked-390.jpg` |
| `/services/cv/` | fixed: 3 fields, name ✓ 3/3, privacy line ✓ | `before/services_cv-390.jpg` · `after/services_cv-390.jpg` · `after/services_cv-picked-390.jpg` |
| `/services/cv-custom/` | fixed: 2 fields, name ✓ 2/2, privacy line longer existing paragraph | `before/services_cv-custom-390.jpg` · `after/services_cv-custom-390.jpg` · `after/services_cv-custom-picked-390.jpg` |
| `/services/executive-resume/` | fixed: 2 fields, name ✓ 2/2, privacy line longer existing paragraph | `before/services_executive-resume-390.jpg` · `after/services_executive-resume-390.jpg` · `after/services_executive-resume-picked-390.jpg` |
| `/tools/ats-check/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/tools_ats-check-390.jpg` · `after/tools_ats-check-390.jpg` · `after/tools_ats-check-picked-390.jpg` |
| `/tools/new-client/` | fixed: 1 fields, name ✓ 1/1, privacy line ✓ | `before/tools_new-client-390.jpg` · `after/tools_new-client-390.jpg` · `after/tools_new-client-picked-390.jpg` |
| `/services/evidence-transcript/` | not checked: the page redirects to another page (service turned off). The field is converted in the code | — |
