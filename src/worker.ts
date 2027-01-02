/**
 * Custom Worker entry point, wired in via `main` in wrangler.jsonc alongside
 * the existing `assets` block. This site is otherwise 100% static (Astro
 * build output in `dist/`, served via the ASSETS binding) - this file adds
 * exactly one dynamic route, `POST /api/submit-resume`, and falls through to
 * static-asset serving for everything else. See DEPLOYMENT.md for why this
 * approach was chosen over the Astro Cloudflare SSR adapter (that adapter
 * previously broke the build; this keeps the static build untouched).
 */

import { MATCH_ENABLED, MATCH_FALLBACK_PATH, isMatchHref, matchApiAllowed } from "./lib/match-visibility";
import { ATS_KEYWORDS, matchKeywords, type TargetDomain } from "./lib/ats-keywords";
import { ocrCvWithGemini } from "./lib/cv-ocr-fallback";
import { mergeJobPayload, parsePayloadJson, CV_POLISH_FINAL_FAILURE_EMAIL_TEXT, CV_CUSTOM_FAILURE_VIEW_TEXT, articleImageFailureStep, imageExtForMime, sniffImageMime } from "./lib/cv-job-payload";
import { processCvWithGeminiFlash } from "./lib/cv-ocr-anonymizer";
import { askQuestionAboutDocuments } from "./lib/before-sign-ai-qa";
import {
  MAX_REVISIONS,
  isCvRevisionService,
  MAX_FILE_BYTES as CV_POLISH_MAX_FILE_BYTES,
  ACCEPTED_FILE_TYPES as CV_POLISH_ACCEPTED_TYPES,
} from "./lib/cv-polish-config";
import {
  createServiceRequest,
  getServiceRequest,
  listAllServiceRequests,
  updateServiceRequestStatus,
  markServiceRequestDelivered,
  tryIncrementRevisionCount,
  insertCvFile,
  getPortalCvFileForClient,
  clientMaySeeUpgradedCv,
  listCvFiles,
  insertRevisionRequest,
  insertSecureLink,
  resolveSecureLink,
  getPortalTokenForRequest,
  upsertCustomer,
  listFollowUps,
  listFollowUpsRequiringAttention,
  createFollowUp,
  resolveFollowUpToken,
  recordFollowUpResponse,
  insertCvPolishParsedRequest,
} from "./lib/cv-polish-db";
import { processDriverShieldTicket } from "./lib/driver-shield-ocr";
import { draftDriverAppealLetter } from "./lib/driver-shield-letter";
import { assembleSourcesStatus } from "./lib/knowledge-bases/status";
import { getKnowledgeBrief, parseServiceQuery } from "./lib/knowledge-bases/packs";
import { findStaleSources, staleDaysFromEnv, staleSourcesEmail } from "./lib/stale-sources";
import { pruneSourceFetchLog } from "./lib/source-fetch-log";
import { listFailingSources, primeSourceMirror, relayMirrorText, serviceSourceStatus, syncSourceMirror } from "./lib/knowledge-bases/source-mirror";
import { matchBeforeSignDocuments, matchTrafficPoints, scanContractKeywords } from "./lib/knowledge-match";
import { computeNatalPositions, computeTimingVerdict, currentTransitSnapshot, localIsraeliTimeToUtc, ZODIAC_SIGNS_HE } from "./lib/astrology-engine";
import { computeHebrewLayer, formatHebrewLayerForPrompt } from "./lib/hebrew-calendar";
import { BIRTH_REGION_ABROAD, findIsraeliCityById } from "./lib/israel-cities-geo";
import { isIsraeliPhone } from "./lib/field-dictionary";
import { insertDriverShieldTicket } from "./lib/driver-shield-db";
import { generateStorageKey, putCvFile, getCvFile } from "./lib/cv-storage";
import { inspectUpload, mimeFromFilename, normalizeDeclaredMime, isAudioMime } from "./lib/upload-security";
import { parseHearingIntake, formatHearingForAnalysis, hearingHasContent } from "./lib/hearing-intake";
import { formatLegalDisclaimerHtml, LEGAL_DISCLAIMER_TITLE, LEGAL_DISCLAIMER_TITLE_AR, LEGAL_DISCLAIMER_PARAGRAPHS, LEGAL_DISCLAIMER_PARAGRAPHS_AR } from "./lib/legal-disclaimer";
import { describeModelConfig, TIER_LABELS_HE } from "./lib/ai-models";
import { describeProviders, generateText, AiGenerationError, aiConfigured, unwrapJson } from "./lib/ai-generate";
import { ACHIEVEMENT_INPUT_MAX, buildAchievementPrompt, parseAchievementVariants, sampleAchievementVariants } from "./lib/cv-achievement-variants";
import { parseJobsCsv, formatJobDateHe, isFreshJob, cleanCompanyField, type BoardJob } from "./lib/jobs-board";
import {
  ensureEmployerJobsTable,
  checkEmployerJobRateLimit,
  validateEmployerJobInput,
  signEmployerJobToken,
  verifyEmployerJobToken,
  employerExpiryIso,
  listApprovedEmployerJobs,
  type EmployerJobRow,
} from "./lib/employer-jobs";
import { answerOdedAssistant } from "./lib/oded-assistant-ai";
import { polishKonusDraft } from "./lib/konus-ai-polish";
import { listStudioArticles, listPublishedStudioSlugs, listPublishedStudioArticles, getPublishedStudioArticle, upsertStudioArticle, setStudioArticleStatus, deleteStudioArticle, renderPublishedStudioArticleHtml, renderPublishedStudioCardsHtml } from "./lib/studio-articles-db";
import type { CvData, CvLang } from "./lib/cv-model";
import { renderCvHtml, CV_TEMPLATE_IDS, resolveCvAccentHex, normalizeCvFit, type CvTemplate } from "./lib/cv-templates";
import { restoreCvOmissions, checkCvContent, checkCvPdf, checkCvDocx, describeIssues } from "./lib/cv-deliverable-check";
// Already in the bundle through docx (same version); used only to read back the Word file before delivery.
import JSZip from "jszip";
import { cvToDocx } from "./lib/cv-docx";
import { parseJobAd, matchCvToJob } from "./lib/cv-job-match";
import { structurePrompt, tailorPrompt, englishPrompt, arabicPrompt, toCvData, stripInventions } from "./lib/cv-custom-ai";
import { renderCvCustomReview, renderCvCustomWaiting, renderCvCustomDelivered } from "./lib/cv-custom-views";
import { cvFontCss } from "./lib/cv-fonts";
import { sanitizeDraftHtml, safeStylesheets, draftPdfDocument, DRAFT_WATERMARK_TEXT } from "./lib/draft-pdf";
import { syncLawIndex, lawIndexSize, lawSyncState, findLaws, getStatuteExcerpt, getStatutesForService, formatStatutesForPrompt, prefetchCatalogLaws } from "./lib/israeli-law-source";
import {
  LEGAL_DEMAND_SERVICES,
  buildLegalDemandLetter,
  renderLegalDemandLetterHtml,
  isLegalDemandKind,
  type LegalDemandKind,
  type LegalDemandExhibit,
} from "./lib/legal-demand";
import {
  createLegalCase,
  insertLegalEvidence,
  getLegalCaseByServiceRequestId,
  listLegalEvidence,
  getLegalEvidenceByStorageKey,
  setLegalCaseLetterKey,
  markLegalCaseLetterSent,
  generateLegalCaseNumber,
  generateEvidenceStorageKey,
  generateLetterStorageKey,
} from "./lib/legal-cases-db";
import { handleLegalTechApi, activatePaidLegalTechCase, buildLegalTechDraft } from "./lib/legal-tech/api-handlers";
import { parseVenueBasis, venueBasisLine } from "./lib/small-claim-generator";
import { readClaimDetails } from "./lib/small-claim-details";
import { GARBLED_MESSAGE, garbledBlock } from "./lib/garbled-text";
import { alertUndelivered } from "./lib/undelivered-alert";
import { handleConciergeRouteEndpoint } from "./lib/ai-agents/concierge-agent";
import { handleSmallClaimProcessEndpoint } from "./lib/legal-tech/small-claim-dual-engine";
import { handleInsolvencyTriageRequest } from "./lib/legal-tech/insolvency-triage";
import { canAutoRevise, claimDocRevision, wasDocumentDelivered, regenerateDocPayload, rollbackDocRevision } from "./lib/doc-revision";
import { handleGoReadyAdvancedEndpoint } from "./lib/legal-tech/goready-analyzer-advanced";
import { handleGoReadyAnalyze, handleGoReadyCompileReport } from "./lib/goready-matcher";
import { parseDocumentLanguage, type DocumentLanguage } from "./lib/doc-language";
import { extractSegments, localizeDocumentHtml, batchSegments, TRANSLATION_SYSTEM, translationPrompt, parseTranslationReply } from "./lib/doc-translate";
import { DELIVERY_DOC_PATH, RAW_DOC_PARAM, decorateDeliveryDocument, requestedFileFormat, documentTitle, withLegalNotice, isLegalDeliveryPath, withPrintFooter } from "./lib/delivery-document";
import {
  calculateFlightCompensation,
  validateFlightCompensationInput,
  buildFlightDocument,
  buildFlightPreview,
  FLIGHT_DISTANCE_BRACKETS,
  FLIGHT_EVENT_TYPES,
  type FlightCompensationInput,
} from "./lib/flight-compensation";
import { gateFlightDocument, flightDownloadFilename, renderFlightGatePage, FLIGHT_DOC_HEADERS } from "./lib/flight-document-gate";
import { isGoReadyPaymentRow } from "./lib/goready-payment";
import { FILE_FOOTER_NOTICE, LEGAL_SHIELD_FOOTER_NOTICE } from "./content/disclaimers";
import { LEGAL } from "./consts";
import { DOC_SERVICE_TYPE, isAgreementKind } from "./lib/documents-agreements";
import { docDocumentHtml, docLabel, docRiskFlags, isDocKind, isGeneratedKind, sanitizeDocValues } from "./lib/documents-registry";
import { PROOFREAD_MAX_CHARS, PROOFREAD_SYSTEM, isProofreadTone, proofreadFixture, parseProofreadReply, proofreadBarHtml, proofreadDiffSampleHtml, proofreadFixesHtml, proofreadPrompt, type ProofreadTone } from "./lib/documents-proofread";
import { docxToText } from "./lib/docx-text";
import { ARTICLE_SYSTEM, articleBodyHtml, articleContradictionMessage, articleFixture, articlePrompt, detectArticleContradiction, parseArticleReply, sanitizeArticleInput, type ArticleInput } from "./lib/documents-articles";
import { fixturePng } from "./lib/png-fixture";
import { SIGNATURE_LIMITS, isValidIsraeliId, parseImageDataUrl, type SignerInfo } from "./lib/documents-signature";
import { htmlToBlocks, blocksToDocx, blocksToPdf } from "./lib/doc-render";
import { renderLaunchCheckPage, type LaunchCheck } from "./lib/launch-check";
import { buildExhibitsBundle, exhibitTitleFromFilename, type ExhibitInput } from "./lib/exhibits-bundle";
import { ingestCanonicalLaws, countStatutoryChunks } from "./lib/statutory-rag";
import { explainMissingAiOutput, listGeminiHealth, noteGeminiFailure } from "./lib/gemini-health";
import {
  syncKolzchutMirror,
  listKolzchutMirror,
  kolzchutPagesForService,
  getKolzchutMirrorRow,
} from "./lib/kolzchut-source";
import { fetchOrderDetails, capturePayPalOrder, ensurePayPalWebhook, verifyWebhookSignature, createCheckoutOrder, resolvePayPalMode, type PayPalOrderDetails } from "./lib/paypal";
import { HEALTH_PAGES, healthAlertHtml, runHealthChecks } from "./lib/site-health";
import { FB_IMAGE_PREFIX, buildMakePayload, fbImagePublicPath, isFbImageKey, makeWebhookUrl, sendToMake, svgCardPage } from "./lib/marketing/make-publisher";
import { previewNextMetaPost, runMetaDirectPublish } from "./lib/marketing/meta-direct-publisher";
import { consumeNextFacebookPost, isAuthorizedFacebookNextKey } from "./lib/marketing/facebook-make-queue";
import { consumeDailyLinkedInPost, consumeSocialPost, type SocialFeedKind, type SocialPool } from "./lib/marketing/social-feed";
import { type PoolItem, isPausedTopic, labeledImagePage, pickPoolItem, validPoolItems } from "./lib/marketing/fb-pool";
import { type ArticleArt, articleCardHtml } from "./lib/marketing/article-card";
import { TT_IMAGE_PREFIX, buildTikTokMakePayload, buildTikTokPack, isTtImageKey, sendTikTokToMake, tiktokLiveStatus, tiktokSlideHtml, tiktokWebhookUrl, ttImagePublicPath } from "./lib/marketing/tiktok-pack";
import {
  createDatabaseAccessGrant,
  databaseGrantCookieHeader,
  DATABASE_GRANT_REGIONS,
  DATABASE_TERRITORIES,
  EFFECTIVE_REGION_SQL,
  grantCoversCategory,
  grantCoversRegion,
  isDatabaseGrantRegion,
  databasePurchaseMissing,
  DATABASE_ALL_CATEGORIES,
  DATABASE_PURCHASE_MISSING_MESSAGE,
  isValidIsraeliBusinessId,
  listDatabaseSubscriptions,
  listGrantsNeedingExpiryReminder,
  markGrantExpiryReminderSent,
  daysLeft,
  activateEmployerDatabaseOrder,
  lockDatabaseGrantsForServiceRequest,
  listActiveDatabaseGrants,
  parseDatabaseGrantTokens,
  wazeNavigateUrl,
} from "./lib/database-access";
import { resolveAppealChannels, resolveAppealChannelsLive, formatAppealChannelsHtml, fetchMunicipalAuthorities } from "./lib/driver-shield-authorities";
import { buildDriverShieldLetterHtml } from "./lib/driver-shield-report";
import { DRIVER_SHIELD_STAGE5_LIVE } from "./lib/driver-shield-pending";
import { checkPreviewBody, parseTicketPreview, SAMPLE_TICKET_PREVIEW, TICKET_PREVIEW_PROMPT } from "./lib/driver-shield-preview";
import { normalizeDriverShieldSubmission, resolveTicketTrack, requestTypeLabel, TRACK_LABELS, validateDriverTransferFields } from "./lib/driver-shield-track";
import { DEPARTMENTS } from "./lib/departments";
import { LEGAL_DATABASE, LEGAL_KEY_ALIASES } from "./lib/legalDatabase.ts";
import { buildDocumentDeliveryEmail } from "./lib/document-delivery-email";
import {
  openRevisionWindow,
  resolveRevisionWindow,
  findRevisionWindowForRequest,
  canViewDeliveredDocument,
  revisionPanelHtml,
  type RevisionWindowRow,
  revisionWindowState,
  recordRevisionSubmission,
  revisionUrl,
  revisionEmailBlockHtml,
  revisionEmailBlockText,
  renderRevisionPage,
  MAX_REVISION_SUBMISSIONS,
  REVISION_MAX_FILE_BYTES,
} from "./lib/revision-window";
import { knowledgeAppendixHtml } from "./lib/knowledge-report";
import { buildCvDraftHtml } from "./lib/cv-draft";
import { coverLetterPrompt, finalizePolishedCv, parseCoverLetter, polishRewritePrompt, polishStructurePrompt } from "./lib/cv-polish-ai-draft";
import { applyOrderFormToPolishedCv, buildCvDataFromPolish, mockCvPolishSuggestion, mockTranslateCvDataForFixture, verifyCvLanguageIntegrity } from "./lib/cv-polish-delivery";
import { collectCvPolishExtraPayload, cvIntakeExtraHtml } from "./lib/cv-intake-fields";
import { upsertPayment, findPaymentByOrderId, listRecentPayments } from "./lib/payments-db";
import { buildBookkeeperPaymentNotice, bookkeeperNoticeKey, shouldNotifyBookkeeper, type InvoiceNoticeStatus, type PaymentNoticeChannel } from "./lib/payment-notice";
import { renderBitConfirmPage, bitPaymentRef, parseBitAmount, waNumber, bitServiceLabel, type BitCandidate } from "./lib/bit-confirm";
import {
  verifyCapturedPayment,
  parseCheckoutCustomId,
  requestTypeForPayment,
  serviceIdMatchesRequestType,
  paymentMismatchReasonHe,
  captureReplayState,
  paymentBypassAllowed,
  type PaymentVerdict,
  type PayPalModeForBypass,
} from "./lib/payment-verify";
import {
  expectedPaymentTestBypassCode,
  isServiceRequestId,
  submittedCodeMatches,
} from "./lib/payment-test-bypass";
import { generateSecureToken } from "./lib/secure-token";
import {
  COURT_VENUE_LABELS,
  formatCourtAddressee,
  getCourtLocation,
  isCourtVenueId,
  parseSmallClaimsAmount,
  smallClaimsAmountError,
  type CourtVenueId,
} from "./lib/court-venues";
import { sanitizeOptionalMediaUrl, mediaUrlEmailRow } from "./lib/optional-media-url";
import { parseLinks, readLink, extraMaterialBlock, type LinkResult } from "./lib/goready-links";
import { logEvent, listEventsForRequest } from "./lib/event-log";
import { createAdminSession, adminSessionCookieHeader, isAdminAuthorized, ADMIN_SESSION_CLEAR_COOKIE, revokeAdminSession, revokeAllAdminSessions } from "./lib/admin-session";
import { secretMatches, constantTimeEqual } from "./lib/constant-time";
import { linkSigningKey } from "./lib/signing-key";
import { capText, TEXT_TOO_LONG_MESSAGE } from "./lib/input-limits";
import { validateJoinRequest } from "./lib/database-join";
import { classifyGate, violatesTextCaps, MAX_GATED_JSON_BYTES } from "./lib/public-gate";
import { checkRateLimit, checkRateLimits, peekRateLimit, clearRateLimit, purgeOldRateLimits, clientIp, RATE_LIMIT_MESSAGE, LOGIN_RATE_LIMIT_MESSAGE } from "./lib/rate-limit-d1";
import { isAcceptedAdminLoginSecret } from "./lib/admin-login-secret";
import { verifyAdminPassword, setAdminPassword } from "./lib/admin-credentials";
import { renderPortalPage, renderAdminLoginPage, renderAdminDashboard, renderAdminRequestDetail, renderFollowUpResponsePage, renderAdminPaymentsPage, renderAdminGmailInbox, renderAdminPricesPage } from "./lib/cv-polish-html";
import { FOLLOW_UP_RESPONSE_OPTIONS, MAX_FOLLOW_UPS } from "./lib/followup-config";
import { validateMarketingEvent, insertMarketingEvents, MAX_EVENTS_PER_BATCH, MAX_BODY_BYTES as MARKETING_EVENTS_MAX_BODY_BYTES } from "./lib/marketing-events-db";
import {
  generateBeforeSignStorageKey,
  createBeforeSignRequest,
  getBeforeSignRequest,
  getBeforeSignRequestByServiceRequestId,
  updateBeforeSignStatus,
  insertBeforeSignDocument,
  listBeforeSignDocuments,
  getBeforeSignDocument,
  createReviewItem,
  listReviewItems,
  deleteReviewItem,
  getReport,
  getOrCreateReport,
  updateReportFields,
  publishReport,
} from "./lib/before-sign-db";
import { renderBeforeSignRequestDetail, renderBeforeSignReportPage, renderBeforeSignReportPendingPage } from "./lib/before-sign-html";
import { MAX_FILE_BYTES as BEFORE_SIGN_MAX_FILE_BYTES, MAX_FILES_PER_REQUEST, ACCEPTED_FILE_TYPES as BEFORE_SIGN_ACCEPTED_TYPES, DISCLAIMER_VERSION, DOCUMENT_TYPE_OPTIONS, REVIEW_CATEGORIES } from "./lib/before-sign-config";
import { createAuthorizationUrl, exchangeAuthorizationCode, GOOGLE_SCOPES, type GoogleOAuthConfig } from "./lib/google-operations/oauth";
import { createD1OAuthStateRepository, createGoogleTokenVault, sha256Hex, sha256Base64Url, listGoogleConnections, getGmailConnectionId, listLabelMappings, saveLabelMapping, getLabelMapping } from "./lib/google-operations/d1-adapter";
import { createD1AccessTokenSource } from "./lib/google-operations/d1-token-source";
import { GoogleRestClient } from "./lib/google-operations/http";
import { GoogleGmailProvider } from "./lib/google-operations/gmail";
import { SERVICE_LABELS, serviceLabelFor } from "./lib/google-operations/service-labels";
import { adminGoogleRedirectUri, wwwToApexRedirect } from "./lib/public-site-origin";
import {
  createScreeningRequest,
  getScreeningRequest,
  getScreeningRequestByServiceRequestId,
  listScreeningRequests,
  updateScreeningRequestStatus,
  createScreeningCandidate,
  getScreeningCandidateByToken,
  listScreeningCandidates,
  markScreeningCandidateVideoComplete,
  insertScreeningVideo,
  listScreeningVideosForCandidate,
  getScreeningReport,
  getOrCreateScreeningReport,
  updateScreeningReport,
  publishScreeningReport,
  markScreeningInvitesSent,
  generateScreeningCvStorageKey,
} from "./lib/screening-db";
import { analyzeScreeningVideo } from "./lib/screening-ai-analysis";
import { renderScreeningRecordPage, renderScreeningAdminDetail, renderScreeningReportPendingPage, renderScreeningReportPage, screeningInviteMessage, screeningWhatsAppHref } from "./lib/screening-html";
import { BRANDED_FROM_DEFAULT, OPS_ALERT_RECIPIENTS, OPS_PAYMENT_RECIPIENTS, PUBLIC_SITE_ORIGIN, crmRequestUrl, withBusinessFooter, BUSINESS_FOOTER_TEXT } from "./lib/ops-contacts";
import { listServicePrices, listListPrices, upsertServicePrice, getServicePriceIls, launchTestPriceIls, getFlatPrice, setFlatPrice, serviceLabelHe, defaultAmountIls, FLAT_PRICE_RETIRED } from "./lib/service-prices";
import { PRICE_LIST_VERSION, docPriceIdForPayload, parseDatabaseCategories } from "./lib/checkout-pricing";
import { saveCheckoutQuote, getCheckoutQuote, expectedAmountForCapture } from "./lib/checkout-quotes";
import { PRICES } from "./config/prices";

/** Flat price in force: the /admin/prices switch, else LAUNCH_TEST_PRICE_ILS. */
async function flatPriceIls(env: Env): Promise<number | null> {
  return env.DB ? (await getFlatPrice(env.DB, env)).amount : launchTestPriceIls(env);
}
import { DATABASE_CATEGORY_TAGS } from "./lib/database-categories";
import { isCustomerVisible, requestView } from "./lib/request-status";
import { caseLawFor, groundingLines } from "./lib/case-law";
import { handleAsk, handleAskTopics } from "./lib/legal-qa-handler";
import { searchCompanies, lookupVehicle } from "./lib/gov-api";
import { parseCoupons, calculateDiscount } from "./lib/coupons";
import { ensureOrderNo } from "./lib/order-number";
import { lookupRefundOrder, refundOrderBlockHtml, type RefundLinkedOrder } from "./lib/refund-lookup";
import { EVIDENCE_TRANSCRIPT_LIVE, EVIDENCE_TRANSCRIPT_MAX_AUDIO_BYTES, EVIDENCE_TRANSCRIPT_MAX_TEXT_CHARS, SAMPLE_TRANSCRIPT_SEGMENTS, segmentsFromText, segmentsFromWhisper } from "./lib/evidence-transcript";
import { transcribeWithWhisper } from "./lib/whisper";
import { INTERVIEW_PREP_LIVE, INTERVIEW_PREP_UNAVAILABLE_TEXT } from "./lib/interview-prep-availability";
import { articleFixtureFromOutline, articleFromOutlinePrompt, imagePromptFrom, outlineFixture, outlinePrompt, parseOutline, parseStudioArticle, sanitizeOutline, sanitizeStudioInput } from "./lib/article-studio";
import { cleanDraft, draftToken, isDraftToken, DRAFT_TTL_MS, DRAFTS_PER_HOUR } from "./lib/form-drafts";
import { normalizeEmail, generateCode, hashCode, sessionCookieValue, sessionCookieHeader, emailFromSessionCookie, CODE_TTL_MS, CODE_MAX_TRIES, CODES_PER_WINDOW, CODE_WINDOW_MS } from "./lib/account-code";
import { accessState, documentPathFor, portalDownloadAllowed, renderOrderPage, renderAccessEndedPage, ACCESS_REMINDER_DAY } from "./lib/order-page";
import { guideFor, submissionGuideHtml } from "./data/submission-guides";
import { RETENTION_ENFORCE, DELIVERED_RETENTION_DAYS, UNPAID_RETENTION_DAYS, PENDING_APPROVAL } from "./lib/retention";
import { findDueCases, planCasePurge, purgeCase, retryPendingFileDeletes, scanUncoveredTables } from "./lib/retention-purge";
import { dropGarbledBlocks } from "./lib/text-sense";
import { deliveryPromise } from "./lib/delivery-promise";
import { cleanLetterHtml, laborLetterRefusal, maskEmail, validEmail, wordDocument, MAX_SENDS as MAX_LABOR_SENDS, type LaborPaymentRow } from "./lib/labor-letter";
import { QUICK_APPROVABLE_TYPES, signQuickApprovePath, verifyQuickApprove, isQuickApprovable, signToken, verifyToken, signExpiringToken, verifyExpiringToken, LT_APPROVE_TTL_MS, LT_DOWNLOAD_TTL_MS } from "./lib/quick-approve";
import {
  buildFeedbackEmail,
  buildFeedbackUrls,
  ensureOrderFeedbackTable,
  getFeedbackStatus,
  runOrderFeedbackSweep,
  signFeedbackToken,
  submitOrderFeedback,
  unsubscribeOrderFeedback,
  verifyFeedbackToken,
} from "./lib/order-feedback";
import { buildInterviewPack, renderInterviewPackEmailHtml } from "./lib/interview-pack";
import { shell as renderQuickApproveShellBase, formatScalarPayloadRows } from "./lib/admin-shell";
import { backupCrm, countCrmTables, countsDiffer, deleteCrm, latestBackupId, readManifest, renderCrmResetBody } from "./lib/crm-reset";
import type { ServiceRequestRow } from "./lib/cv-polish-db";
import { processContactInquiry, retryPendingContactNotifications } from "./lib/contact-notify";

function renderQuickApproveShell(title: string, body: string): string {
  return renderQuickApproveShellBase(title, body, "אספלט — אישור מהיר");
}
import {
  buildBrandedCaseEmail,
  buildBrandedDeliveryEmail,
  buildOpsPaymentAlertEmail,
  buildShellyInvoiceRequestEmail,
  buildEmployerReceivableReminder,
  buildDatabaseExpiryReminder,
  buildMatchIntroEmail,
  buildMatchConnectionEmail,
  buildOverdueOpsAlert,
  SERVICE_DISPLAY_NAMES,
  serviceKeyFromType,
} from "./lib/branded-case-emails";
import { buildContactCustomerEmail, buildContactAdminAlertEmail } from "./lib/email";
import {
  addCalendarDaysIso,
  formatDueDateHe,
  insertNet30Receivable,
  listOpenReceivables,
  makeInvoiceNo,
  markReceivableReminderSent,
  nextReceivableReminder,
} from "./lib/net30-receivables";
import { getQuestionsByIds, getRandomQuestions, pickScreeningQuestions } from "./data/question-bank";
import {
  createMatchAgentProfile,
  getMatchAgentProfile,
  getMatchAgentByServiceRequestId,
  activateMatchAgentProfile,
  listActiveMatchAgents,
  listPublicBoardMatchAgents,
  createMatchEmployerJob,
  getMatchEmployerJob,
  listActiveMatchJobs,
  toPublicMatchListings,
  listMatchPairsForServiceRequest,
  upsertMatchPair,
  markMatchPairNotified,
  markMatchPairIntroSent,
  recordMatchPairInterest,
  markMatchPairConnected,
  listIntroducedMatchPairs,
  getMatchPairById,
  type MatchSide,
  generateMatchCvStorageKey,
  listStaleActiveMatchAgents,
  listStaleActiveMatchJobs,
  markMatchAgentNudged,
  markMatchJobNudged,
  touchMatchAgentProfile,
  touchMatchEmployerJob,
  closeMatchAgentProfile,
  closeMatchEmployerJob,
  listRecentMatchPairs,
  type MatchAgentProfileRow,
  type MatchEmployerJobRow,
} from "./lib/match-db";
import {
  handleMatchPlatformRequest,
  recordMatchPlatformPayment,
  runMatchPlatformReminders,
  getMatchSessionUser,
  CANDIDATE_FEE,
} from "./lib/match-platform/router";
import { ensureMatchPlatformSchema } from "./lib/match-platform/schema-bootstrap";
import { CUSTOMER_ACCOUNT_SERVICE_TYPE } from "./lib/customer-account-signup";
import { renderMatchFinanceQueue } from "./lib/match-platform/admin-finance-html";
import { renderAdminMatchDashboard } from "./lib/match-admin-html";
import { scoreAgentAgainstJob } from "./lib/match-scoring";
import {
  createContractGenerationRequest,
  getContractGenerationRequest,
  getContractGenerationByServiceRequestId,
  saveGeneratedContractDraft,
  markContractGenerationDelivered,
} from "./lib/contract-generation-db";
import { generateContractHtml } from "./lib/contract-generation-template";
import { renderContractGenerationAdminDetail, renderContractGenerationPendingPage, renderContractGenerationDeliveryPage } from "./lib/contract-generation-html";
import { analyzeRightTimingWithAi, validateRightTimingDiagnosis } from "./lib/right-timing-ai-analysis";
import { computeTimingReport, parseTimingAsk, timingReportEmailHtml, timingReportForPrompt } from "./lib/timing-report-view";
import { chartForRow, prepareRightTimingAstro } from "./lib/right-timing-astro";
import { computeNatalChart } from "./lib/natal-chart";
import { skyTableEnd } from "./lib/timing-sky-table";
import { isShabbatInIsrael } from "./lib/shabbat";
import {
  createRightTimingRequest,
  getRightTimingRequest,
  getRightTimingByServiceRequestId,
  markRightTimingPaid,
  markRightTimingDelivered,
} from "./lib/right-timing-db";
import { renderRightTimingAdminDetail, renderRightTimingPendingPage, renderRightTimingDeliveryPage, renderOnePageSummary, renderTimeReading, renderQuestions, renderHebrewLayerSection } from "./lib/right-timing-html";
import { runQuestionBankEnrichment } from "./lib/question-bank-crawler";
import { DatabaseCrawlerAgent, normalizePhone } from "./lib/business-database/crawler-agent";
import {
  runScheduledFacebookAgent,
  generateFacebookPost,
  generatePoolPost,
  publishFacebookPost,
  FB_GROUPS_ENABLED,
  claimFacebookDay,
  releaseFacebookDay,
  getIsraelTimeInfo,
  detectCurrentSlot,
  type MarketingSlot,
} from "./lib/marketing/facebook-agent";
import { buildClaudeRequest, campaignKindForDay, checkCampaignText, israelDayIndex, pickCampaignArticle, pickCampaignService, sameSecret } from "./lib/marketing/campaign-brief";
import {
  scanAndDiscoverMarketingGroups,
  getNextMarketingGroup,
} from "./lib/marketing/group-scanner";
import {
  handleSiteOrders,
  runSiteOrdersDaily,
  type SiteOrdersEnv,
  type Deps as SiteOrdersDeps,
} from "./lib/site-orders/index";
import {
  handleClearing,
  runClearingSweep,
  type ClearingEnv,
  type ClearingDeps,
} from "./lib/clearing";

export interface Env {
  ASSETS: { fetch: typeof fetch };
  /** Days without a good load before a mirrored source is reported as stale (default 7). */
  SOURCE_STALE_DAYS?: string;
  RESEND_API_KEY: string;
  /**
   * Verified Resend sender, e.g. "על האספלט <noreply@al-haasfalt.com>".
   * al-haasfalt.com is confirmed Verified in the Resend dashboard
   * (checked 2026-09-04) and this secret is already set in Cloudflare -
   * real customer-facing delivery, not the onboarding-only fallback.
   */
  RESEND_FROM_EMAIL?: string;
  /** READY FOR PROVISIONING - see wrangler.jsonc d1_databases. */
  DB: D1Database;
  /** READY FOR PROVISIONING - see wrangler.jsonc r2_buckets. */
  CV_FILES: R2Bucket;
  /** Evidence and generated demand letters for the legal services. */
  EVIDENCE_FILES?: R2Bucket;
  /** READY FOR PROVISIONING - Cloudflare secret, the password for /admin/login. Never invent a value for this. */
  ADMIN_SECRET?: string;
  /** Separate editor secret for Article Studio (/editor/login), scoped only to /admin/article-studio*. */
  EDITOR_SECRET?: string;
  /** Optional comma-separated IPs (e.g. Oded's IP) excluded from visitor email alerts; checked in memory only, never stored or emailed. */
  OWNER_EXCLUDED_IPS?: string;
  /** Worker secret (32+ random bytes) that signs links and codes. Falls back to ADMIN_SECRET while unset. */
  LINK_SIGNING_KEY?: string;
  /** Optional ops mailbox override. */
  OPS_EMAIL?: string;
  /** Set to "on" in Cloudflare dashboard to enable live 48h post-order feedback emails in daily cron. Default is dormant/dry-run. */
  FEEDBACK_EMAIL_LIVE?: string;
  /** READY FOR PROVISIONING - PayPal REST app client ID (sandbox). Never invent a value for this. */
  PAYPAL_CLIENT_ID?: string;
  /** READY FOR PROVISIONING - PayPal REST app secret. */
  PAYPAL_SECRET?: string;
  PAYPAL_CLIENT_SECRET?: string;
  /** READY FOR PROVISIONING - PayPal webhook ID from the sandbox app's webhook config, used for signature verification. Never invent a value for this. */
  PAYPAL_WEBHOOK_ID?: string;
  /** Optional pin: "live" or "sandbox". Unset = the environment is detected from the credentials. */
  PAYPAL_MODE?: string;
  /** First-party payment test bypass code. Empty/unset disables the bypass entirely. */
  PAYMENT_TEST_BYPASS_CODE?: string;
  /** Local QA only (wrangler dev --var E2E_LOCAL_PAYPAL_SANDBOX:1): treat PayPal as sandbox without reaching PayPal. Production hosts stay refused by paymentBypassAllowed. Never set in production. */
  E2E_LOCAL_PAYPAL_SANDBOX?: string;
  /** Golden-case runner (/api/qa/golden-run) token; unset = the route answers 404. Secret, never in wrangler.jsonc. */
  GOLDEN_RUN_TOKEN?: string;
  /** Local QA only (wrangler dev --var DOC_AI_FIXTURE:1): "כל מסמך ומסמך" AI calls return a fixed sample when no Anthropic key is set. Never set in production. */
  DOC_AI_FIXTURE?: string;
  /** Optional. A flat ILS amount (e.g. "5") charged at checkout for every catalog service during a live-payment smoke test. Pages keep showing list prices. Unset = list prices charged. */
  LAUNCH_TEST_PRICE_ILS?: string;
  /** Internal test coupons, "CODE=PERCENT,..." (e.g. "Op25=25,Op100=100"). Unset = no coupons. Never commit codes. */
  TEST_COUPONS?: string;
  /** READY FOR PROVISIONING - Google Places API (New) key, restricted to Places API only. Gates real business-database discovery in DatabaseCrawlerAgent; absent means the crawler only re-verifies existing rows. Never invent a value for this. */
  GOOGLE_PLACES_API_KEY?: string;
  PLACES_MONTHLY_CAP?: string;
  PHONE_ENRICH_PER_DAY?: string;
  /** READY FOR PROVISIONING - Gemini API key (aistudio.google.com, free tier). Gates real AI document analysis for GoReady. Never invent a value for this. */
  GEMINI_API_KEY?: string;
  /** Workers AI (speech-to-text for screening videos). */
  AI?: { run(model: string, input: Record<string, unknown>): Promise<unknown> };
  /** Cloudflare Browser Run (PDF from HTML); free daily allowance on the Workers plan. */
  BROWSER?: { quickAction(action: "pdf" | "screenshot", options: Record<string, unknown>): Promise<Response> };
  /** Anthropic key for the Claude-backed tasks. Never invent a value for this. */
  ANTHROPIC_API_KEY?: string;
  /** Per-tier model overrides - see lib/ai-models.ts. Changing these needs no deploy. */
  AI_MODEL_HEAVY?: string;
  AI_MODEL_STANDARD?: string;
  AI_MODEL_CHEAP?: string;
  /** READY FOR PROVISIONING - Google Cloud OAuth client ID (Gmail + Calendar CRM connect flow). Never invent a value for this. */
  GOOGLE_CLIENT_ID?: string;
  /** READY FOR PROVISIONING - Google Cloud OAuth client secret. Never invent a value for this. */
  GOOGLE_CLIENT_SECRET?: string;
  /** READY FOR PROVISIONING - AES-GCM key (32 random bytes, base64), version 1, encrypting stored Gmail/Calendar tokens. Never invent a value for this. */
  GOOGLE_TOKEN_KEY_V1?: string;
  /** Facebook Marketing Agent: target page (no default), page token, and the live switch ("on" = really post). */
  FB_PAGE_ID?: string;
  FB_PAGE_TOKEN?: string;
  FB_LIVE_POSTING?: string;
  /** Make.com Custom webhook (scenario "ASPHALT"): the Facebook agent POSTs posts here; Make publishes to the page. Secret. */
  MAKE_WEBHOOK_URL?: string;
  /** Shared secret the daily Make campaign scenario sends as x-campaign-token. Unset = campaign endpoints off. */
  CAMPAIGN_TOKEN?: string;
  /** Shared secret for GET /api/social/facebook-next?key=<SECRET_KEY> (Make.com weighted 14-slot Facebook queue). Falls back to CAMPAIGN_TOKEN if unset. */
  FACEBOOK_NEXT_SECRET?: string;
  SOCIAL_NEXT_SECRET?: string;
  /** "on" = the daily campaign alternates services and field-sales articles. Off by default (Oded, 22.10.2026: images only for now). */
  CAMPAIGN_ARTICLES?: string;
  /** "make" = the daily page post comes from the Make campaign scenario and the built-in Facebook agent stands down. */
  FB_CAMPAIGN_MODE?: string;
  /** Make.com Custom webhook for the TikTok photo scenario. Secret. Real sends also need TIKTOK_LIVE_POSTING=on. */
  TIKTOK_MAKE_WEBHOOK_URL?: string;
  TIKTOK_LIVE_POSTING?: string;
  FACEBOOK_PAGE_ID?: string;
  FB_PAGE_ACCESS_TOKEN?: string;
  FACEBOOK_PAGE_ACCESS_TOKEN?: string;
  FB_ACCESS_TOKEN?: string;
  /** Official Instagram Business Account ID linked to the Facebook Page (Meta Graph API v21.0). */
  IG_USER_ID?: string;
  /** Direct Make-free Meta Graph API switch: "on" = live publish (1/day, Sun-Thu daytime only); unset/other = safe DRY RUN. */
  META_DIRECT_LIVE?: string;
  /** Published Google Sheet CSV URL for /shetach/jobs/ (set via `wrangler secret put JOBS_SHEET_CSV_URL`). */
  JOBS_SHEET_CSV_URL?: string;
  /** Optional Cloudflare Turnstile secret for /api/jobs/submit spam protection. */
  TURNSTILE_SECRET_KEY?: string;
  /** Optional admin API key used for signing employer job approval links. */
  ADMIN_API_KEY?: string;
  /** Website orders payment keys (Invoice4U) — left unset until Oded opens payments. */
  I4U_API_KEY?: string;
  I4U_ENV?: string;
  I4U_METHODS?: string;
  I4U_DOCS?: string;
  SITE_ORDERS_PAYMENTS?: string;
}

const TO_EMAIL = "odedperetz770@gmail.com";
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ACCEPTED_FILE_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const VALID_DOMAINS: TargetDomain[] = Object.keys(ATS_KEYWORDS) as TargetDomain[];

// Best-effort, single-isolate rate limit - not a distributed/durable limiter.
// Cloudflare Workers can spin up multiple isolates across edge locations, so
// a determined abuser spread across regions isn't fully blocked by this.
// A production-grade version would use a Durable Object or KV, both of
// which need a namespace created in the Cloudflare dashboard first - flagged
// as a follow-up, not silently pretended away. This still stops the common
// case (a script hammering the endpoint from one location).
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX_REQUESTS = 12;
const requestLog = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (requestLog.get(ip) ?? []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  timestamps.push(now);
  requestLog.set(ip, timestamps);
  return timestamps.length > RATE_LIMIT_MAX_REQUESTS;
}

/**
 * Shared D1-backed limits (key = route + client IP from CF-Connecting-IP).
 * Returns a 429 Response when any limit is exceeded, else null. Falls back to
 * the in-memory limiter when the DB is missing or unreachable.
 */
async function d1RateLimited(
  env: Env,
  request: Request,
  route: string,
  limits: Array<{ limit: number; windowSec: number; tag?: string }>,
  message: string = RATE_LIMIT_MESSAGE,
  asHtml?: (message: string) => Response,
): Promise<Response | null> {
  const ip = clientIp(request);
  const hit = await checkRateLimits(env.DB, route, ip, limits, () => isRateLimited(ip));
  if (!hit) return null;
  if (asHtml) {
    const res = asHtml(message);
    res.headers.set("Retry-After", String(hit.retryAfterSec));
    return res;
  }
  return Response.json({ ok: false, error: message }, { status: 429, headers: { "Retry-After": String(hit.retryAfterSec) } });
}

const REJECTED_FILE_MESSAGE = "אחד הקבצים לא התקבל (סוג או גודל לא נתמכים).";
/** Appended to a success message when some uploads were dropped, so the customer is never left guessing. */
function rejectedFilesNote(rejected: string[]): string {
  return rejected.length ? ` ${REJECTED_FILE_MESSAGE}` : "";
}

const SCREENING_VIDEO_MAX_BYTES = 50 * 1024 * 1024;
const SCREENING_VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

const HOURLY_10 = [{ limit: 10, windowSec: 3600, tag: "h" }];
// Independent rate limiter for marketing-event ingestion (Phase 3A.2) - its
// own Map, deliberately never sharing state or a function with
// isRateLimited()/requestLog above. That budget (3 requests/60s) is sized
// for real service submissions and must stay reserved for them; a visitor
// who simply browses a few pages would already exceed it before ever
// reaching a form. This endpoint receives one batched request per flush
// (see marketing-attribution.ts's flushMarketingEvents()), not one per
// event, so a higher but still bounded ceiling is appropriate here.
const MARKETING_RATE_LIMIT_WINDOW_MS = 60_000;
const MARKETING_RATE_LIMIT_MAX_REQUESTS = 20;
const marketingRequestLog = new Map<string, number[]>();

function isMarketingRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (marketingRequestLog.get(ip) ?? []).filter((t) => now - t < MARKETING_RATE_LIMIT_WINDOW_MS);
  timestamps.push(now);
  marketingRequestLog.set(ip, timestamps);
  return timestamps.length > MARKETING_RATE_LIMIT_MAX_REQUESTS;
}

const BYPASS_RATE_LIMIT_WINDOW_MS = 60_000;
const BYPASS_RATE_LIMIT_MAX_REQUESTS = 8;
const bypassRequestLog = new Map<string, number[]>();

function isBypassRateLimited(ip: string): boolean {
  const now = Date.now();
  const timestamps = (bypassRequestLog.get(ip) ?? []).filter((t) => now - t < BYPASS_RATE_LIMIT_WINDOW_MS);
  timestamps.push(now);
  bypassRequestLog.set(ip, timestamps);
  return timestamps.length > BYPASS_RATE_LIMIT_MAX_REQUESTS;
}

import { checkDatabaseAntiScrapingWaf } from "./lib/database-waf";

// R2 Cleanup Policy: deletes temporary files uploaded over 24h ago
/**
 * Weekly: purge customer content past its retention period (src/lib/retention.ts).
 * Report-only until RETENTION_ENFORCE is switched on.
 */
async function runRetentionSweep(env: Env): Promise<void> {
  if (!env.DB) return;
  await ensureFormDraftsTable(env.DB);
  await env.DB.prepare(`DELETE FROM form_drafts WHERE expires_at < ?`).bind(new Date().toISOString()).run();
  // Keep rows for longer than the longest window in use (goready-unlock: 30 days).
  await purgeOldRateLimits(env.DB, 31 * 86400);
  // Job-tailored CV: the customer's photo is deleted 30 days after delivery (privacy policy).
  const photoCut = new Date(Date.now() - 30 * 86400_000).toISOString();
  const { results: photos } = await env.DB.prepare(
    `SELECT id, payload_json FROM service_requests WHERE service_type LIKE 'cv_custom%' AND delivered_at IS NOT NULL AND delivered_at < ? AND json_extract(payload_json, '$.photoKey') IS NOT NULL LIMIT 100`,
  ).bind(photoCut).all<{ id: string; payload_json: string }>();
  for (const r of photos ?? []) {
    const pl = JSON.parse(r.payload_json || "{}");
    await env.CV_FILES?.delete(pl.photoKey).catch(() => null);
    delete pl.photoKey;
    await env.DB.prepare("UPDATE service_requests SET payload_json = ? WHERE id = ?").bind(JSON.stringify(pl), r.id).run();
  }
  // "כל מסמך ומסמך": the signature-block images (selfie, drawn signature, annex photos) are deleted
  // 30 days after delivery, whatever RETENTION_ENFORCE says. The slots in docImages keep their
  // position (images are addressed by index) but lose their key; the article image is not touched.
  const { results: docPhotos } = await env.DB.prepare(
    `SELECT id, payload_json FROM service_requests WHERE service_type = ? AND delivered_at IS NOT NULL AND delivered_at < ?
     AND (payload_json LIKE '%"role":"selfie"%' OR payload_json LIKE '%"role":"signature"%' OR payload_json LIKE '%"role":"annex"%') LIMIT 100`,
  ).bind(DOC_SERVICE_TYPE, photoCut).all<{ id: string; payload_json: string }>();
  for (const r of docPhotos ?? []) {
    let pl: Record<string, any> = {};
    try { pl = JSON.parse(r.payload_json || "{}"); } catch { continue; }
    const gone = new Set<string>();
    pl.docImages = (Array.isArray(pl.docImages) ? pl.docImages : []).map((img: any) => {
      if (!img || !["selfie", "signature", "annex"].includes(img.role)) return img;
      if (typeof img.key === "string" && img.key) gone.add(img.key);
      return { key: "", mime: img.mime, role: "removed", removedAt: new Date().toISOString() };
    });
    let deleted = true;
    for (const k of gone) {
      const ok = await env.CV_FILES?.delete(k).then(() => true).catch(() => false);
      if (ok === false) deleted = false;
    }
    if (!deleted) continue; // try again next week; the payload still points at the files
    try {
      pl.evidenceFilesJson = JSON.stringify((JSON.parse(String(pl.evidenceFilesJson || "[]")) as Array<{ storageKey: string }>).filter((e) => !gone.has(e.storageKey)));
    } catch { }
    await env.DB.prepare("UPDATE service_requests SET payload_json = ? WHERE id = ?").bind(JSON.stringify(pl), r.id).run();
  }
  // Anonymous usage counts are kept 12 months.
  const cutoff12m = new Date(Date.now() - 365 * 86400_000).toISOString();
  await env.DB.prepare(`DELETE FROM marketing_events WHERE created_at < ?`).bind(cutoff12m).run().catch(() => null);
  // 12-month (365-day) automatic cleanup of form inquiry tables, skipping rows where keep_requested = 1.
  for (const tbl of ["contacts", "driver_shield_requests", "cv_polish_requests", "before_sign_requests", "right_timing_requests", "contract_generation_requests", "refund_requests"]) {
    await env.DB.prepare(`DELETE FROM ${tbl} WHERE created_at < ? AND COALESCE(keep_requested, 0) = 0`).bind(cutoff12m).run().catch(() => null);
  }
  // Cases past their period (src/lib/retention-purge.ts): files, links and content go; the case row
  // stays. Anything wider waits in PENDING_APPROVAL (retention.ts), all off.
  const buckets = [env.CV_FILES, env.EVIDENCE_FILES];
  const pendingRun = RETENTION_ENFORCE ? await retryPendingFileDeletes(env.DB, buckets) : { cases: 0, stillPending: 0, storageUnavailable: false };
  const due = await findDueCases(env.DB, Date.now(), 50);
  let purged = 0;
  let conflicts = 0;
  let noStorage = 0;
  let retry = pendingRun.stillPending;
  if (RETENTION_ENFORCE) {
    for (const { row, why } of due) {
      const res = await purgeCase(env.DB, buckets, row.id, why);
      if (res.purged) purged++;
      if (res.pendingKeys.length) retry++;
      if (res.conflict) conflicts++;
      if (res.storageUnavailable) noStorage++;
    }
  }
  if (conflicts || noStorage) retry += conflicts + noStorage;
  // Tables no sweep covers yet: counted only, nothing deleted, until periods are decided.
  const uncovered = (await scanUncoveredTables(env.DB).catch(() => [])).filter((t) => (t.count ?? 0) > 0);
  if (due.length || uncovered.length) {
    await notifyOpsRecipients(env, {
      subject: RETENTION_ENFORCE ? `מחיקת מידע לפי מדיניות השמירה — ${purged} תיקים` : `דוח שמירת מידע — ${due.length} תיקים עברו את תקופת השמירה (לא נמחק)`,
      html: `<div dir="rtl" style="font-family:sans-serif">
        <p>${RETENTION_ENFORCE ? `נמחקו קבצים ותוכן של ${purged} תיקים. רשומת התיק נשארה.` : "מצב דיווח בלבד: עדיין לא נמחק דבר. המחיקה תופעל אחרי שתאשר את תקופות השמירה."}</p>
        <p>נמסרו לפני יותר מ-${DELIVERED_RETENTION_DAYS} יום: ${due.filter((d) => d.why === "delivered").length}. לא שולמו מעל ${UNPAID_RETENTION_DAYS} יום: ${due.filter((d) => d.why === "unpaid").length}.${retry ? ` ${retry} תיקים יטופלו בריצה הבאה (שינוי בתיק בזמן המחיקה, אחסון לא זמין או מחיקת קובץ שנכשלה).` : ""}</p>
        ${uncovered.length ? `<p><strong>טבלאות שעדיין אין להן תקופת שמירה (לא נמחק דבר):</strong></p><ul>${uncovered.map((t) => `<li>${t.holds}: ${t.count} רשומות ישנות מ-${t.olderThanDays} יום</li>`).join("")}</ul>` : ""}</div>`,
    }).catch(() => null);
  }
}

async function cleanupExpiredTempFiles(bucket: R2Bucket, db: D1Database): Promise<{ deletedCount: number }> {
  let deletedCount = 0;
  try {
    const now = Date.now();
    const ONE_DAY_MS = 24 * 60 * 60 * 1000;
    // Only true temp files. Driver-shield tickets are read after payment (which
    // can be days later), so they follow the retention policy instead.
    for (const prefix of ["temp/", "screening_videos/"]) {
      let cursor: string | undefined;
      do {
        const list = await bucket.list({ prefix, limit: 1000, cursor });
        for (const obj of list.objects) {
          if (now - obj.uploaded.getTime() > ONE_DAY_MS) {
            await bucket.delete(obj.key);
            deletedCount++;
          }
        }
        cursor = list.truncated ? list.cursor : undefined;
      } while (cursor);
    }
    if (deletedCount > 0) {
      await db.prepare(`
        INSERT INTO notifications_log (id, recipient_email, notification_type, status, error_details, created_at)
        VALUES (?, 'admin@al-haasfalt.com', 'R2_CLEANUP', 'COMPLETED', ?, CURRENT_TIMESTAMP)
      `).bind(`CLEANUP-${now}`, `Deleted ${deletedCount} expired temporary R2 files (>24h).`).run().catch(() => null);
    }
  } catch (e) {
    console.warn("[R2 Cleanup Warning]", e);
  }
  return { deletedCount };
}

/** Strips control characters (incl. CR/LF) so user input can't inject extra email headers. */
function sanitizeHeaderField(value: unknown, maxLen = 200): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\r\n\x00-\x1f]/g, "").trim().slice(0, maxLen);
}

function readOptionalMediaUrl(raw: unknown): { url: string } | Response {
  const parsed = sanitizeOptionalMediaUrl(raw);
  if (!parsed.ok) return Response.json({ error: parsed.error }, { status: 400 });
  return { url: parsed.url };
}

/** Host answered: 2xx/3xx, Knesset 247, or WAF/auth 401/403/405/429 (source is up, scrape blocked). */
function isReachableHttpStatus(status: number): boolean {
  if ((status >= 200 && status < 400) || status === 247) return true;
  return status === 401 || status === 403 || status === 405 || status === 429;
}

async function checkUrlReachable(url: string, timeoutMs = 5000): Promise<boolean> {
  const headers = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml,application/json;q=0.9,*/*;q=0.8",
  };
  const tryOnce = async (method: "HEAD" | "GET"): Promise<boolean> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(url, { method, signal: controller.signal, redirect: "follow", headers });
      return isReachableHttpStatus(response.status);
    } catch {
      return false;
    } finally {
      clearTimeout(timeout);
    }
  };
  if (await tryOnce("HEAD")) return true;
  return tryOnce("GET");
}


/** Decodes a base64 string (as sent by ResumeUploadForm.astro's FileReader) into raw bytes for R2 storage. */
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function handleSubmitResume(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const name = sanitizeHeaderField(body.name, 100);
  const phone = sanitizeHeaderField(body.phone, 30);
  const email = sanitizeHeaderField(body.email, 150);
  const targetDomain = sanitizeHeaderField(body.targetDomain, 30) as TargetDomain;
  const standoutQualities = typeof body.standoutQualities === "string" ? body.standoutQualities.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const underratedAchievements = typeof body.underratedAchievements === "string" ? body.underratedAchievements.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const freeText = typeof body.freeText === "string" ? body.freeText.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const fileName = sanitizeHeaderField(body.fileName, 200);
  const fileType = typeof body.fileType === "string" ? body.fileType : "";
  const fileBase64 = typeof body.fileBase64 === "string" ? body.fileBase64 : "";
  const extractedText = typeof body.extractedText === "string" ? body.extractedText.slice(0, 50_000) : "";

  if (!name || !phone || !fileName || !fileBase64) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  if (!VALID_DOMAINS.includes(targetDomain)) {
    return Response.json({ error: "תחום יעד לא תקין." }, { status: 400 });
  }
  if (!ACCEPTED_FILE_TYPES.includes(fileType)) {
    return Response.json({ error: "סוג קובץ לא נתמך." }, { status: 400 });
  }
  // Base64 is ~4/3 the size of the original binary - approximate the real byte size before decoding.
  const approxBytes = (fileBase64.length * 3) / 4;
  if (approxBytes > MAX_FILE_BYTES) {
    return Response.json({ error: "הקובץ גדול מדי." }, { status: 400 });
  }

  // Persist a durable service-request trail (mirrors the cv_polish pattern in
  // handleSubmitCvPolish below) so this submission is tracked in D1/R2 and
  // visible in /admin even if the notification email that follows fails to
  // send - existing email behavior/error handling is unchanged from here on.
  const fileBytes = base64ToArrayBuffer(fileBase64);
  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "interview_prep",
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: { targetDomain, standoutQualities, underratedAchievements, freeText },
  });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "interview_prep",
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });
  const storageKey = generateStorageKey(fileName);
  await putCvFile(env.CV_FILES, storageKey, fileBytes, fileType);
  await insertCvFile(env.DB, {
    service_request_id: serviceRequestId,
    version_number: 0,
    uploaded_by: "client",
    storage_key: storageKey,
    original_filename: fileName,
    mime_type: fileType,
    file_size: fileBytes.byteLength,
  });

  const atsResult = extractedText ? matchKeywords(extractedText, targetDomain) : null;

  const atsHtml = atsResult
    ? `<p><strong>התאמת מילות מפתח (${escapeHtml(targetDomain)}): ${atsResult.matchPercent}%</strong></p>
       <p>נמצאו: ${atsResult.matched.map(escapeHtml).join(", ") || "-"}</p>
       <p>חסרות: ${atsResult.missing.map(escapeHtml).join(", ") || "-"}</p>`
    : `<p>לא נמצא טקסט הניתן לחילוץ מהקובץ (ייתכן וזהו סריקה/תמונה) - לא בוצעה בדיקת מילות מפתח.</p>`;

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const emailHtml = `
    <div dir="rtl" style="font-family: sans-serif;">
      <h2>פנייה חדשה - שירותי קורות חיים</h2>
      <p><strong>שם:</strong> ${escapeHtml(name)}</p>
      <p><strong>טלפון:</strong> ${escapeHtml(phone)}</p>
      <p><strong>אימייל:</strong> ${escapeHtml(email) || "-"}</p>
      <p><strong>תחום יעד:</strong> ${escapeHtml(targetDomain)}</p>
      <hr />
      <p style="color:#888; font-size:13px;">מה שלמטה הוא דיווח עצמי של המועמד - לא מאומת, לא לקחת כעובדה עד לאישור בשיחה</p>
      <p><strong>מה מייחד אותו (לדבריו):</strong><br>${escapeHtml(standoutQualities) || "-"}</p>
      <p><strong>הישגים שלדעתו לא באים לידי ביטוי (לדבריו):</strong><br>${escapeHtml(underratedAchievements) || "-"}</p>
      <p><strong>מה עוד כתב:</strong><br>${escapeHtml(freeText) || "-"}</p>
      <hr />
      ${atsHtml}
      <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
    </div>
  `;

  const emailSubject = `קורות חיים חדשים: ${name} (${targetDomain})`;

  if (!env.RESEND_API_KEY) {
    await logEvent(env.DB, {
      requestId: serviceRequestId,
      customerId,
      serviceType: "interview_prep",
      eventType: "EMAIL_FAILED",
      actorType: "system",
      metadata: { to: TO_EMAIL, subject: emailSubject, error: "RESEND_API_KEY not configured" },
    });
    return Response.json(
      { error: "שירות השליחה אינו זמין כעת. נא לפנות דרך טופס יצירת הקשר באתר." },
      { status: 503 },
    );
  }

  // Not routed through the shared sendEmail() helper - this is the one
  // handler that needs an attachment, which that helper doesn't support (see
  // its own comment). Result-checking/logging below mirrors sendEmail()'s
  // shape exactly, but the fetch call itself is unchanged from before Phase
  // 1B - same request, same recipient, same content.
  const resendResponse = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.RESEND_API_KEY}`,
      "Content-Type": "application/json; charset=utf-8",
    },
    body: JSON.stringify({
      from: env.RESEND_FROM_EMAIL || BRANDED_FROM_DEFAULT,
      to: [...OPS_ALERT_RECIPIENTS],
      reply_to: email || undefined,
      subject: emailSubject,
      html: withUtf8Meta(emailHtml),
      attachments: [{ filename: fileName, content: fileBase64 }],
    }),
  });

  if (!resendResponse.ok) {
    const errText = await resendResponse.text().catch(() => "");
    console.error("Resend send failed", resendResponse.status, errText);
    await logEvent(env.DB, {
      requestId: serviceRequestId,
      customerId,
      serviceType: "interview_prep",
      eventType: "EMAIL_FAILED",
      actorType: "system",
      metadata: { to: TO_EMAIL, subject: emailSubject, error: `${resendResponse.status}: ${errText.slice(0, 500)}` },
    });
    return Response.json({ error: "השליחה נכשלה. אפשר לנסות שוב, או ליצור קשר בטלפון/וואטסאפ." }, { status: 502 });
  }

  const resendBody = (await resendResponse.json().catch(() => null)) as { id?: string } | null;
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "interview_prep",
    eventType: "EMAIL_SENT",
    actorType: "system",
    metadata: { to: TO_EMAIL, subject: emailSubject, resendId: resendBody?.id ?? null },
  });

  return Response.json({ ok: true });
}

async function lookupCompanyHints(env: Env, companyName: string): Promise<string> {
  if (!env.DB || companyName.length < 2) return "";
  try {
    const term = companyName.replace(/[%_]/g, "");
    if (term.length < 2) return "";
    const { results } = await env.DB.prepare(
      `SELECT business_name, city, region, category, phone FROM local_businesses
       WHERE business_name LIKE ? LIMIT 5`,
    ).bind(`%${term}%`).all<{ business_name: string; city: string; region: string; category: string; phone: string }>();
    if (!results?.length) return "";
    return results.map((r) => `${r.business_name} · ${r.city} · ${r.region} · ${r.category} · ${r.phone || "ללא טלפון"}`).join(" | ");
  } catch {
    return "";
  }
}

async function handleSubmitInterviewPrep(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const candidateName = sanitizeHeaderField(body.candidate_name, 100);
  const phone = sanitizeHeaderField(body.candidate_phone, 30).replace(/[-\s]/g, "");
  const company = sanitizeHeaderField(body.target_company_name, 150);
  const role = sanitizeHeaderField(body.target_role, 60);
  const industry = sanitizeHeaderField(body.industry_vertical, 40);
  const experience = sanitizeHeaderField(body.current_experience_level, 20);
  const mode = sanitizeHeaderField(body.simulation_mode, 20) || "text";
  const spots = Array.isArray(body.weak_spot_focus)
    ? (body.weak_spot_focus as unknown[]).filter((s) => typeof s === "string").slice(0, 8) as string[]
    : [];
  if (!candidateName || !phone || !company || !role || !industry || !experience || spots.length < 1) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  if (!isIsraeliPhone(phone)) {
    return Response.json({ error: "מספר טלפון ישראלי לא תקין." }, { status: 400 });
  }
  const companyHits = await lookupCompanyHints(env, company);
  const customerId = await upsertCustomer(env.DB, { email: "", phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "interview_prep",
    contactName: candidateName,
    contactEmail: "",
    contactPhone: phone,
    payload: {
      target_company_name: company,
      target_role: role,
      industry_vertical: industry,
      current_experience_level: experience,
      weak_spot_focus: spots.join(","),
      simulation_mode: mode,
      company_d1_hits: companyHits,
    },
  });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "interview_prep",
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });
  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  await notifyOpsRecipients(env, {
    subject: `סימולציית ראיון — ${candidateName} ל-${company}`,
    html: `<div dir="rtl" style="font-family:sans-serif">
      <h2>פרטי סימולציית ראיון</h2>
      <p><strong>שם:</strong> ${escapeHtml(candidateName)}</p>
      <p><strong>טלפון:</strong> ${escapeHtml(phone)}</p>
      <p><strong>חברה:</strong> ${escapeHtml(company)}</p>
      <p><strong>תפקיד:</strong> ${escapeHtml(role)}</p>
      <p><strong>ענף:</strong> ${escapeHtml(industry)}</p>
      <p><strong>ניסיון:</strong> ${escapeHtml(experience)}</p>
      <p><strong>נקודות חולשה:</strong> ${escapeHtml(spots.join(", "))}</p>
      <p><strong>מצב:</strong> ${mode === "audio" ? "קולי — לתיאום במפגש (אין בוט קולי באתר)" : "טקסט / מפגש"}</p>
      <p><strong>התאמות במאגר D1:</strong> ${escapeHtml(companyHits) || "לא נמצאו שורות תואמות בשם החברה"}</p>
      <p><a href="${adminUrl}">פתיחה באזור הניהול</a></p>
    </div>`,
  });
  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

async function handleSubmitContact(request: Request, env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ error: "db" }, { status: 503 });
  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const name = sanitizeHeaderField(body.name, 100);
  const phone = sanitizeHeaderField(body.phone, 30).replace(/[-\s]/g, "");
  const email = sanitizeHeaderField(body.email, 150);
  const service = sanitizeHeaderField(body.service, 80);
  const subject = sanitizeHeaderField(body.subject, 150);
  const message = typeof body.message === "string" ? body.message.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const isLectureInquiry =
    body.category === "lecture-inquiry" ||
    body.category === "lecture-updates" ||
    service === "הרצאה – בקשה להזמנה לצוות";
  if (isLectureInquiry) {
    const hasEmail = Boolean(email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    const hasPhone = Boolean(phone && isIsraeliPhone(phone));
    if (!name || (!hasEmail && !hasPhone)) {
      return Response.json({ error: "נא למלא שם וטלפון או כתובת מייל תקינה." }, { status: 400 });
    }
    if (phone && !isIsraeliPhone(phone)) {
      return Response.json({ error: "מספר טלפון ישראלי לא תקין." }, { status: 400 });
    }
  } else {
    if (!name || !phone) {
      return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
    }
    if (!isIsraeliPhone(phone)) {
      return Response.json({ error: "מספר טלפון ישראלי לא תקין." }, { status: 400 });
    }
  }
  const mailArgs = { name, email, phone, service, subject, message };
  const db = env.DB;
  const sendAdminAlert = async (requestId: string | null) => {
    const adminAlert = buildContactAdminAlertEmail({ ...mailArgs, requestId: requestId ?? "unsaved" });
    const result = await notifyOpsRecipients(env, { replyTo: email || undefined, subject: adminAlert.subject, html: adminAlert.html });
    return { ok: result.ok, error: result.error, subject: adminAlert.subject };
  };
  let lastSubject = "";
  const outcome = await processContactInquiry({
    save: async () => {
      const customerId = await upsertCustomer(db, { email, phone });
      const id = await createServiceRequest(db, {
        serviceType: "contact_inquiry",
        contactName: name,
        contactEmail: email,
        contactPhone: phone,
        payload: { service, subject, message },
      });
      await logEvent(db, { requestId: id, customerId, serviceType: "contact_inquiry", eventType: "REQUEST_CREATED", actorType: "client" });
      return id;
    },
    notify: async (requestId) => {
      const r = await sendAdminAlert(requestId);
      lastSubject = r.subject;
      return r;
    },
    markPending: async (requestId, error) => {
      await db
        .prepare(
          "UPDATE service_requests SET notify_status = 'pending', notify_error = ?, notify_attempts = 0, updated_at = ? WHERE id = ?",
        )
        .bind(error.slice(0, 300), new Date().toISOString(), requestId)
        .run();
    },
    afterSuccess: async (requestId) => {
      await applyServiceGmailLabel(env, "contact_inquiry", lastSubject);
      if (email && requestId) {
        const customerMail = buildContactCustomerEmail({ ...mailArgs, requestId });
        await sendEmail(env, { to: email, subject: customerMail.subject, html: customerMail.html }).catch(() => null);
      }
    },
    log: (m, d) => console.error(m, d ?? ""),
  });
  return Response.json(outcome.body, { status: outcome.status });
}

/** Cron: retries contact notifications that failed at submit time (bounded batch, only when Resend is configured). */
async function runContactNotifyRetries(env: Env): Promise<void> {
  if (!env.DB || !env.RESEND_API_KEY) return;
  const db = env.DB;
  await retryPendingContactNotifications({
    now: () => new Date(),
    listPending: async (olderThanIso, limit) => {
      const { results } = await db
        .prepare(
          `SELECT id, notify_attempts FROM service_requests
           WHERE service_type = 'contact_inquiry' AND notify_status = 'pending'
             AND (notify_last_attempt_at IS NULL OR notify_last_attempt_at < ?)
           ORDER BY created_at LIMIT ?`,
        )
        .bind(olderThanIso, limit)
        .all<{ id: string; notify_attempts: number }>();
      return results ?? [];
    },
    resend: async (id) => {
      const row = await getServiceRequest(db, id);
      if (!row) return { ok: false, error: "row missing" };
      let p: Record<string, any> = {};
      try {
        p = JSON.parse(row.payload_json ?? "{}");
      } catch {
        /* keep empty */
      }
      const alert = buildContactAdminAlertEmail({
        name: row.contact_name ?? "",
        email: row.contact_email ?? "",
        phone: row.contact_phone ?? "",
        service: String(p.service ?? ""),
        subject: String(p.subject ?? ""),
        message: String(p.message ?? ""),
        requestId: id,
      });
      return notifyOpsRecipients(env, { replyTo: row.contact_email || undefined, subject: alert.subject, html: alert.html });
    },
    record: async (id, status, attempts, error, atIso) => {
      await db
        .prepare("UPDATE service_requests SET notify_status = ?, notify_attempts = ?, notify_error = ?, notify_last_attempt_at = ?, updated_at = ? WHERE id = ?")
        .bind(status, attempts, error ? error.slice(0, 300) : null, atIso, atIso, id)
        .run();
    },
  });
}

/**
 * Daily Make campaign, step 1: which service to promote today (src/lib/marketing/campaign-brief.ts).
 * Claims today's single page post, so the built-in agent or a second run cannot post as well.
 * Returns only approved service text and a link; no lead details.
 */
async function handleCampaignBrief(request: Request, env: Env): Promise<Response> {
  if (!env.CAMPAIGN_TOKEN) return Response.json({ post: false, reason: "campaign not configured" }, { status: 503 });
  if (!sameSecret(request.headers.get("x-campaign-token") ?? "", env.CAMPAIGN_TOKEN)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  const now = new Date();
  if (isShabbatInIsrael(now)) return Response.json({ post: false, reason: "Shabbat in Israel" });
  const { dateStr } = getIsraelTimeInfo(now);
  if (!(await claimFacebookDay(env.DB, dateStr, now.toISOString()))) {
    return Response.json({ post: false, reason: `already posted on ${dateStr}` });
  }
  // Only the service and subject of recent contact requests, never who sent them.
  let inquiries: string[] = [];
  try {
    const rows = await env.DB?.prepare(
      "SELECT payload_json FROM service_requests WHERE service_type = 'contact_inquiry' AND created_at >= ? ORDER BY created_at DESC LIMIT 200",
    )
      .bind(new Date(now.getTime() - 14 * 86_400_000).toISOString())
      .all();
    inquiries = (rows?.results ?? []).map((r: any) => {
      try {
        const p = JSON.parse(String(r.payload_json ?? "{}"));
        return `${p.service ?? ""} ${p.subject ?? ""}`;
      } catch {
        return "";
      }
    });
  } catch (e) {
    console.warn("[campaign] demand query failed", e);
  }
  // CAMPAIGN_ARTICLES=on: even days a service with a Drive image, odd days a field-sales article as a
  // link post (needs the article branch in the Make scenario). Off (default): every day a service.
  const dayIndex = israelDayIndex(dateStr);
  const pool = await loadFbPool(env).catch(() => []);
  let kind = String(env.CAMPAIGN_ARTICLES ?? "").toLowerCase() === "on" ? campaignKindForDay(dayIndex) : "service";
  let service = kind === "article" ? pickCampaignArticle(pool, dayIndex) : pickCampaignService(pool, inquiries, dayIndex);
  if (!service && kind === "article") {
    kind = "service";
    service = pickCampaignService(pool, inquiries, dayIndex);
  }
  if (!service) {
    await releaseFacebookDay(env.DB, dateStr);
    return Response.json({ post: false, reason: "no service in the content pool" });
  }
  return Response.json({ post: true, date: dateStr, kind, service, claude_body: JSON.stringify(buildClaudeRequest(service, kind)) });
}

/** Daily Make campaign, step 2: the draft Claude wrote must pass the site rules before Make publishes it. */
async function handleCampaignCheck(request: Request, env: Env): Promise<Response> {
  if (!env.CAMPAIGN_TOKEN) return Response.json({ ok: false, problems: ["campaign not configured"] }, { status: 503 });
  if (!sameSecret(request.headers.get("x-campaign-token") ?? "", env.CAMPAIGN_TOKEN)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }
  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, problems: ["invalid JSON"] }, { status: 400 });
  }
  const problems = checkCampaignText(String(body?.text ?? ""), {
    url: String(body?.service?.url ?? ""),
    facts: String(body?.service?.facts ?? ""),
  });
  if (problems.length) console.warn("[campaign] draft rejected", problems);
  return Response.json({ ok: problems.length === 0, problems });
}

async function handleSubmitRefundRequest(request: Request, env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ error: "db" }, { status: 503 });
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }
  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const fullName = sanitizeHeaderField(body.fullName || body.name, 100);
  const email = sanitizeHeaderField(body.email, 150);
  const phone = sanitizeHeaderField(body.phone, 30).replace(/[-\s]/g, "");
  const serviceName = sanitizeHeaderField(body.serviceName || body.service, 100);
  const orderNo = /^AS-\d{6}$/.test(String(body.orderNo ?? "").toUpperCase()) ? String(body.orderNo).toUpperCase() : "";
  const rawAmount = typeof body.amountPaid === "number" ? body.amountPaid : parseFloat(body.amountPaid);
  const amountPaid = !isNaN(rawAmount) && rawAmount > 0 ? rawAmount : 0;
  const deliverableStatus = sanitizeHeaderField(body.deliverableStatus, 150);
  const reason = typeof body.reason === "string" ? body.reason.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const refundScope = sanitizeHeaderField(body.refundScope, 50);

  if (!fullName || fullName.length < 2) {
    return Response.json({ error: "נא להזין שם מלא תקין." }, { status: 400 });
  }
  if (!email || !email.includes("@")) {
    return Response.json({ error: "נא להזין כתובת דוא״ל תקינה." }, { status: 400 });
  }
  if (!phone || !isIsraeliPhone(phone)) {
    return Response.json({ error: "נא להזין מספר טלפון ישראלי תקין." }, { status: 400 });
  }
  if (!serviceName) {
    return Response.json({ error: "נא לבחור את שם השירות שנרכש." }, { status: 400 });
  }
  if (amountPaid <= 0) {
    return Response.json({ error: "נא להזין סכום תקין בש״ח." }, { status: 400 });
  }
  if (!deliverableStatus) {
    return Response.json({ error: "נא לבחור את מצב קבלת התוצר." }, { status: 400 });
  }
  if (!reason || reason.trim().length < 5) {
    return Response.json({ error: "נא לפרט את סיבת הבקשה להחזר (לפחות 5 תווים)." }, { status: 400 });
  }
  if (!refundScope) {
    return Response.json({ error: "נא לבחור את היקף ההחזר המבוקש." }, { status: 400 });
  }

  // X4 stage 11: an order number or revision link, when given, must point to a real order
  // with the same email; otherwise nothing is saved. Read-only, no PayPal call.
  const lookup = await lookupRefundOrder(env.DB, { orderNo: body.orderNo, revisionToken: body.revisionToken, email });
  if (lookup.kind !== "matched" && lookup.kind !== "unlinked") {
    console.warn("[refund-request] order lookup failed", lookup.kind);
    // TODO: תוכן ממתין לאישור עודד (one message for "not found" and "other email", so order numbers cannot be probed)
    return Response.json(
      { error: "לא מצאנו הזמנה שתואמת את מספר ההזמנה (או קישור התיקון) ואת כתובת הדוא״ל. בדקו את הפרטים, או השאירו את השדה ריק ושלחו בלי מספר הזמנה." },
      { status: 400 },
    );
  }
  const linkedOrder: RefundLinkedOrder | null = lookup.kind === "matched" ? lookup.order : null;

  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "refund_request",
    contactName: fullName,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      orderNo: linkedOrder?.orderNo || orderNo || undefined,
      linkedOrder: linkedOrder
        ? { source: linkedOrder.source, id: linkedOrder.id, orderNo: linkedOrder.orderNo, paypalOrderId: linkedOrder.payment?.paypalOrderId ?? null }
        : null,
      serviceName,
      amountPaid,
      deliverableStatus,
      reason,
      refundScope,
    },
  });

  const refundId = `ref_${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  try {
    await env.DB.prepare(`
      INSERT INTO refund_requests (
        id, service_request_id, customer_name, customer_email, customer_phone,
        service_name, amount_paid, deliverable_status, reason, refund_scope,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'refund_requested', ?, ?)
    `).bind(
      refundId, serviceRequestId, fullName, email, phone,
      serviceName, amountPaid, deliverableStatus, reason, refundScope,
      now, now
    ).run();
  } catch (dbErr) {
    console.warn("refund_requests insert failed, ensuring table exists:", dbErr);
    await env.DB.prepare(`
      CREATE TABLE IF NOT EXISTS refund_requests (
        id                  TEXT PRIMARY KEY,
        service_request_id  TEXT,
        customer_name       TEXT NOT NULL,
        customer_email      TEXT NOT NULL,
        customer_phone      TEXT NOT NULL,
        service_name        TEXT NOT NULL,
        amount_paid         REAL NOT NULL,
        deliverable_status  TEXT NOT NULL,
        reason              TEXT NOT NULL,
        refund_scope        TEXT NOT NULL,
        status              TEXT NOT NULL DEFAULT 'refund_requested',
        created_at          TEXT NOT NULL,
        updated_at          TEXT NOT NULL
      )
    `).run().catch(() => null);
    await env.DB.prepare(`
      INSERT INTO refund_requests (
        id, service_request_id, customer_name, customer_email, customer_phone,
        service_name, amount_paid, deliverable_status, reason, refund_scope,
        status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'refund_requested', ?, ?)
    `).bind(
      refundId, serviceRequestId, fullName, email, phone,
      serviceName, amountPaid, deliverableStatus, reason, refundScope,
      now, now
    ).run().catch((e) => console.error("refund_requests retry failed:", e));
  }

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "refund_request",
    eventType: "REFUND_REQUESTED",
    actorType: "client",
    metadata: { refundId, amountPaid, refundScope, serviceName },
  });

  // Immediate admin internal notification
  const subjectOrderNo = linkedOrder?.orderNo || "";
  const adminSubject = `🚨 בקשת החזר כספי (החזר ללא ויכוח) | ${subjectOrderNo ? `${subjectOrderNo} | ` : ""}${fullName} (${phone}) | ₪${amountPaid}`;
  const adminHtml = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head><meta charset="utf-8"><title>${escapeHtml(adminSubject)}</title></head>
<body dir="rtl" style="margin: 0; padding: 24px; background-color: #0f172a; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #f8fafc;">
  <div style="max-width: 620px; margin: 0 auto; background-color: #1e293b; border-radius: 16px; overflow: hidden; border: 1px solid #334155; border-top: 6px solid #ef4444;">
    <div style="padding: 24px 28px; background-color: #0f172a; border-bottom: 1px solid #334155;">
      <span style="background-color: #ef4444; color: #ffffff; font-size: 11px; font-weight: 900; padding: 4px 10px; border-radius: 12px; display: inline-block; margin-bottom: 8px;">
        בקשת החזר כספי — מדיניות 'החזר מהיר וללא ויכוח'
      </span>
      <h2 style="margin: 0; color: #f8fafc; font-size: 20px; font-weight: 800;">
        בקשת החזר כספי מאת: ${escapeHtml(fullName)}
      </h2>
      <p style="margin: 6px 0 0 0; color: #94a3b8; font-size: 13px;">
        סימוכין: #${escapeHtml(serviceRequestId)} · מזהה בקשה: ${escapeHtml(refundId)}
      </p>
    </div>
    <div style="padding: 28px;">
      <div style="background-color: #fff1f2; border: 1px solid #fecdd3; border-radius: 12px; padding: 16px; margin-bottom: 24px; color: #9f1239; font-size: 14px; font-weight: bold;">
        ⚡ התקבלה בקשת החזר כספי בהתאם למדיניות 'ללא ויכוח'. יש לבצע זיכוי בסליקה (כרטיס אשראי / PayPal) בהתאם לפרטים להלן.
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px; width: 130px;">שם מלא:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 15px; font-weight: 700;">${escapeHtml(fullName)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">טלפון:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #38bdf8; font-size: 15px; font-weight: 700;">
            <a href="tel:${escapeHtml(phone)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(phone)}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">אימייל:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 14px;">
            <a href="mailto:${escapeHtml(email)}" style="color: #38bdf8; text-decoration: none;">${escapeHtml(email)}</a>
          </td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">שם השירות שנרכש:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f4a236; font-size: 14px; font-weight: 700;">${escapeHtml(serviceName)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">סכום ששולם:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #4ade80; font-size: 15px; font-weight: 700;">₪${escapeHtml(String(amountPaid))}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">היקף החזר מבוקש:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 14px; font-weight: 700;">${escapeHtml(refundScope)}</td>
        </tr>
        <tr>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #94a3b8; font-size: 13px;">מצב קבלת התוצר:</td>
          <td style="padding: 10px 0; border-bottom: 1px solid #334155; color: #f8fafc; font-size: 14px;">${escapeHtml(deliverableStatus)}</td>
        </tr>
      </table>
      ${refundOrderBlockHtml(linkedOrder)}
      <div style="background-color: #0f172a; border: 1px solid #334155; border-radius: 12px; padding: 18px; margin-bottom: 24px;">
        <p style="margin: 0 0 8px 0; font-size: 12px; font-weight: 700; color: #94a3b8;">סיבת הבקשה להחזר:</p>
        <p style="margin: 0; font-size: 14px; color: #e2e8f0; line-height: 1.6; white-space: pre-line;">${escapeHtml(reason)}</p>
      </div>
      <p style="margin: 0; font-size: 12px; color: #94a3b8; text-align: center;">
        מערכת «על האספלט» — התראה פנימית לביצוע זיכוי
      </p>
    </div>
  </div>
</body>
</html>
  `;

  await notifyOpsRecipients(env, {
    replyTo: email || undefined,
    subject: adminSubject,
    html: adminHtml,
  });

  // Customer confirmation email
  const customerSubject = `על האספלט | בקשתך להחזר כספי נקלטה (סימוכין #${serviceRequestId})`;
  const customerHtml = `
<!DOCTYPE html>
<html lang="he" dir="rtl">
<head><meta charset="utf-8"><title>${escapeHtml(customerSubject)}</title></head>
<body dir="rtl" style="margin: 0; padding: 24px; background-color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; color: #0f172a;">
  <div style="max-width: 600px; margin: 0 auto; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e2e8f0; box-shadow: 0 4px 12px rgba(0,0,0,0.05);">
    <div style="padding: 24px 28px; background-color: #1a2a4a; color: #ffffff;">
      <h2 style="margin: 0; font-size: 20px; font-weight: 800;">על האספלט | אישור קבלת בקשת החזר כספי</h2>
      <p style="margin: 6px 0 0 0; color: #94a3b8; font-size: 13px;">סימוכין פנייה: #${escapeHtml(serviceRequestId)}</p>
    </div>
    <div style="padding: 28px;">
      <p style="font-size: 16px; font-weight: bold; margin-top: 0;">שלום ${escapeHtml(fullName)},</p>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        בקשתך להחזר כספי עבור השירות <strong>${escapeHtml(serviceName)}</strong> נקלטה בהצלחה במערכת.
      </p>
      <div style="background-color: #eff6ff; border-right: 4px solid #2563eb; padding: 16px; margin: 20px 0; border-radius: 8px;">
        <p style="margin: 0 0 6px 0; font-weight: bold; color: #1e40af; font-size: 14px;">מדיניות 'על האספלט': החזר כספי מהיר וללא ויכוח</p>
        <p style="margin: 0; font-size: 13px; color: #1e3a8a; line-height: 1.5;">
          אנו מעבדים את הבקשה ומבצעים את הזיכוי ישירות לאמצעי התשלום המקורי שממנו שילמתם. אסמכתת הזיכוי תישלח אליכם מיד עם השלמת הפעולה.
        </p>
      </div>
      <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 13px;">
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; color: #64748b;">סכום ששולם:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold; color: #0f172a;">₪${escapeHtml(String(amountPaid))}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; color: #64748b;">היקף החזר מבוקש:</td>
          <td style="padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-weight: bold; color: #0f172a;">${escapeHtml(refundScope)}</td>
        </tr>
      </table>
      <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 24px 0;" />
      <p style="font-size: 12px; color: #64748b; text-align: center; margin: 0;">
        על האספלט · <a href="https://al-haasfalt.com/contact/" style="color: #0284c7; text-decoration: none;">יצירת קשר</a> · <a href="https://al-haasfalt.com" style="color: #0284c7; text-decoration: none;">al-haasfalt.com</a>
      </p>
    </div>
  </div>
</body>
</html>
  `;

  await sendEmail(env, { to: email, subject: customerSubject, html: customerHtml }).catch(() => null);

  return Response.json({ ok: true, requestId: serviceRequestId, refundId });
}

async function handleSubmitHomeLead(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const name = sanitizeHeaderField(body.name, 100);
  const phone = sanitizeHeaderField(body.phone, 30).replace(/[-\s]/g, "");
  const email = sanitizeHeaderField(body.email, 150);
  const serviceType = sanitizeHeaderField(body.service_type, 40);
  const notes = typeof body.notes === "string" ? body.notes.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  if (!name || !phone) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  if (!isIsraeliPhone(phone)) {
    return Response.json({ error: "מספר טלפון ישראלי לא תקין." }, { status: 400 });
  }
  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "home_lead",
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: { service_type: serviceType, notes },
  });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "home_lead",
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });
  const adminAlert = buildContactAdminAlertEmail({
    name,
    email: email || "",
    phone,
    service: serviceType,
    subject: "ליד מדף הבית",
    message: notes,
    requestId: serviceRequestId,
  });
  await notifyOpsRecipients(env, {
    replyTo: email || undefined,
    subject: adminAlert.subject,
    html: adminAlert.html,
  });
  await applyServiceGmailLabel(env, "home_lead", adminAlert.subject);
  if (email) {
    const customerMail = buildContactCustomerEmail({
      name,
      email,
      phone,
      service: serviceType,
      subject: "ליד מדף הבית",
      message: notes,
      requestId: serviceRequestId,
    });
    await sendEmail(env, { to: email, subject: customerMail.subject, html: customerMail.html }).catch(() => null);
  }
  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

// ---------------------------------------------------------------------------
// CV Polish (Command 2): D1 + R2 backed workflow with a client secure portal
// and a minimal shared-secret-gated admin area. Scope is deliberately
// cv_polish only - interview-prep keeps using handleSubmitResume above
// unchanged. See SERVICE-FLOW-ARCHITECTURE.md for the full design.
// ---------------------------------------------------------------------------

const HTML_HEADERS = { "Content-Type": "text/html; charset=utf-8" };

/**
 * Result-carrying send - callers get ok/id/error instead of a bare boolean,
 * so an Event Log entry (or any future caller) can record *why* a send
 * failed and, on success, Resend's own message id for later reconciliation
 * (see EMAIL_SENT/EMAIL_FAILED events, Phase 1A Reliability Core).
 */
interface SendEmailResult {
  ok: boolean;
  /** Resend's own message id, when available (success only). */
  id: string | null;
  /** Short, loggable failure reason - never the raw secret/key, just the provider's response. */
  error: string | null;
}

/**
 * Resend sends MIME as UTF-8 already; the meta tag makes the charset explicit
 * in the HTML itself for clients that sniff the body. Fragments get a minimal
 * UTF-8 document wrapper; full documents get the tag inserted into <head>.
 */
function withUtf8Meta(html: string): string {
  const meta = '<meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />';
  if (/<meta[^>]+charset/i.test(html)) return html;
  if (/<head[^>]*>/i.test(html)) return html.replace(/<head[^>]*>/i, (m) => `${m}${meta}`);
  return `<!doctype html><html lang="he" dir="rtl"><head>${meta}</head><body>${html}</body></html>`;
}

/**
 * Daily database agents (08:00 UTC cron): the fill run (new businesses in thin
 * category x region cells), phone enrichment for existing rows, then one
 * short report email with the state of both databases.
 */
async function runDailyDatabaseAgents(env: Env): Promise<void> {
  if (!env.DB) return;
  const agent = new DatabaseCrawlerAgent(env.DB, env);
  const fill = await agent.runFillBatch().catch((e) => {
    console.warn("[database-fill] daily batch failed", e);
    return null;
  });
  const enrich = await agent.runPhoneEnrichBatch().catch((e) => {
    console.warn("[database-enrich] daily batch failed", e);
    return null;
  });
  const n = async (sql: string) => Number((await env.DB!.prepare(sql).first<{ n: number }>().catch(() => null))?.n ?? 0);
  const total = await n(`SELECT COUNT(*) AS n FROM local_businesses WHERE COALESCE(is_active, 1) = 1`);
  const added24h = await n(`SELECT COUNT(*) AS n FROM local_businesses WHERE created_at >= datetime('now', '-1 day')`);
  const noPhone = await n(`SELECT COUNT(*) AS n FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND COALESCE(phone, '') = ''`);
  const sourcesOk = await n(`SELECT COALESCE(SUM(ok), 0) AS n FROM knowledge_source_mirror`);
  const sourcesAll = await n(`SELECT COUNT(*) AS n FROM knowledge_source_mirror`);
  const verdicts = await n(`SELECT COUNT(*) AS n FROM case_law`);
  const placesUsed = await n(`SELECT COALESCE(SUM(calls), 0) AS n FROM places_usage WHERE month = strftime('%Y-%m', 'now')`);
  const cap = Number(env.PLACES_MONTHLY_CAP) || 900;
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif">
    <h2>דוח יומי — מאגרים</h2>
    <h3>מאגר עסקים B2B</h3>
    <ul>
      <li>עסקים פעילים: <strong>${total}</strong> · נוספו ב־24 שעות: <strong>${added24h}</strong></li>
      <li>סוכן מילוי: נסרקו ${fill?.scanned ?? 0}, נוספו ${fill?.added ?? 0}, עודכנו ${fill?.updated ?? 0}${fill ? "" : " (הריצה נכשלה)"}</li>
      <li>השלמת טלפונים: נבדקו ${enrich?.checked ?? 0}, הושלמו <strong>${enrich?.filled ?? 0}</strong> · עדיין בלי טלפון: ${noPhone}</li>
      <li>Google Places החודש: ${placesUsed} מתוך ${cap} קריאות</li>
    </ul>
    <h3>מאגר משפטי</h3>
    <ul>
      <li>מקורות טעונים: <strong>${sourcesOk}</strong> מתוך ${sourcesAll} (gov.il וכל-זכות: קישור בלבד)</li>
      <li>פסקי דין במאגר: ${verdicts}</li>
    </ul>
  </div>`;
  await sendEmail(env, { to: TO_EMAIL, subject: "דוח יומי — מאגרים | על האספלט", html });
}

/**
 * Weekly database agent (Sunday cron): one rotation of the scan, then the
 * in-category duplicate clean-up, then a short summary email to Oded.
 */
async function runWeeklyDatabaseAgent(env: Env): Promise<void> {
  if (!env.DB) return;
  const agent = new DatabaseCrawlerAgent(env.DB, env);
  const scan = await agent.runScheduledScan("all").catch((e) => {
    console.warn("[database-weekly] scan failed", e);
    return null;
  });
  const dedup = await agent.runDedupPass().catch((e) => {
    console.warn("[database-weekly] dedup failed", e);
    return null;
  });
  const mergedPending = await agent.mergePendingDuplicates().catch((e) => {
    console.warn("[database-weekly] merge duplicates failed", e);
    return null;
  });
  const { results } = await env.DB.prepare(`
    SELECT category, region, COUNT(*) AS n FROM local_businesses
    WHERE COALESCE(is_active, 1) = 1 GROUP BY category, region ORDER BY category, region
  `).all<{ category: string; region: string; n: number }>();
  const pending = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM business_duplicate_review WHERE status = 'PENDING_DUPLICATE_REVIEW'`,
  ).first<{ n: number }>().catch(() => null);
  const rows = (results ?? [])
    .map((r) => `<tr><td>${escapeHtml(DATABASE_CATEGORY_TAGS[r.category]?.short ?? r.category)}</td><td>${escapeHtml(r.region)}</td><td style="text-align:left">${r.n}</td></tr>`)
    .join("");
  const html = `<div dir="rtl" style="font-family:Arial,sans-serif">
    <h2>סיכום שבועי — מאגר העסקים</h2>
    <p>נוספו השבוע בסריקה: <strong>${scan?.addedRecords ?? 0}</strong> עסקים.
    כפילויות שאוחדו באותה קטגוריה: <strong>${dedup?.deactivated ?? 0}</strong>.
    ממתינים לבדיקת כפילות ידנית: <strong>${pending?.n ?? 0}</strong>.</p>
    ${env.GOOGLE_PLACES_API_KEY ? "" : "<p style=\"color:#b91c1c\">שים לב: GOOGLE_PLACES_API_KEY לא מוגדר — הסריקה רצה רק על OpenStreetMap.</p>"}
    <table border="1" cellpadding="4" style="border-collapse:collapse"><tr><th>קטגוריה</th><th>אזור</th><th>עסקים פעילים</th></tr>${rows}</table>
  </div>`;
  await sendEmail(env, { to: TO_EMAIL, subject: "סיכום שבועי — מאגר העסקים | על האספלט", html }).catch(() => null);
}

async function sendEmail(
  env: Env,
  args: { to: string; subject: string; html: string; replyTo?: string; attachments?: Array<{ filename: string; content: string }> },
): Promise<SendEmailResult> {
  if (!env.RESEND_API_KEY) {
    const error = "RESEND_API_KEY not configured";
    // No address in logs (privacy): the subject is enough to find the message.
    console.error("[email] RESEND_API_KEY missing - email not sent:", args.subject);
    // Still leave a trace in email_log (no ops alert: it could not be sent either).
    await logEmail(env, args, false, null, error);
    return { ok: false, id: null, error };
  }
  try {
    const resendResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json; charset=utf-8" },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL || BRANDED_FROM_DEFAULT,
        to: [args.to],
        reply_to: args.replyTo || undefined,
        subject: args.subject,
        html: withUtf8Meta(withBusinessFooter(args.html, args.to)),
        attachments: args.attachments,
      }),
    });
    if (!resendResponse.ok) {
      const errText = await resendResponse.text().catch(() => "");
      console.error("Resend send failed", resendResponse.status, errText);
      const error = `${resendResponse.status}: ${errText.slice(0, 500)}`;
      await logEmail(env, args, false, null, error);
      return { ok: false, id: null, error };
    }
    const body = (await resendResponse.json().catch(() => null)) as { id?: string } | null;
    await logEmail(env, args, true, body?.id ?? null, null);
    return { ok: true, id: body?.id ?? null, error: null };
  } catch (e) {
    const error = e instanceof Error ? e.message : String(e);
    console.error("Resend send threw", e);
    await logEmail(env, args, false, null, error);
    return { ok: false, id: null, error };
  }
}

/**
 * Every outgoing email is recorded (recipient, subject, Resend id or error),
 * so "it says sent but nothing arrived" can be checked, and failures alert Oded.
 */
async function logEmail(
  env: Env,
  args: { to: string; subject: string },
  ok: boolean,
  resendId: string | null,
  error: string | null,
): Promise<void> {
  if (!env.DB) return;
  try {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS email_log (
      id INTEGER PRIMARY KEY, created_at TEXT NOT NULL, to_email TEXT NOT NULL, subject TEXT NOT NULL,
      ok INTEGER NOT NULL, resend_id TEXT, error TEXT)`).run();
    await env.DB.prepare(`INSERT INTO email_log (created_at, to_email, subject, ok, resend_id, error) VALUES (?, ?, ?, ?, ?, ?)`)
      .bind(new Date().toISOString(), args.to, args.subject.slice(0, 300), ok ? 1 : 0, resendId, error ? error.slice(0, 500) : null)
      .run();
    if (!ok && args.to === TO_EMAIL) {
      // The ops inbox itself did not get this mail and there is no second provider - only the logs will show it.
      console.error("[email:ops-delivery-failed]", args.subject, error);
    }
    if (!ok && env.RESEND_API_KEY && args.to !== TO_EMAIL && !args.subject.startsWith("שליחת מייל נכשלה")) {
      // Tell Oded a customer email did not go out (never loops: this alert is skipped above).
      await sendEmail(env, {
        to: TO_EMAIL,
        subject: `שליחת מייל נכשלה — ${args.subject.slice(0, 80)}`,
        html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>המייל ל-${escapeHtml(args.to)} לא נשלח.</p><p>נושא: ${escapeHtml(args.subject)}</p><p>שגיאה: ${escapeHtml(error ?? "")}</p></div>`,
      });
    }
  } catch (e) {
    console.warn("[email-log] write failed", e);
  }
}

/** The Facebook agent's content pool, built at build time (src/pages/marketing/fb-pool.json.ts). */
async function loadFbPool(env: Env): Promise<PoolItem[]> {
  const res = await env.ASSETS.fetch(new Request(new URL("/marketing/fb-pool.json", "https://al-haasfalt.com")));
  return res.ok ? validPoolItems(await res.json()) : [];
}

async function loadSocialPool(env: Env): Promise<SocialPool> {
  const res = await env.ASSETS.fetch(new Request(new URL("/marketing/social-pool.json", "https://al-haasfalt.com")));
  if (!res.ok) return { lectures: [], services: [], articles: [] };
  const parsed = (await res.json().catch(() => null)) as Partial<SocialPool> | null;
  return {
    lectures: Array.isArray(parsed?.lectures) ? parsed.lectures : [],
    services: Array.isArray(parsed?.services) ? parsed.services : [],
    articles: Array.isArray(parsed?.articles) ? parsed.articles : [],
  };
}

/**
 * Renders a post image to PNG (Browser Run screenshot), stores it in R2 and returns its public https URL.
 * Pool posts: article brand card or the service's share card, with the small launch label; template posts: their SVG card.
 */
/** A site file as a data: URI, read through ASSETS (no network), for the screenshot pages. */
async function assetDataUri(env: Env, path: string, type: string): Promise<string> {
  const res = await env.ASSETS.fetch(new Request(new URL(path, "https://al-haasfalt.com")));
  if (!res.ok) throw new Error(`asset ${path}: ${res.status}`);
  const bytes = new Uint8Array(await res.arrayBuffer());
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return `data:${type};base64,${btoa(bin)}`;
}

async function renderFbPostImage(
  env: Env,
  post: { svgImage: string; slot: string; imageSrc?: string; art?: string; kind?: string; template: { title: string } },
): Promise<string | null> {
  if (!env.BROWSER || !env.CV_FILES) return null;
  try {
    // Fonts and the service card are inlined, so the screenshot never fetches from the live site.
    let html: string;
    if (post.art) {
      const fonts = {
        hebrew: await assetDataUri(env, "/fonts/cv/Heebo-hebrew.woff2", "font/woff2"),
        latin: await assetDataUri(env, "/fonts/cv/Heebo-latin.woff2", "font/woff2"),
      };
      html = articleCardHtml(post.template.title, post.kind === "ceramics" ? "ceramics" : "field", post.art as ArticleArt, fonts);
    } else if (post.imageSrc) {
      const src = post.imageSrc.startsWith("https://al-haasfalt.com/")
        ? await assetDataUri(env, new URL(post.imageSrc).pathname, "image/jpeg")
        : post.imageSrc;
      html = labeledImagePage(src);
    } else {
      html = svgCardPage(post.svgImage);
    }
    const res = await env.BROWSER.quickAction("screenshot", {
      html,
      viewport: { width: 1200, height: 630 },
      screenshotOptions: { type: "png" },
      gotoOptions: { waitUntil: "load", timeout: 15000 },
    });
    if (!res.ok) throw new Error(`browser ${res.status}`);
    const key = `${new Date().toISOString().slice(0, 10)}-${post.slot}-${crypto.randomUUID().slice(0, 8)}`;
    await env.CV_FILES.put(`${FB_IMAGE_PREFIX}${key}.png`, await res.arrayBuffer(), { httpMetadata: { contentType: "image/png" } });
    return `https://al-haasfalt.com${fbImagePublicPath(key)}`;
  } catch (e) {
    console.warn("[facebook-make] image render failed", e);
    return null;
  }
}

/**
 * Once, after MAKE_WEBHOOK_URL is set: one sample payload with test: true so the Make scenario
 * learns the data structure. Make only records it; nothing reaches Facebook.
 */
async function maybeSendMakeSchemaTest(env: Env): Promise<void> {
  if (!makeWebhookUrl(env) || !env.DB) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS marketing_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  const done = await env.DB.prepare("SELECT value FROM marketing_flags WHERE key = 'make_schema_test'").first<{ value: string }>();
  if (done) return;
  // Claim the flag first so two overlapping cron runs cannot both send.
  const claim = await env.DB.prepare("INSERT OR IGNORE INTO marketing_flags (key, value, updated_at) VALUES ('make_schema_test', 'sending', ?)").bind(new Date().toISOString()).run();
  if (!claim.meta?.changes) return;
  const post = generateFacebookPost(detectCurrentSlot() || "morning", new Date());
  const imageUrl = await renderFbPostImage(env, post);
  const res = await sendToMake(env, buildMakePayload(post, imageUrl, true));
  await env.DB.prepare("UPDATE marketing_flags SET value = ?, updated_at = ? WHERE key = 'make_schema_test'")
    .bind(res.ok ? "sent" : `failed:${res.error ?? res.status}`, new Date().toISOString()).run();
  console.log("[facebook-make] schema test", JSON.stringify({ ok: res.ok, status: res.status, image: !!imageUrl }));
}

/** Daily: key static pages serve, D1 answers, PayPal is live, email is configured. Mails ops only on failure. */
async function runDailyHealthCheck(env: Env): Promise<void> {
  const page = (path: string) => async () => (await env.ASSETS.fetch(new Request(new URL(path, "https://al-haasfalt.com")))).status === 200;
  const results = await runHealthChecks([
    ...HEALTH_PAGES.map((p) => ({ name: `עמוד ${p}`, run: page(p) })),
    { name: "מסד נתונים (D1)", run: async () => !!env.DB && !!(await env.DB.prepare("SELECT 1 AS ok").first()) },
    { name: "PayPal במצב live", run: async () => (await resolvePayPalMode(env)) === "live" },
    { name: "מפתח מייל (Resend)", run: async () => !!env.RESEND_API_KEY },
  ]);
  const failed = results.filter((r) => !r.ok);
  console.log("[health] daily", JSON.stringify({ ok: results.length - failed.length, failed: failed.map((f) => f.name) }));
  if (!failed.length || !env.RESEND_API_KEY) return;
  await notifyOpsRecipients(env, { subject: `בדיקת תקינות: ${failed.length} בעיות באתר`, html: healthAlertHtml(failed) });
}

async function notifyOpsRecipients(
  env: Env,
  args: { subject: string; html: string; replyTo?: string },
  recipients: readonly string[] = OPS_ALERT_RECIPIENTS,
): Promise<SendEmailResult> {
  let anyOk = false;
  let id: string | null = null;
  let error: string | null = null;
  for (const to of recipients) {
    // Oded is also a customer in his own tests: his management mails say so in the subject.
    const subject = OPS_ALERT_RECIPIENTS.includes(to) && !args.subject.startsWith("[") ? `[ניהול] ${args.subject}` : args.subject;
    const result = await sendEmail(env, { to, subject, html: args.html, replyTo: args.replyTo });
    if (result.ok) {
      anyOk = true;
      id = result.id;
    } else {
      error = result.error;
    }
  }
  return { ok: anyOk, id, error: anyOk ? null : error };
}

/** Returns a redirect-to-login Response if not authorized, or null if the request may proceed. */
async function requireAdmin(request: Request, env: Env): Promise<Response | null> {
  if (!env.ADMIN_SECRET) {
    return new Response("אזור הניהול עדיין לא הוגדר (חסר ADMIN_SECRET).", { status: 503 });
  }
  if (preAuthorizedAdminRequests.has(request)) return null;
  const ok = await isAdminAuthorized(env.DB, request);
  if (!ok) {
    return Response.redirect(new URL("/admin/login", request.url).toString(), 302);
  }
  return null;
}

/** CV polish after payment: read the file, ATS check, AI rewrite draft, all to Oded for approval. */
function base64FromBuffer(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

async function finishCvPolishJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<void> {
  const serviceRequestId = sr.id;
  const existingFiles = await listCvFiles(env.DB, serviceRequestId);
  const existingDocx = existingFiles.find((f) => f.version_number >= 1 && f.uploaded_by === "system" && f.mime_type.includes("wordprocessingml"));
  const existingPdf = existingFiles.find((f) => f.version_number >= 1 && f.uploaded_by === "system" && f.mime_type === "application/pdf");
  const email = sr.contact_email ?? "";
  const portalToken = job.portalToken ?? (await getPortalTokenForRequest(env.DB, serviceRequestId));
  const portalUrl = portalToken ? `${job.origin || PUBLIC_SITE_ORIGIN}/cv-polish/portal/${portalToken}` : "";

  if (existingDocx && existingPdf && (p.deliveryEmailSentAt || !email || !portalUrl)) {
    const nowReconcile = new Date().toISOString();
    const { aiJob: _dropDup, deliveryEmailError: _dropErr, ...restDup } = p;
    await env.DB.prepare(
      "UPDATE service_requests SET payload_json = ?, status = CASE WHEN status IN ('WAITING_FOR_CLIENT', 'COMPLETED') THEN status ELSE 'WAITING_FOR_CLIENT' END, delivered_at = COALESCE(delivered_at, ?), updated_at = ? WHERE id = ?",
    )
      .bind(JSON.stringify({ ...restDup, filesReadyAt: restDup.filesReadyAt || nowReconcile }), nowReconcile, nowReconcile, serviceRequestId)
      .run();
    return;
  }
  const name = sr.contact_name ?? "";
  const phone = sr.contact_phone ?? "";
  const customerId = job.customerId;
  const cvServiceType = sr.service_type;
  const track: string = p.track ?? "field_agent";
  const salesDomain: string = p.salesDomain ?? "";
  const desiredRole: string = p.desiredRole ?? "";
  const workArea: string = p.workArea ?? "";
  const experience: string = p.experience ?? "";
  const standoutQualities: string = p.standoutQualities ?? "";
  const underratedAchievements: string = p.underratedAchievements ?? "";
  const freeText: string = p.freeText ?? "";
  const extractedText = job.extractedText ?? "";
  const extra: Record<string, string> = {};
  for (const [k, v] of Object.entries(p)) if (typeof v === "string") extra[k] = v;
  const request = new Request(job.origin);
  const obj = job.storageKey ? await getCvFile(env.CV_FILES, job.storageKey) : null;
  if (!obj) throw new Error("CV file missing in R2");
  const cvFileBuffer = await obj.arrayBuffer();
  const fileMime = job.fileType || "application/pdf";

  // Part 1 Kickoff: Run Gemini 1.5 Flash OCR, Privacy-by-Design Anonymization,
  // and store structured JSON in D1 cv_polish_requests table.
  try {
    const parsedResult = await processCvWithGeminiFlash(
      cvFileBuffer,
      fileMime,
      env,
    );
    await insertCvPolishParsedRequest(env.DB, {
      serviceRequestId,
      candidateId: parsedResult.candidate_id,
      preferredRole: parsedResult.preferred_role,
      experienceYears: parsedResult.experience_years,
      sector: parsedResult.sector,
      preferredRegion: parsedResult.preferred_region,
      achievements: parsedResult.achievements,
      skills: parsedResult.skills,
      anonymizedCvText: parsedResult.anonymized_cv_text,
    });
  } catch (e) {
    console.warn("[worker] Failed to process CV with Gemini Flash or save to cv_polish_requests:", e);
  }

  // cv_polish is exclusively for field-sales CVs (see the service page copy) -
  // the target domain is never asked on the form because it's the only one
  // this service applies to. This is a keyword-presence check only, not
  // AI/ML - see the note at the top of ats-keywords.ts. Admin-only: never
  // shown to the client, per SERVICE-FLOW-ARCHITECTURE.md.
  // Real OCR fallback: resume-extract-client.ts can't pull text from a
  // scanned/image-only PDF (no embedded text layer) - previously this just
  // silently skipped the ATS check. If the client sent no usable text and
  // Gemini is configured, try a real vision-based transcription of the
  // actual uploaded file before giving up.
  let ocrUsed = false;
  let finalExtractedText = extractedText;
  if (!finalExtractedText && aiConfigured(env)) {
    const ocrText = await ocrCvWithGemini(env, cvFileBuffer, fileMime);
    if (ocrText) {
      finalExtractedText = ocrText.slice(0, 50_000);
      ocrUsed = true;
    }
  }

  const atsDomain = track === "executive" ? "executive-sales" : "field-sales";
  const atsResult = finalExtractedText && track !== "general" ? matchKeywords(finalExtractedText, atsDomain) : null;
  // An empty result used to read as "the file was unreadable", which hides the
  // case where the file was fine and Gemini was down. Establish which it is
  // before telling Oded anything, and alert him if the API is the reason.
  const aiOutageNote = atsResult
    ? null
    : await explainMissingAiOutput(env, "CV Polish / OCR", (args) => notifyOpsRecipients(env, args));
  const atsHtml = atsResult
    ? `<p><strong>התאמת מילות מפתח (${track === "executive" ? "ניהול/סחר" : "מכירות שטח"}): ${atsResult.matchPercent}%</strong>${ocrUsed ? ' <span style="color:#888; font-size:12px;">(טקסט חולץ אוטומטית ע"י OCR - ייתכנו אי-דיוקים)</span>' : ""}</p>
       <p>נמצאו: ${atsResult.matched.map(escapeHtml).join(", ") || "-"}</p>
       <p>חסרות: ${atsResult.missing.map(escapeHtml).join(", ") || "-"}</p>`
    : aiOutageNote
      ? `<p style="background:#fff4e5;border:1px solid #f4a236;padding:8px;border-radius:6px"><strong>${escapeHtml(aiOutageNote)}</strong><br>יש לטפל בבקשה הזו ידנית, או לבקש מהלקוח קובץ טקסטואלי.</p>`
      : `<p>לא נמצא טקסט הניתן לחילוץ מהקובץ (ייתכן וזהו סריקה/תמונה) - לא בוצעה בדיקת מילות מפתח.</p>`;

  const trackLabel = track === "executive" ? "🏢 מסלול בכירים (כל תחום)" : track === "general" ? "📄 מסלול קורות חיים כלליים" : "🚗 מסלול סוכן ומנהל שטח";
  const starFormulaGuidance = track === "executive"
    ? "[Action Verb] + [P&L / Scope] + [Revenue Growth % / Commercial Agreements]"
    : track === "general"
      ? "[Action Verb] + [What you handled / Scope] + [Measurable result]"
      : "[Action Verb] + [Territory / Client Scope] + [Quantifiable Metric % / Target Overachievement]";

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const extraIntake = extra;
  // AI-assisted starting point for Oded - never invents facts (see the
  // prompt in cv-polish-ai-draft.ts), never sent to the client directly;
  // it's an extra section inside the same admin-only draft page.
  // Everything the candidate filled in goes to the model alongside the file
  // text: work history (title, years, achievements), metrics, education and
  // the free-text fields, plus their own "what to highlight" priorities.
  const cvIntakeContext = [
    desiredRole ? `תפקיד מבוקש: ${desiredRole}` : "",
    workArea ? `אזור עבודה מבוקש: ${workArea}` : "",
    experience ? `ותק: ${experience}` : "",
    extraIntake.workHistoryText ? `היסטוריה תעסוקתית:
${extraIntake.workHistoryText}` : "",
    extraIntake.portfolioSize ? `גודל תיק לקוחות: ${extraIntake.portfolioSize}` : "",
    extraIntake.newAccountsMonthly ? `פתיחת נקודות מכירה בחודש: ${extraIntake.newAccountsMonthly}` : "",
    extraIntake.targetAchievementPct ? `עמידה ביעד: ${extraIntake.targetAchievementPct}` : "",
    extraIntake.debtCollectionExp ? `גבייה/אובליגו: ${extraIntake.debtCollectionExp}` : "",
    extraIntake.execSegments ? `סגמנטים B2B: ${extraIntake.execSegments}` : "",
    extraIntake.teamSizeManaged ? `גודל צוות מנוהל: ${extraIntake.teamSizeManaged}` : "",
    extraIntake.annualRevenueManaged ? `מחזור שנתי מנוהל: ${extraIntake.annualRevenueManaged}` : "",
    extraIntake.tradeAgreementsExp ? `הסכמי סחר: ${extraIntake.tradeAgreementsExp}` : "",
    extraIntake.incentiveModelsExp ? `תוכניות תמרוץ: ${extraIntake.incentiveModelsExp}` : "",
    extraIntake.boardInterface ? `ממשק לדירקטוריון: ${extraIntake.boardInterface}` : "",
    [extraIntake.educationDegree, extraIntake.educationInstitution, extraIntake.educationYears].some(Boolean)
      ? `השכלה: ${[extraIntake.educationDegree, extraIntake.educationInstitution, extraIntake.educationYears].filter(Boolean).join(" · ")}`
      : "",
    extraIntake.militaryService && !/לא רלוונטי|לא שירת|פטור/.test(extraIntake.militaryService) ? `שירות צבאי: ${[extraIntake.militaryService, extraIntake.militaryDetail].filter(Boolean).join(" · ")}` : "",
    underratedAchievements ? `הישגים שלא באים לידי ביטוי במסמך:
${underratedAchievements}` : "",
    freeText ? `עוד מהמועמד:
${freeText}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  // The model also gets the file itself (PDF / image, up to 8MB): it reads the layout as it looks.
  let currentPayload = { ...p };
  let pdfBytesLen = existingPdf?.file_size ?? 0;

  if (!existingDocx || !existingPdf) {
    const rawDocLang = String(p.cv_lang ?? p.lang ?? p.documentLang ?? "he").trim().toLowerCase();
    const requestedLang: "he" | "en" | "ar" | "bi" =
      rawDocLang === "en" ? "en" : rawDocLang === "ar" ? "ar" : (rawDocLang === "bi" || rawDocLang === "both") ? "bi" : "he";
    const cvAttachable = /^(application\/pdf|image\/(jpeg|png|webp))$/.test(fileMime) && cvFileBuffer.byteLength <= 8 * 1024 * 1024;
    const useMockAi = !aiConfigured(env) && env.DOC_AI_FIXTURE === "1";
    const orderForm = { contactName: name, contactEmail: email, contactPhone: phone, track, payload: { ...extraIntake, cv_lang: "he" } };
    // Every fact the customer gave, for the no-invention check.
    const sourceText = [finalExtractedText, cvIntakeContext, standoutQualities, extraIntake.languages].filter(Boolean).join("\n");
    let polishedCv: CvData | null = null;
    let polishError = "";
    if (useMockAi) {
      polishedCv = buildCvDataFromPolish({
        ...orderForm,
        payload: { ...extraIntake, cv_lang: requestedLang },
        extractedText: finalExtractedText,
        aiSuggestion: mockCvPolishSuggestion({
          desiredRole,
          workArea,
          experience,
          standoutQualities,
          underratedAchievements,
          cvText: finalExtractedText || extraIntake.workHistoryText || "",
          docLang: requestedLang,
        }),
        atsMatched: atsResult?.matched,
      });
    } else if ((finalExtractedText || extraIntake.workHistoryText || cvAttachable) && aiConfigured(env)) {
      try {
        // 1. All the facts (file + form) in one structure. Kept in the payload, so a retry does not pay for it again.
        let base = p.cvBase as CvData | undefined;
        if (!base) {
          base = await cvJsonCall(env, {
            ...polishStructurePrompt({ cvText: finalExtractedText, intakeContext: cvIntakeContext, highlights: standoutQualities, hasFile: cvAttachable }),
            attachments: cvAttachable ? [{ mimeType: fileMime, data: base64FromBuffer(cvFileBuffer), filename: fileMime === "application/pdf" ? "cv.pdf" : "cv-image" }] : undefined,
          }, "he");
          await persistJobPayload(env, serviceRequestId, { cvBase: base }, false);
        }
        // 2. Every job rewritten for the requested role, then checked line by line against the source.
        const rewritten = await cvJsonCall(env, polishRewritePrompt(base, { track, targetRole: desiredRole, highlights: standoutQualities, intakeContext: cvIntakeContext }), "he");
        const checked = finalizePolishedCv(base, rewritten, sourceText);
        if (checked.removed.length || checked.restored.length) console.warn("[cv_polish] lines removed / restored after the rewrite:", checked.removed.length, checked.restored.length);
        polishedCv = applyOrderFormToPolishedCv(checked.cv, orderForm);
      } catch (e) {
        polishError = String(e instanceof Error ? e.message : e).slice(0, 200);
        console.warn("[cv_polish] rewrite failed", e);
      }
    }
    if (!polishedCv) {
      const failReason = `cv_polish: AI rewrite unavailable${polishError ? ` (${polishError})` : ""}`;
      const flaggedPayload = {
        ...currentPayload,
        aiFallbackUsed: true,
        aiFailureReason: failReason,
        aiFailureAt: new Date().toISOString(),
      };
      await persistJobPayload(env, serviceRequestId, flaggedPayload, false).catch(() => undefined);
      await logEvent(env.DB, {
        requestId: serviceRequestId,
        customerId,
        serviceType: track === "executive" ? "cv_executive" : "cv_polish",
        eventType: "AI_FALLBACK_USED",
        actorType: "system",
        metadata: { reason: failReason },
      }).catch(() => undefined);
      await noteGeminiFailure(
        env,
        new Error(failReason),
        `שיפור קורות חיים (${serviceRequestId}) — AI לא זמין`,
        (args) => notifyOpsRecipients(env, args),
      ).catch(() => undefined);
      throw new Error(failReason);
    }

    let cvData: CvData = polishedCv;
    const sourceCvSnapshot = cvData;

    const failTranslation = async (reason: string): Promise<never> => {
      const nextPayload = {
        ...currentPayload,
        translationError: reason,
        aiJobFailed: reason,
        retryAiJob: job,
      };
      // Merged into the stored row so aiJob.attempts / startedAt survive: the runner counts attempts and alerts after 3.
      await persistJobPayload(env, serviceRequestId, nextPayload, false);
      throw new Error(reason);
    };

    if (requestedLang === "en" || requestedLang === "ar") {
      if (aiConfigured(env)) {
        try {
          const translated = await cvJsonCall(env, requestedLang === "ar" ? arabicPrompt(cvData) : englishPrompt(cvData), requestedLang);
          const { cv: cleanTranslated } = stripInventions({ ...cvData, lang: "he" as CvLang }, translated, extraIntake.freeText ?? "");
          cleanTranslated.basics = { ...cleanTranslated.basics, name: translated.basics.name || cvData.basics.name };
          cvData = cleanTranslated;
        } catch (err: any) {
          await failTranslation(`cv_polish: translation_failed (${requestedLang}): ${err?.message || err}`);
        }
      } else if (useMockAi) {
        cvData = mockTranslateCvDataForFixture(cvData, requestedLang);
      } else {
        await failTranslation(`cv_polish: translation_failed (${requestedLang}): AI provider unavailable`);
      }
    } else if (requestedLang === "bi") {
      let enPartner: CvData | null = null;
      if (aiConfigured(env)) {
        try {
          const trEn = await cvJsonCall(env, englishPrompt(cvData), "en");
          const { cv: cleanEn } = stripInventions({ ...cvData, lang: "he" as CvLang }, trEn, extraIntake.freeText ?? "");
          cleanEn.basics = { ...cleanEn.basics, name: trEn.basics.name || cvData.basics.name };
          enPartner = cleanEn;
        } catch (err: any) {
          await failTranslation(`cv_polish: translation_failed (bi): ${err?.message || err}`);
        }
      } else if (useMockAi) {
        enPartner = mockTranslateCvDataForFixture(cvData, "en");
      }
      if (!enPartner) {
        await failTranslation("cv_polish: translation_failed (bi): missing English bilingual partner");
      } else {
        cvData.bilingualPartner = enPartner;
      }
    }

    const langIntegrity = verifyCvLanguageIntegrity(cvData, requestedLang, { sourceCv: sourceCvSnapshot, sourceText: finalExtractedText });
    if (!langIntegrity.ok) {
      await failTranslation(`cv_polish: language_integrity_failed (${requestedLang}): ${langIntegrity.errors.join("; ")}`);
    }
    // 22.11.2026: last check of the content before any file is built (cv-deliverable-check.ts): name, the contact
    // details of the uploaded CV (a translation must not change them), placeholders, duplicates, impossible dates.
    // A failure goes the same way as above (retry job, then the deferred-job alert); nothing is delivered quietly.
    const contentIssues = checkCvContent(cvData, { email: sourceCvSnapshot.basics.email, phone: sourceCvSnapshot.basics.phone });
    if (contentIssues.length) await failTranslation(`cv_polish: quality_check_failed: ${describeIssues(contentIssues)}`);

    // The cover letter the customer ticked in the form (1.1.2027: it was asked for and never written). It never holds
    // back the CV: after two unusable replies the CV is delivered and Oded is told that the letter is missing.
    if (extraIntake.coverLetterRequested === "1" && !p.coverLetter && aiConfigured(env)) {
      const letterLang = requestedLang === "en" || requestedLang === "ar" ? requestedLang : "he";
      let letter: string | null = null;
      for (let i = 0; i < 2 && !letter; i++) {
        try {
          const reply = await generateText(env, "cv_rewrite", { ...coverLetterPrompt(cvData, { targetRole: desiredRole, notes: extraIntake.coverLetterNotes ?? "", lang: letterLang }), json: true, maxTokens: 8000 });
          letter = parseCoverLetter(reply.text, cvData, `${sourceText}\n${extraIntake.coverLetterNotes ?? ""}`);
        } catch (e) {
          console.warn("[cv_polish] cover letter failed", e);
        }
      }
      if (letter) {
        currentPayload = { ...currentPayload, coverLetter: letter };
        await persistJobPayload(env, serviceRequestId, { coverLetter: letter }, false);
      } else {
        await notifyOpsRecipients(env, {
          subject: `קורות חיים: המכתב המקדים לא נכתב, נדרשת השלמה — ${name}`,
          html: `<div dir="rtl">קורות החיים נמסרים ללקוח, אבל המכתב המקדים שביקש לא הופק.<br><a href="${escapeHtml(adminUrl)}">צפייה בבקשה בניהול</a></div>`,
        }).catch(() => undefined);
      }
    }

    const rawTpl = String(p.cv_template ?? p.cvTemplate ?? "").trim();
    const chosenTemplate: CvTemplate = (CV_TEMPLATE_IDS as readonly string[]).includes(rawTpl)
      ? (rawTpl as CvTemplate)
      : track === "executive"
        ? "executive"
        : "classic";
    const chosenAccentHex = resolveCvAccentHex(String(p.cv_accent ?? p.cvAccent ?? "").trim());

    if (!existingDocx) {
      const docxBytes = await cvToDocx(cvData, { accent: chosenAccentHex });
      const docxIssues = await checkCvDocx(docxBytes, cvData, (b) => JSZip.loadAsync(b));
      if (docxIssues.length) await failTranslation(`cv_polish: quality_check_failed (word): ${describeIssues(docxIssues)}`);
      const docxFilename = `cv-upgraded-${requestedLang}.docx`;
      const docxKey = `cvpolish/${serviceRequestId}/${docxFilename}`;
      await putCvFile(
        env.CV_FILES,
        docxKey,
        docxBytes.buffer.slice(docxBytes.byteOffset, docxBytes.byteOffset + docxBytes.byteLength) as ArrayBuffer,
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      );
      await insertCvFile(env.DB, {
        service_request_id: serviceRequestId,
        version_number: 1,
        uploaded_by: "system",
        storage_key: docxKey,
        original_filename: docxFilename,
        mime_type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        file_size: docxBytes.byteLength,
      });
    }

    if (!existingPdf) {
      const fontCss = cvFontCss(`${job.origin || PUBLIC_SITE_ORIGIN}/fonts/cv`);
      // 22.11.2026: the file follows what the customer saw in the preview: the "ATS" card renders the plain ATS
      // variant (it used to come out designed), and the preview's density / font size (cvFitCss) apply here too.
      const chosenVariant = String(p.cvVariant ?? "") === "ats" ? "ats" : "designed";
      const chosenFit = normalizeCvFit({ density: p.cvFitDensity, fontSize: p.cvFitFontSize });
      const cvHtml = renderCvHtml(cvData, { template: chosenTemplate, accent: chosenAccentHex, variant: chosenVariant, fontCss, fit: chosenFit });
      // Only the designed page sets html[data-fit]; the ATS variant has nothing to wait for.
      const maxPages = (chosenVariant === "ats" ? 3 : 2) * (cvData.bilingualPartner ? 2 : 1);
      let pdfBytes = await cvHtmlToPdf(env, cvHtml, chosenVariant === "designed");
      // One more try on a missing or broken file (Browser Rendering hiccup), then the existing failure path.
      if (checkCvPdf(pdfBytes, maxPages).length) pdfBytes = await cvHtmlToPdf(env, cvHtml, chosenVariant === "designed");
      if (!pdfBytes || pdfBytes.byteLength === 0) {
        throw new Error("cv_polish: PDF generation failed (Word saved, PDF missing)");
      }
      const pdfIssues = checkCvPdf(pdfBytes, maxPages);
      if (pdfIssues.length) await failTranslation(`cv_polish: quality_check_failed (pdf): ${describeIssues(pdfIssues)}`);
      pdfBytesLen = pdfBytes.byteLength;
      const pdfFilename = `cv-upgraded-${requestedLang}.pdf`;
      const pdfKey = `cvpolish/${serviceRequestId}/${pdfFilename}`;
      await putCvFile(
        env.CV_FILES,
        pdfKey,
        pdfBytes.buffer.slice(pdfBytes.byteOffset, pdfBytes.byteOffset + pdfBytes.byteLength) as ArrayBuffer,
        "application/pdf",
      );
      await insertCvFile(env.DB, {
        service_request_id: serviceRequestId,
        version_number: 2,
        uploaded_by: "system",
        storage_key: pdfKey,
        original_filename: pdfFilename,
        mime_type: "application/pdf",
        file_size: pdfBytes.byteLength,
      });
    }
  }

  // Reconcile order status & delivered_at whenever BOTH DOCX and PDF are verified in R2/D1
  if ((sr.status !== "WAITING_FOR_CLIENT" && sr.status !== "COMPLETED") || !sr.delivered_at || !currentPayload.filesReadyAt) {
    const nowFilesDone = new Date().toISOString();
    currentPayload = { ...currentPayload, filesReadyAt: currentPayload.filesReadyAt || nowFilesDone };
    await env.DB.prepare(
      "UPDATE service_requests SET status = CASE WHEN status IN ('WAITING_FOR_CLIENT', 'COMPLETED') THEN status ELSE 'WAITING_FOR_CLIENT' END, delivered_at = COALESCE(delivered_at, ?), updated_at = ? WHERE id = ?",
    )
      .bind(nowFilesDone, nowFilesDone, serviceRequestId)
      .run();
    await persistJobPayload(env, serviceRequestId, { filesReadyAt: currentPayload.filesReadyAt }, false);
  }

  // Send customer link email separately from file generation, checking return value (.ok)
  const orderNo = await ensureOrderNo(env.DB, serviceRequestId);
  if (email && portalUrl && !currentPayload.deliveryEmailSentAt) {
    const mailRes = await sendEmail(env, {
      to: email,
      subject: `קורות החיים המשודרגים מוכנים להורדה${orderNo ? ` — הזמנה ${orderNo}` : ""} | על האספלט`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px"><p>שלום ${escapeHtml(name)},</p><p>הפקת קורות החיים המשודרגים שלך הושלמה אוטומטית ומוכנה להורדה (Word + PDF).</p><p style="margin:20px 0"><a href="${escapeHtml(portalUrl)}" style="background:#1F5FBF;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:800">להורדת הקבצים</a></p>${currentPayload.coverLetter ? `<p style="margin:20px 0 6px;font-weight:800">מכתב מקדים</p><div dir="auto" style="white-space:pre-wrap;border:1px solid #D7DDC8;border-radius:10px;padding:12px 14px">${escapeHtml(String(currentPayload.coverLetter))}</div>` : ""}</div>`,
    });
    if (!mailRes.ok) {
      const errMsg = mailRes.error || "שליחת מייל המסירה נכשלה";
      currentPayload = { ...currentPayload, deliveryEmailError: errMsg };
      await persistJobPayload(env, serviceRequestId, { deliveryEmailError: errMsg }, false);
      throw new Error(`cv_polish: delivery email failed (${errMsg})`);
    }
    currentPayload = { ...currentPayload, deliveryEmailSentAt: new Date().toISOString() };
    delete currentPayload.deliveryEmailError;
  }

  await persistJobPayload(
    env,
    serviceRequestId,
    {
      filesReadyAt: currentPayload.filesReadyAt,
      ...(currentPayload.deliveryEmailSentAt ? { deliveryEmailSentAt: currentPayload.deliveryEmailSentAt } : {}),
    },
    true,
    ["translationError", "aiJobFailed", "retryAiJob", "deliveryEmailError", "customerFailureNoticeAt"],
  );

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: cvServiceType,
    eventType: "DELIVERED",
    actorType: "system",
    metadata: { docx: true, pdf: pdfBytesLen > 0 },
  });

  const cvPolishAdminSubject = `שדרוג קורות חיים — הופק ונמסר אוטומטית: ${name}`;
  const emailResult = await notifyOpsRecipients(env, {
    replyTo: email,
    subject: cvPolishAdminSubject,
    html: `<div dir="rtl" style="font-family:sans-serif;"><h2>שדרוג קורות חיים הופק ונמסר אוטומטית</h2><p><strong>שם:</strong> ${escapeHtml(name)} · <strong>טלפון:</strong> ${escapeHtml(phone)}</p>${portalUrl ? `<p><a href="${escapeHtml(portalUrl)}">פורטל ההורדה של הלקוח</a></p>` : ""}<p><a href="${escapeHtml(adminUrl)}">צפייה בבקשה בניהול</a></p>${atsHtml}</div>`,
  }).catch((err) => ({ ok: false as const, error: String(err) }));
  if (emailResult.ok) await applyServiceGmailLabel(env, cvServiceType, cvPolishAdminSubject).catch(() => null);
}

async function handleSubmitCvPolish(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const name = sanitizeHeaderField(form.get("name"), 100);
  const email = sanitizeHeaderField(form.get("email"), 150);
  const phone = sanitizeHeaderField(form.get("phone"), 30);
  const track = sanitizeHeaderField(form.get("track"), 50) || "field_agent";
  const execSegmentJoined = form
    .getAll("execSegments")
    .map((v) => sanitizeHeaderField(v, 80))
    .filter(Boolean)
    .join(", ")
    .slice(0, 100);
  const salesDomain =
    sanitizeHeaderField(form.get("salesDomain"), 100) ||
    execSegmentJoined ||
    "";
  const desiredRole = sanitizeHeaderField(form.get("desiredRole"), 150);
  const workArea = sanitizeHeaderField(form.get("workArea"), 100);
  const experience = sanitizeHeaderField(form.get("experience"), 300);
  const standoutQualitiesRaw = form.get("standoutQualities");
  const standoutQualities = typeof standoutQualitiesRaw === "string" ? standoutQualitiesRaw.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const underratedAchievementsRaw = form.get("underratedAchievements");
  const underratedAchievements = typeof underratedAchievementsRaw === "string" ? underratedAchievementsRaw.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  const freeTextRaw = form.get("freeText");
  const freeText = typeof freeTextRaw === "string" ? freeTextRaw.replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const extractedTextRaw = form.get("extractedText");
  const extractedText = typeof extractedTextRaw === "string" ? extractedTextRaw.slice(0, 50_000) : "";
  const file = form.get("cvFile");
  // Trust & Money Foundation Phase 2 - server-side backstop for the consent
  // checkbox in CvPolishForm.astro. The `required` attribute already blocks
  // a normal browser submission without it; this rejects any request that
  // reaches the Worker without consent regardless (e.g. a direct API call),
  // consistent with never trusting client-side validation alone.
  const consentGiven = form.get("consent") === "on";
  const consentVersion = sanitizeHeaderField(form.get("consentVersion"), 40);

  if (!name || !email || !phone || !(file instanceof File) || file.size === 0) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  if (!consentGiven || !consentVersion) {
    return Response.json({ error: "יש לאשר את תנאי השימוש ומדיניות הפרטיות כדי להמשיך." }, { status: 400 });
  }
  if (!CV_POLISH_ACCEPTED_TYPES.includes(file.type)) {
    return Response.json({ error: "סוג קובץ לא נתמך. יש להעלות PDF או Word (DOCX)." }, { status: 400 });
  }
  if (file.size > CV_POLISH_MAX_FILE_BYTES) {
    return Response.json({ error: "הקובץ גדול מדי." }, { status: 400 });
  }
  // file.type is client-declared and spoofable - inspectUpload checks the
  // actual bytes (magic-byte signature) so a renamed/mislabeled file can't
  // pass the check above. Read once here, reuse the same buffer for storage
  // below instead of calling file.arrayBuffer() a second time.
  const cvFileBuffer = await file.arrayBuffer();
  const uploadCheck = inspectUpload({
    filename: file.name,
    declaredType: file.type,
    bytes: new Uint8Array(cvFileBuffer),
    maxBytes: CV_POLISH_MAX_FILE_BYTES,
  });
  if (uploadCheck.decision === "REJECT") {
    return Response.json({ error: "הקובץ שהועלה אינו תקין או לא תואם לסוג המוצהר." }, { status: 400 });
  }

  const customerId = await upsertCustomer(env.DB, { email, phone });
  // Consent evidence lives inside payload_json for now (zero migration this
  // phase - see the Trust & Money Foundation Phase 2 report for why a
  // dedicated `consents` table is the recommended long-term home instead).
  // consentAt is generated here, server-side, never trusted from the
  // client - matches every other timestamp already written in this file.
  const consentAt = new Date().toISOString();
  const cvServiceType = track === "executive" ? "cv_executive" : "cv_polish";
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: cvServiceType,
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      track, salesDomain, desiredRole, workArea, experience, standoutQualities, underratedAchievements, freeText,
      cv_template: sanitizeHeaderField(form.get("cv_template"), 40) || undefined,
      cv_accent: sanitizeHeaderField(form.get("cv_accent"), 40) || undefined,
      cv_lang: sanitizeHeaderField(form.get("cv_lang"), 16) || undefined,
      consentVersion, consentAt, consentSource: "cv_polish",
      ...collectCvPolishExtraPayload(form, sanitizeHeaderField),
    },
  });
  // Enforce WAITING_MANAGER_APPROVAL status gate on initial CV intake
  await updateServiceRequestStatus(env.DB, serviceRequestId, "WAITING_MANAGER_APPROVAL");
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: cvServiceType,
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });

  const storageKey = generateStorageKey(file.name);
  await putCvFile(env.CV_FILES, storageKey, cvFileBuffer, file.type);
  await insertCvFile(env.DB, {
    service_request_id: serviceRequestId,
    version_number: 0,
    uploaded_by: "client",
    storage_key: storageKey,
    original_filename: file.name,
    mime_type: file.type,
    file_size: file.size,
  });

  const portalToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, portalToken);

  // Reading the file and drafting the rewrite (AI) run only after payment
  // (runDeferredAiJobs); the customer is not kept waiting and unpaid
  // submissions cost nothing.
  await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(payload_json, '$.aiJob', json(?)), updated_at = ? WHERE id = ?")
    .bind(JSON.stringify({
      kind: "cv_polish", requirePaid: true, origin: new URL(request.url).origin, customerId, portalToken,
      storageKey, fileType: file.type, extractedText,
    }), new Date().toISOString(), serviceRequestId)
    .run();
  // No email on submit: the customer's first email is the payment confirmation.

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

async function handlePortalRetry(token: string, request: Request, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const sr = await getServiceRequest(env.DB, serviceRequestId);
  if (!sr) return new Response("לא נמצא.", { status: 404 });

  const completedPayment = await env.DB.prepare(
    "SELECT id FROM payments WHERE service_request_id = ? AND status = 'COMPLETED' LIMIT 1",
  ).bind(serviceRequestId).first<{ id: string }>();
  const isPaid = Boolean(completedPayment) || ["PAID", "IN_PROGRESS", "WAITING_FOR_CLIENT", "COMPLETED"].includes(sr.status);
  if (!isPaid) {
    return new Response("הניסיון החוזר זמין רק לאחר השלמת התשלום.", { status: 403 });
  }

  let payload: Record<string, any> = {};
  try { payload = JSON.parse(sr.payload_json || "{}"); } catch { }
  const jobSpec = (payload.retryAiJob || payload.aiJob) as DeferredAiJob | undefined;
  if (!jobSpec) {
    return Response.redirect(new URL(`/cv-polish/portal/${token}`, request.url).toString(), 303);
  }

  const cleanJob: DeferredAiJob = { ...jobSpec, startedAt: undefined, attempts: 0 };
  const resetPayload: Record<string, any> = { ...payload, aiJob: cleanJob };
  delete resetPayload.aiJobFailed;
  delete resetPayload.translationError;
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(resetPayload), new Date().toISOString(), serviceRequestId)
    .run();

  try {
    await finishCvPolishJob(env, sr, resetPayload, cleanJob);
  } catch (err) {
    console.warn("[cv_polish] portal retry failed:", err);
  }
  return Response.redirect(new URL(`/cv-polish/portal/${token}`, request.url).toString(), 303);
}

async function handlePortalPage(token: string, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const serviceRequest = await getServiceRequest(env.DB, serviceRequestId);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });
  const latestFile = await getPortalCvFileForClient(env.DB, serviceRequestId, serviceRequest.status);
  const allFiles = clientMaySeeUpgradedCv(serviceRequest.status) ? await listCvFiles(env.DB, serviceRequestId) : [];
  return new Response(renderPortalPage({ serviceRequest, latestFile, files: allFiles, token }), { headers: HTML_HEADERS });
}

async function handlePortalDownload(token: string, request: Request, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין.", { status: 404 });
  const serviceRequest = await getServiceRequest(env.DB, serviceRequestId);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });
  const format = new URL(request.url).searchParams.get("format");
  if ((format === "docx" || format === "pdf") && !clientMaySeeUpgradedCv(serviceRequest.status)) {
    return new Response("התשלום טרם אומת להורדת התוצר.", { status: 403 });
  }
  let targetFile = await getPortalCvFileForClient(env.DB, serviceRequestId, serviceRequest.status);
  if (format === "docx" || format === "pdf") {
    const allFiles = await listCvFiles(env.DB, serviceRequestId);
    const wantedMime = format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    targetFile = allFiles.filter((f) => f.version_number >= 1 && f.mime_type === wantedMime).pop() ?? null;
  }
  if (!targetFile) return new Response("לא נמצא קובץ.", { status: 404 });
  // Same 30-day window as the custom CV files.
  if (!portalDownloadAllowed(targetFile.version_number, serviceRequest.delivered_at)) {
    return new Response("תקופת ההורדה (30 יום מהמסירה) הסתיימה.", { status: 410 });
  }
  const object = await getCvFile(env.CV_FILES, targetFile.storage_key);
  if (!object) return new Response("הקובץ לא נמצא באחסון.", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": targetFile.mime_type,
      "Content-Disposition": `attachment; filename="${targetFile.original_filename.replace(/"/g, "")}"`,
    },
  });
}

async function handlePortalRevision(token: string, request: Request, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין.", { status: 404 });
  const serviceRequest = await getServiceRequest(env.DB, serviceRequestId);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });

  const form = await request.formData();
  const message = sanitizeHeaderField(form.get("message"), 2000);
  const latestFile = await getPortalCvFileForClient(env.DB, serviceRequestId, serviceRequest.status);

  // Mirrors the canRequestRevision gate in cv-polish-html.ts's renderPortalPage,
  // which only *hides* the form under these conditions - the UI check alone
  // doesn't stop a direct POST to this route, so it must be enforced here too.
  const canRequestRevision =
    !!latestFile && latestFile.version_number >= 1 &&
    serviceRequest.status === "WAITING_FOR_CLIENT";
  if (!canRequestRevision) {
    return new Response(
      renderPortalPage({ serviceRequest, latestFile, token, errorMessage: "אין כרגע אפשרות לבקש תיקון." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  if (!message) {
    return new Response(
      renderPortalPage({ serviceRequest, latestFile, token, errorMessage: "נא לכתוב מה תרצה שנשנה." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  const newCount = await tryIncrementRevisionCount(env.DB, serviceRequestId, MAX_REVISIONS);
  if (newCount === null) {
    return new Response(
      renderPortalPage({ serviceRequest, latestFile, token, errorMessage: "נוצלו כל סבבי התיקונים הזמינים." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  await insertRevisionRequest(env.DB, { serviceRequestId, revisionNumber: newCount, message });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "IN_PROGRESS");
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    serviceType: serviceRequest.service_type,
    eventType: "STATUS_CHANGED",
    actorType: "client",
    metadata: { from: serviceRequest.status, to: "IN_PROGRESS", reason: "revision_requested" },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const revisionAdminSubject = `בקשת תיקון ${newCount} - ${serviceRequest.contact_name}`;
  const emailResult = await notifyOpsRecipients(env, {
    subject: revisionAdminSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <h2>בקשת תיקון מהלקוח</h2>
      <p><strong>לקוח:</strong> ${escapeHtml(serviceRequest.contact_name)}</p>
      <p><strong>תיקון מספר:</strong> ${newCount} מתוך ${MAX_REVISIONS}</p>
      <p><strong>מה מבוקש:</strong><br>${escapeHtml(message)}</p>
      <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
    </div>`,
  });
  // The revision request itself is already safely persisted above regardless
  // of this email's outcome - this is an internal notification to Oded, not
  // the client-facing response, so a failure here is logged, not surfaced to
  // the client (their success page below is unchanged either way).
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    serviceType: serviceRequest.service_type,
    eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "system",
    metadata: emailResult.ok
      ? { to: TO_EMAIL, subject: `בקשת תיקון ${newCount}`, resendId: emailResult.id }
      : { to: TO_EMAIL, subject: `בקשת תיקון ${newCount}`, error: emailResult.error },
  });
  if (emailResult.ok) await applyServiceGmailLabel(env, serviceRequest.service_type, revisionAdminSubject);

  const updated = await getServiceRequest(env.DB, serviceRequestId);
  return new Response(
    renderPortalPage({
      serviceRequest: updated!,
      latestFile,
      token,
      successMessage: "בקשת התיקון נשלחה בהצלחה. אחזור אליך בהקדם.",
    }),
    { headers: HTML_HEADERS },
  );
}

function handleAdminLoginPage(errorMessage?: string): Response {
  return new Response(renderAdminLoginPage(errorMessage), { headers: HTML_HEADERS });
}

async function handleAdminLoginSubmit(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  // Only FAILED attempts count: 5 per 15 min per IP. A request already carrying a valid admin session skips the limit.
  const loginIp = clientIp(request);
  const loginFailKey = `admin-login-fail:${loginIp}`;
  const hasAdminSession = env.DB ? await isAdminAuthorized(env.DB, request).catch(() => false) : false;
  const loginLocked = hasAdminSession
    ? false
    : env.DB
      ? await peekRateLimit(env.DB, loginFailKey, 5, 900)
      : isRateLimited(loginIp);
  if (loginLocked) {
    return new Response(renderAdminLoginPage(LOGIN_RATE_LIMIT_MESSAGE), {
      status: 429,
      headers: { ...HTML_HEADERS, "Retry-After": "900" },
    });
  }
  const raw = form.get("secret");
  const secret = typeof raw === "string" ? raw.trim() : "";
  // A self-service D1 password (set via /admin/change-password) always wins
  // once one exists - that's the whole point of letting Oded change it
  // himself. Falls back to the Cloudflare ADMIN_SECRET
  // only until he's set one.
  const d1Ok = env.DB ? await verifyAdminPassword(env.DB, secret) : false;
  if (!d1Ok && !isAcceptedAdminLoginSecret(secret, env.ADMIN_SECRET)) {
    if (!env.ADMIN_SECRET) {
      return new Response(renderAdminLoginPage("אזור הניהול עדיין לא הוגדר (חסר ADMIN_SECRET)."), {
        status: 503,
        headers: HTML_HEADERS,
      });
    }
    if (env.DB && !hasAdminSession) await checkRateLimit(env.DB, loginFailKey, 5, 900);
    return new Response(renderAdminLoginPage("קוד גישה שגוי."), { status: 401, headers: HTML_HEADERS });
  }
  const sessionToken = await createAdminSession(env.DB);
  // 28.11.2026: back to the lecture deck when the login started there (one fixed path, never a free redirect).
  const backToDeck = /(?:^|;\s*)ah_next=lecture-deck(?:;|$)/.test(request.headers.get("Cookie") || "");
  const headers = new Headers({ Location: backToDeck ? LECTURE_DECK_PATH : "/admin" });
  headers.append("Set-Cookie", adminSessionCookieHeader(sessionToken));
  if (backToDeck) headers.append("Set-Cookie", "ah_next=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax");
  return new Response(null, { status: 302, headers });
}

/** 28.11.2026: Oded's lecture presentation. Static page, served only to a logged-in admin, never cached or indexed. */
const LECTURE_DECK_PATH = "/lecture-deck/";
async function handleLectureDeck(request: Request, env: Env): Promise<Response> {
  if (!env.ADMIN_SECRET || !env.DB || !(await isAdminAuthorized(env.DB, request).catch(() => false))) {
    const headers = new Headers({ Location: "/admin/login", "Cache-Control": "private, no-store" });
    headers.append("Set-Cookie", "ah_next=lecture-deck; Path=/; Max-Age=900; HttpOnly; Secure; SameSite=Lax");
    return new Response(null, { status: 302, headers });
  }
  const res = await env.ASSETS.fetch(new Request(new URL(LECTURE_DECK_PATH, request.url).toString(), { headers: request.headers }));
  const headers = new Headers(res.headers);
  headers.set("Cache-Control", "private, no-store");
  headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return new Response(res.body, { status: res.status, headers });
}

async function handleAdminLogout(request: Request, env: Env): Promise<Response> {
  await revokeAdminSession(env.DB, request);
  return new Response(null, {
    status: 302,
    headers: { Location: "/admin/login", "Set-Cookie": ADMIN_SESSION_CLEAR_COOKIE },
  });
}

function renderAdminChangePasswordPage(message?: { text: string; kind: "success" | "error" }): string {
  const status = message ? `<div class="status-msg ${message.kind}">${escapeHtml(message.text)}</div>` : "";
  return `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>שינוי סיסמה - ניהול</title>
  <meta name="viewport" content="width=device-width, initial-scale=1"></head>
  <body style="font-family:sans-serif;max-width:420px;margin:60px auto;padding:0 20px;">
    <p><a href="/admin">← חזרה לניהול</a></p>
    <h2>שינוי סיסמת ניהול</h2>
    <p style="color:#666;font-size:14px;">אחרי שמגדירים כאן סיסמה, היא זו שנבדקת בכניסה - לא עוד הקוד הישן.</p>
    ${status}
    <form method="POST" action="/admin/change-password" style="margin-top:20px;">
      <label style="display:block;margin-bottom:12px;">סיסמה נוכחית<br>
        <input type="password" name="currentPassword" required style="width:100%;padding:10px;margin-top:4px;" />
      </label>
      <label style="display:block;margin-bottom:12px;">סיסמה חדשה (לפחות 8 תווים)<br>
        <input type="password" name="newPassword" required minlength="8" style="width:100%;padding:10px;margin-top:4px;" />
      </label>
      <label style="display:block;margin-bottom:16px;">אימות סיסמה חדשה<br>
        <input type="password" name="confirmPassword" required minlength="8" style="width:100%;padding:10px;margin-top:4px;" />
      </label>
      <button type="submit" style="background:#F97316;color:#fff;border:0;padding:12px 24px;border-radius:8px;font-size:16px;cursor:pointer;">עדכון סיסמה</button>
    </form>
  </body></html>`;
}

async function handleAdminChangePasswordPage(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  return new Response(renderAdminChangePasswordPage(), { headers: HTML_HEADERS });
}

async function handleAdminChangePasswordSubmit(request: Request, env: Env): Promise<Response> {
  try {
    return await adminChangePasswordSubmitInner(request, env);
  } catch (e) {
    console.error("[admin] change-password failed", e);
    return new Response(renderAdminChangePasswordPage({ text: "עדכון הסיסמה נכשל. נסו שוב בעוד רגע.", kind: "error" }), { status: 500, headers: HTML_HEADERS });
  }
}

async function adminChangePasswordSubmitInner(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });

  const form = await request.formData();
  const currentPassword = String(form.get("currentPassword") ?? "").trim();
  const newPassword = String(form.get("newPassword") ?? "").trim();
  const confirmPassword = String(form.get("confirmPassword") ?? "").trim();

  // Accept either the already-set D1 password, or (bootstrap case, first
  // time this is used) the Cloudflare ADMIN_SECRET -
  // same set of things requireAdmin already trusted to let this request in.
  const currentOk =
    (await verifyAdminPassword(env.DB, currentPassword)) || isAcceptedAdminLoginSecret(currentPassword, env.ADMIN_SECRET);
  if (!currentOk) {
    return new Response(renderAdminChangePasswordPage({ text: "הסיסמה הנוכחית שגויה.", kind: "error" }), {
      status: 400,
      headers: HTML_HEADERS,
    });
  }
  if (newPassword.length < 8) {
    return new Response(renderAdminChangePasswordPage({ text: "הסיסמה החדשה חייבת לפחות 8 תווים.", kind: "error" }), {
      status: 400,
      headers: HTML_HEADERS,
    });
  }
  if (newPassword !== confirmPassword) {
    return new Response(renderAdminChangePasswordPage({ text: "אימות הסיסמה לא תואם.", kind: "error" }), {
      status: 400,
      headers: HTML_HEADERS,
    });
  }

  await setAdminPassword(env.DB, newPassword);
  // Every existing session dies with the old password; the current browser is
  // sent back to the login page with a cleared cookie.
  await revokeAllAdminSessions(env.DB);
  return new Response(renderAdminChangePasswordPage({ text: "הסיסמה עודכנה בהצלחה. היכנסו מחדש עם הסיסמה החדשה.", kind: "success" }), {
    headers: { ...HTML_HEADERS, "Set-Cookie": ADMIN_SESSION_CLEAR_COOKIE },
  });
}

async function handleAdminDashboard(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const url = new URL(request.url);
  const serviceFilter = url.searchParams.get("service") || "";
  const requests = await listAllServiceRequests(env.DB);
  const attentionItems = await listFollowUpsRequiringAttention(env.DB);
  const crawlerAgent = new DatabaseCrawlerAgent(env.DB, env);
  const crawlerStatus = await crawlerAgent.getLatestRunStatus();
  const googleConnections = await listGoogleConnections(env.DB);
  let payments: Awaited<ReturnType<typeof listRecentPayments>> = [];
  let labelMappings: Awaited<ReturnType<typeof listLabelMappings>> = [];
  try {
    payments = await listRecentPayments(env.DB, 20);
    // With a service selected, show only that service's payments (not every payment under every filter).
    if (serviceFilter) {
      const ids = new Set(requests.filter((r) => r.service_type === serviceFilter).map((r) => r.id));
      payments = payments.filter((p) => p.service_request_id && ids.has(p.service_request_id));
    }
  } catch (e) {
    console.warn("[admin] payments list failed", e);
  }
  try {
    const gmailId = await getGmailConnectionId(env.DB);
    if (gmailId) labelMappings = await listLabelMappings(env.DB, gmailId);
  } catch (e) {
    console.warn("[admin] label mappings failed", e);
  }
  let subscriptions: Awaited<ReturnType<typeof listDatabaseSubscriptions>> = [];
  try {
    subscriptions = await listDatabaseSubscriptions(env.DB);
  } catch (e) {
    console.warn("[admin] database subscriptions failed", e);
  }
  let geminiHealth: Awaited<ReturnType<typeof listGeminiHealth>> = [];
  let indexedLaws = 0;
  let statutoryStats = { chunksCount: 0, lawsCount: 0 };
  if (env.DB) {
    try {
      const [gh, il, ss] = await Promise.all([
        listGeminiHealth(env.DB),
        lawIndexSize(env.DB),
        countStatutoryChunks(env.DB),
      ]);
      geminiHealth = gh;
      indexedLaws = il;
      statutoryStats = ss;
    } catch (e) {
      console.warn("[admin] ai/law status failed", e);
    }
  }
  return new Response(
    renderAdminDashboard(requests, attentionItems, {
      crawlerStatus,
      googleConnections,
      placesConfigured: Boolean(env.GOOGLE_PLACES_API_KEY),
      serviceFilter,
      payments,
      paypalConfigured: Boolean(env.PAYPAL_CLIENT_ID && (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET)),
      resendConfigured: Boolean(env.RESEND_API_KEY),
      geminiConfigured: Boolean(env.ANTHROPIC_API_KEY),
      geminiHealth,
      indexedLaws,
      statutoryChunksCount: statutoryStats.chunksCount,
      statutoryLawsCount: statutoryStats.lawsCount,
      labelMappings,
      subscriptions,
    }),
    { headers: HTML_HEADERS },
  );
}

/**
 * Admin-only probe for whether the configured Gemini key can actually do
 * Google Search grounding. Runs one real grounded query rather than reading a
 * capability flag, because no such flag is exposed - a key either returns
 * grounding chunks or it does not.
 */
async function handleAdminGroundingCheck(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  // Live web search ran on Gemini; everything now runs on Claude, so it is off.
  return Response.json({ available: false, detail: "חיפוש רשת דרך Gemini הוסר — כל ה-AI באתר רץ על Claude." });
}

/**
 * Admin-triggered Kol-Zchut mirror refresh. Also runs weekly on the Sunday
 * cron; exposed here so a content change can be pulled in without waiting a
 * week. Honours the site's Crawl-delay, so it takes a few seconds per page.
 */
async function handleAdminKolzchutSync(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
  const summary = await syncKolzchutMirror(env.DB);
  return Response.json(summary);
}

async function handleAdminKolzchutStatus(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
  const rows = await listKolzchutMirror(env.DB);
  return Response.json({
    pages: rows.map((r) => ({
      key: r.key,
      title: r.title_he,
      chars: r.char_count,
      fetchedAt: r.fetched_at,
      error: r.error,
    })),
    stored: rows.filter((r) => r.char_count > 0).length,
  });
}

/**
 * Advances the local statute index. Runs a slice per call (the source asks for
 * 5s between requests and the whole corpus is 71 pages), so the button can be
 * pressed repeatedly and the weekly cron finishes it either way.
 */
async function handleAdminLawSync(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
  const summary = await syncLawIndex(env.DB);
  const size = await lawIndexSize(env.DB);
  return Response.json({ ...summary, indexedLaws: size });
}

async function handleAdminLawChunksSync(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
  const result = await ingestCanonicalLaws(env.DB);
  const counts = await countStatutoryChunks(env.DB);
  return Response.json({
    ok: true,
    totalIngested: result.totalIngested,
    chunksCount: counts.chunksCount,
    lawsCount: counts.lawsCount,
  });
}

async function handleAdminLawStatus(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
  const [size, state, health] = await Promise.all([
    lawIndexSize(env.DB),
    lawSyncState(env.DB),
    listGeminiHealth(env.DB),
  ]);
  const query = new URL(request.url).searchParams.get("q");
  const matches = query ? await findLaws(env.DB, query, 5) : [];
  const excerpt = query ? await getStatuteExcerpt(env.DB, query, { maxChars: 400 }) : null;
  return Response.json({
    indexedLaws: size,
    sync: state,
    geminiHealth: health,
    query,
    matches: matches.map((m) => ({ id: m.law_id, title: m.title })),
    excerpt,
  });
}

/**
 * What the AI layer is actually configured to do, and which model ids the keys
 * really support. Exists so a model id is never guessed - Google and Anthropic
 * both add and retire ids, and a wrong one fails every request at runtime.
 */
async function handleAdminAiModels(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  return Response.json({
    tiers: describeModelConfig(env).map((t) => ({ ...t, label: TIER_LABELS_HE[t.tier] })),
    routing: describeProviders(env),
    keys: { anthropic: Boolean(env.ANTHROPIC_API_KEY) },
    note: "כדי להחליף מודל: להגדיר סוד AI_MODEL_HEAVY / AI_MODEL_STANDARD / AI_MODEL_CHEAP ב-Cloudflare. רק מזהי Claude מתקבלים; מזהה אחר מתעלם וחוזרים לברירת המחדל.",
  });
}

/**
 * Runs one real generation on a chosen tier's model and reports what happened.
 *
 * A secret being present proves nothing - the key can be unfunded, the model id
 * can be wrong, the provider can reject the request shape. This makes the
 * actual call, so "Claude is connected" is something observed rather than
 * assumed.
 */
async function handleAdminAiTest(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const task = (new URL(request.url).searchParams.get("task") ?? "legal_demand_letter") as Parameters<typeof generateText>[1];
  const started = Date.now();
  try {
    const result = await generateText(env, task, {
      system: "אתה עונה בעברית, קצר ולעניין.",
      prompt: "ענה במשפט אחד בלבד: מה המטרה של מכתב דרישה?",
      maxTokens: 300,
    });
    return Response.json({
      ok: true,
      task,
      provider: result.provider,
      model: result.model,
      ms: Date.now() - started,
      sample: result.text.slice(0, 200),
    });
  } catch (e) {
    const err = e instanceof AiGenerationError ? e : null;
    return Response.json(
      {
        ok: false,
        task,
        provider: err?.provider ?? null,
        kind: err?.kind ?? "other",
        status: err?.status ?? null,
        ms: Date.now() - started,
        error: String(e instanceof Error ? e.message : e).slice(0, 400),
      },
      { status: 200 },
    );
  }
}

async function handleAdminMatchDashboard(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  const [agents, jobs, pairs] = await Promise.all([
    listActiveMatchAgents(env.DB),
    listActiveMatchJobs(env.DB),
    listRecentMatchPairs(env.DB, 50),
  ]);
  return new Response(renderAdminMatchDashboard({ agents, jobs, pairs }), { headers: HTML_HEADERS });
}

async function handleAdminMatchFinance(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  if (request.method === "POST") {
    const form = await request.formData();
    const id = String(form.get("id") ?? "");
    const invoiceNo = String(form.get("invoice_no") ?? "").trim();
    if (id && invoiceNo) {
      await env.DB.prepare(`UPDATE match_payments SET invoice_no = ?, settled_at = COALESCE(settled_at, ?) WHERE id = ?`)
        .bind(invoiceNo, new Date().toISOString(), id)
        .run();
    }
    return Response.redirect(new URL("/admin/match-finance", request.url).toString(), 302);
  }
  const rows = (await env.DB.prepare(`SELECT * FROM match_payments ORDER BY created_at DESC LIMIT 200`).all().catch(() => ({ results: [] }))).results ?? [];
  return new Response(renderMatchFinanceQueue(rows as Parameters<typeof renderMatchFinanceQueue>[0]), { headers: HTML_HEADERS });
}

async function handlePublicPrices(env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ prices: {} });
  // LAUNCH_TEST_PRICE_ILS drives the displayed prices too, so pages and the
  // checkout always show the amount that will actually be charged.
  const list = await listServicePrices(env.DB, await flatPriceIls(env));
  const listPrices = new Map((await listListPrices(env.DB)).map((row) => [row.serviceId, row.amountIls]));
  // listAmount lets the page swap fixed list-price text for the test price
  // (LivePrices) while LAUNCH_TEST_PRICE_ILS is on; equal amounts = no swap.
  const prices: Record<string, { amount: number; listAmount: number; defaultAmount: number; label: string }> = {};
  for (const row of list) {
    prices[row.serviceId] = {
      amount: row.amountIls,
      listAmount: listPrices.get(row.serviceId) ?? row.amountIls,
      // Build-time copy uses the code defaults, which can differ from the admin-set list price.
      defaultAmount: defaultAmountIls(row.serviceId) ?? row.amountIls,
      label: row.labelHe,
    };
  }
  // bakedAmount: the price written into the static page text at build time (LivePrices swaps it).
  // The trial flat price is retired: no baked amount, so LivePrices swaps only real list-price differences.
  return Response.json({ prices, bakedAmount: FLAT_PRICE_RETIRED ? undefined : 5 }, { headers: { "Cache-Control": "no-store" } });
}

/**
 * Public checkout config for ServicePaymentBox. The browser SDK must load
 * the same PayPal app (sandbox vs live) the Worker calls, so the client ID
 * and mode come from the Worker's env, never from a build-time constant.
 */
async function handlePayPalPublicConfig(env: Env): Promise<Response> {
  let mode: "live" | "sandbox" | "unavailable" = "unavailable";
  try {
    mode = await resolvePayPalMode(env);
  } catch (e) {
    console.error("[PayPal] credentials rejected by both live and sandbox", e);
  }
  return Response.json(
    {
      clientId: mode === "unavailable" ? null : (env.PAYPAL_CLIENT_ID ?? null),
      mode,
      currency: "ILS",
      testPriceIls: await flatPriceIls(env),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

interface CheckoutQuote {
  serviceId?: string;
  quantity?: number;
  region?: string;
  coupon?: string;
  /** B2B directory: the business category the buyer chose (recorded on the grant). */
  category?: string;
  /** The buyer ticked SelfHelpAck in the payment box (required for every service). */
  selfHelpAck?: boolean;
  /** data-ack-version of the wording they ticked. */
  ackVersion?: string;
  /** Service request this payment belongs to, when the page has one. */
  requestId?: string;
}

/** Category ids are slugs like "ceramics_sanitary"; anything else is dropped. */
function cleanCategoryId(value: unknown): string {
  const v = typeof value === "string" ? value.trim() : "";
  return /^[a-z0-9_]{2,40}$/.test(v) ? v : "";
}

function categoryLabelHe(id: string): string {
  if (id === DATABASE_ALL_CATEGORIES) return "כל הקטגוריות בטריטוריה";
  return DATABASE_CATEGORY_TAGS[id]?.short ?? id;
}

/**
 * Server-side price for a checkout: catalog (or LAUNCH_TEST_PRICE_ILS) × quantity,
 * minus a TEST_COUPONS discount. customId = service:qty:region:coupon so
 * confirm-capture can re-derive the expected amount.
 */
async function quoteCheckout(
  env: Env,
  body: CheckoutQuote,
): Promise<
  | { error: string }
  | { serviceId: string; quantity: number; customId: string; listTotal: number; total: number; coupon: string | null; discountPercent: number; categories: string[] }
> {
  if (!env.DB) return { error: "DB" };
  const serviceId = typeof body.serviceId === "string" ? body.serviceId : "";
  // Today's catalog only. An order's approved price is its stored quote (checkout-quotes.ts);
  // an old order without one goes to manual review - no price is assumed for it.
  const unit = await getServicePriceIls(env.DB, serviceId, await flatPriceIls(env));
  if (unit == null) return { error: "unknown service" };
  let region = "";
  let categories: string[] = [];
  // Quantity is decided here, never by the browser: 1 per order, or the number of database categories.
  let quantity = 1;
  if (serviceId === "database_access") {
    region = typeof body.region === "string" ? body.region.trim() : "";
    if (!isDatabaseGrantRegion(region)) return { error: "יש לבחור אזור לרכישה (לא «כל הארץ»)." };
    const parsed = parseDatabaseCategories(body.category, new Set(Object.keys(DATABASE_CATEGORY_TAGS)));
    if (!parsed.ok) return { error: parsed.error };
    categories = parsed.categories;
    quantity = categories.length;
  }
  const listTotal = unit * quantity;
  const rawCoupon = typeof body.coupon === "string" ? body.coupon.trim() : "";
  const discount = rawCoupon ? calculateDiscount(listTotal, rawCoupon, parseCoupons(env.TEST_COUPONS)) : null;
  if (rawCoupon && !discount?.isValid) return { error: "קופון לא תקף." };
  const coupon = discount?.isValid ? rawCoupon : null;
  const category = categories.join(",");
  // service:qty:region:coupon:category:priceVersion - positions are read back in confirm-capture.
  const customId = [serviceId, String(quantity), region, coupon ?? "", category, PRICE_LIST_VERSION].join(":");
  if (customId.length > 127) return { error: "יותר מדי קטגוריות בהזמנה אחת." };
  return {
    serviceId,
    quantity,
    customId,
    listTotal,
    total: discount?.isValid ? discount.finalAmount : listTotal,
    coupon,
    discountPercent: discount?.discountPercent ?? 0,
    categories,
  };
}

/**
 * The catalog id a linked request may be paid with. For "כל מסמך ומסמך" it comes from what the
 * request itself holds (article with/without image, proofreading, other documents), so the
 * browser cannot pay the cheaper variant. Null = no request to check against.
 */
async function requiredPaymentTypeForRequest(env: Env, requestId: string | null | undefined): Promise<string | null> {
  if (!requestId) return null;
  if (requestId.startsWith("lt_case_")) return "legal_tech_case";
  if (!env.DB) return null;
  const sr = await getServiceRequest(env.DB, requestId);
  if (!sr) return null;
  if (sr.service_type === DOC_SERVICE_TYPE) {
    let payload: Record<string, unknown> = {};
    try { payload = JSON.parse(sr.payload_json || "{}"); } catch { payload = {}; }
    return docPriceIdForPayload(payload);
  }
  return requestTypeForPayment(requestId, sr.service_type);
}

/**
 * One rule for display, coupon and create-order: with a linked "כל מסמך ומסמך" request, the
 * product is the one the stored request holds; any doc_* id the page sent is replaced. Returns
 * the request's required type (null = no linked request) so the caller can refuse other mismatches.
 */
async function resolveCheckoutProduct(env: Env, body: CheckoutQuote): Promise<string | null> {
  const requiredType = await requiredPaymentTypeForRequest(env, sanitizeHeaderField(body.requestId, 80) || null);
  if (requiredType?.startsWith("doc_") && typeof body.serviceId === "string" && body.serviceId.startsWith("doc_")) {
    body.serviceId = requiredType;
  }
  return requiredType;
}

/** Server price of what this page is about to sell (no coupon): shown in the payment box. */
async function handlePaymentQuote(request: Request, env: Env): Promise<Response> {
  let body: CheckoutQuote;
  try {
    body = (await request.json()) as CheckoutQuote;
  } catch {
    return Response.json({ error: "invalid json" }, { status: 400 });
  }
  const requiredType = await resolveCheckoutProduct(env, body);
  const quote = await quoteCheckout(env, { ...body, coupon: undefined });
  if ("error" in quote) return Response.json({ error: quote.error }, { status: 400 });
  if (requiredType && !serviceIdMatchesRequestType(quote.serviceId, requiredType)) return Response.json({ error: "service_mismatch" }, { status: 400 });
  return Response.json({ serviceId: quote.serviceId, amount: quote.listTotal }, { headers: { "Cache-Control": "no-store" } });
}

async function handleCouponCheck(request: Request, env: Env): Promise<Response> {
  const ip = clientIp(request);
  if ((await checkRateLimit(env.DB, `coupon-check:${ip}`, 8, 60, () => isBypassRateLimited(ip))).limited) {
    return Response.json({ valid: false, error: "יותר מדי ניסיונות. נסו שוב בעוד דקה." }, { status: 429 });
  }
  let body: CheckoutQuote;
  try {
    body = (await request.json()) as CheckoutQuote;
  } catch {
    return Response.json({ valid: false }, { status: 400 });
  }
  if (!body.coupon) return Response.json({ valid: false });
  const requiredType = await resolveCheckoutProduct(env, body);
  const quote = await quoteCheckout(env, body);
  if (!("error" in quote) && requiredType && !serviceIdMatchesRequestType(quote.serviceId, requiredType)) {
    return Response.json({ valid: false, error: "ההזמנה לא תואמת למוצר שנבחר." });
  }
  if ("error" in quote) return Response.json({ valid: false, error: quote.error });
  if (quote.total <= 0 && !paymentBypassAllowed(await payPalModeForBypass(env), request.url)) {
    return Response.json({ valid: false, error: "קופון 100% אינו פעיל בפרודקשן." }, { status: 403 });
  }
  return Response.json({ valid: true, percent: quote.discountPercent, amount: quote.total, listAmount: quote.listTotal, free: quote.total <= 0 });
}

async function handleCreatePayPalOrder(request: Request, env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ error: "DB", userMessage: "מסד הנתונים אינו זמין כעת. אנא נסו שוב בקרוב." }, { status: 503 });
  const secret = (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET ?? "").trim();
  if (!env.PAYPAL_CLIENT_ID || !secret) {
    return Response.json({ error: "payment not configured", userMessage: "מערכת התשלומים אינה זמינה כעת. אנא פנו אלינו בטופס יצירת קשר באתר לסיום ההזמנה." }, { status: 503 });
  }
  let body: CheckoutQuote;
  try {
    body = (await request.json()) as CheckoutQuote;
  } catch {
    return Response.json({ error: "invalid json", userMessage: "נתוני ההזמנה אינם תקינים." }, { status: 400 });
  }
  // New orders only: quoteCheckout also re-verifies paid orders that predate the category rule.
  if (body.serviceId === "database_access" && databasePurchaseMissing(body).length) {
    return Response.json({ error: DATABASE_PURCHASE_MISSING_MESSAGE, userMessage: DATABASE_PURCHASE_MISSING_MESSAGE }, { status: 400 });
  }
  // The product is decided by the linked request, not by the browser (resolveCheckoutProduct).
  // Any other mismatch is refused below.
  const requiredType = await resolveCheckoutProduct(env, body);
  const quote = await quoteCheckout(env, body);
  if ("error" in quote) return Response.json({ error: quote.error, userMessage: quote.error }, { status: 400 });
  // Interview prep is off for now: no new order can be opened for it.
  if (quote.serviceId === "interview_prep" && !INTERVIEW_PREP_LIVE) {
    return Response.json({ error: "service_unavailable", userMessage: INTERVIEW_PREP_UNAVAILABLE_TEXT }, { status: 403 });
  }
  if (requiredType && !serviceIdMatchesRequestType(quote.serviceId, requiredType)) {
    return Response.json({ error: "service_mismatch", userMessage: "ההזמנה לא תואמת למוצר שנבחר. רעננו את הדף ונסו שוב." }, { status: 400 });
  }
  // No payment without the self-help acknowledgement, and every acknowledgement is recorded
  // (time, wording version, IP, PayPal order) so it can be shown later if a dispute arises.
  if (body.selfHelpAck !== true) {
    const msg = "יש לסמן את תיבת האישור (כלי לעזרה עצמית, תקנון ומדיניות פרטיות) לפני התשלום.";
    return Response.json({ error: "self-help acknowledgement missing", userMessage: msg }, { status: 400 });
  }
  if (quote.coupon && quote.total <= 0) {
    if (!paymentBypassAllowed(await payPalModeForBypass(env), request.url)) {
      return Response.json({ error: "קופון 100% אינו פעיל בפרודקשן.", userMessage: "קופון זה אינו זמין בסביבה פעילה." }, { status: 403 });
    }
    return Response.json({ error: "קופון 100% — אין מה לגבות. אמתו אותו בשדה הקוד הפנימי.", userMessage: "קופון 100% — אין צורך בתשלום.", free: true }, { status: 400 });
  }
  const { serviceId, quantity, customId } = quote;
  const amount = Number(quote.total).toFixed(2);
  try {
    const order = await createCheckoutOrder(env, {
      amount,
      currency: "ILS",
      description: `${serviceId} x${quantity}`,
      customId,
    });
    // The price approved for THIS order, checked again at capture (checkout-quotes.ts).
    await saveCheckoutQuote(env.DB, {
      paypalOrderId: order.id,
      serviceId,
      quantity,
      amountIls: Number(amount),
      currency: "ILS",
      requestId: sanitizeHeaderField(body.requestId, 80) || null,
      priceVersion: PRICE_LIST_VERSION,
    }).catch((e: unknown) => console.error("[checkout] quote not stored", e));
    if (body.selfHelpAck === true) {
      const ackVersion = sanitizeHeaderField(body.ackVersion, 20) || "unknown";
      const requestId = sanitizeHeaderField(body.requestId, 80);
      await env.DB.prepare(
        `INSERT INTO audit_logs (user_email, action_type, entity_type, entity_id, description, ip_address) VALUES ('SYSTEM', 'SELF_HELP_ACK', 'paypal_order', ?, ?, ?)`,
      )
        .bind(order.id, `service=${serviceId}; ackVersion=${ackVersion}; termsVersion=${LEGAL.termsVersion}${requestId ? `; request=${requestId}` : ""}`, request.headers.get("CF-Connecting-IP") ?? "unknown")
        .run()
        .catch((e: unknown) => console.warn("[consent] audit log failed", e));
    }
    return Response.json({ id: order.id, amount, quantity, branded: order.branded, approveUrl: order.approveUrl });
  } catch (e: any) {
    console.error("[PayPal] create-order failed", e);
    const detail = e?.message || "";
    return Response.json({
      error: "create order failed",
      detail: detail.slice(0, 150),
      userMessage: "חלה שגיאה זמנית מול פייפל ביצירת ההזמנה. ניתן לנסות שוב או לפנות אלינו בטופס יצירת קשר באתר.",
    }, { status: 502 });
  }
}

async function handleAdminPricesPage(request: Request, env: Env, saved = false, error?: string): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const flat = await getFlatPrice(env.DB!, env);
  const prices = await listListPrices(env.DB!);
  const charged = new Map((await listServicePrices(env.DB!, flat.amount)).map((p) => [p.serviceId, p.amountIls]));
  return new Response(
    renderAdminPricesPage({ prices: prices.map((p) => ({ ...p, chargedIls: charged.get(p.serviceId) ?? p.amountIls })), flat, flatRetired: FLAT_PRICE_RETIRED, saved, error }),
    { headers: HTML_HEADERS },
  );
}

async function handleAdminPricesSave(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const form = await request.formData();
  try {
    // The trial flat price is retired (service-prices.ts FLAT_PRICE_RETIRED): the switch is no longer saved.
    if (!FLAT_PRICE_RETIRED) {
      const flatOn = form.get("flat_mode") === "on";
      await setFlatPrice(env.DB!, flatOn, Number(form.get("flat_amount")));
    }
    const current = await listListPrices(env.DB!);
    for (const row of current) {
      const raw = form.get(`price_${row.serviceId}`);
      const amount = typeof raw === "string" && raw.trim() ? Number(raw) : row.amountIls;
      const follows = form.get(`follow_${row.serviceId}`) === "1";
      if (!Number.isFinite(amount) || amount < 1 || amount > 20000) throw new Error(`מחיר לא תקין: ${row.labelHe}`);
      await upsertServicePrice(env.DB!, row.serviceId, amount, follows);
    }
    return handleAdminPricesPage(request, env, true);
  } catch (e) {
    const message = e instanceof Error ? e.message : "שמירה נכשלה";
    return handleAdminPricesPage(request, env, false, message);
  }
}

/** Pre-launch CRM reset: backup, then delete on Oded's click (see lib/crm-reset.ts). */
async function handleAdminCrmReset(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  const url = new URL(request.url);
  const page = async (extra: Parameters<typeof renderCrmResetBody>[0] extends infer A ? Omit<A, "counts"> : never) =>
    new Response(renderQuickApproveShellBase("ניקוי נתוני בדיקה - ניהול", renderCrmResetBody({ counts: await countCrmTables(env.DB!), ...extra }), "אספלט — ניהול"), { headers: HTML_HEADERS });
  const buckets = { CV_FILES: env.CV_FILES as any, EVIDENCE_FILES: env.EVIDENCE_FILES as any };
  if (request.method === "GET") {
    const id = url.searchParams.get("backup") || (await latestBackupId(env.CV_FILES as any)) || "";
    const manifest = id ? await readManifest(buckets.CV_FILES, id) : null;
    return page({ manifest, message: url.searchParams.get("backup") && manifest ? "הגיבוי הסתיים." : undefined });
  }
  if (url.pathname.endsWith("/backup")) {
    try {
      const manifest = await backupCrm(env.DB, buckets);
      return Response.redirect(new URL(`/admin/crm-reset?backup=${manifest.backupId}#steps`, request.url).toString(), 303);
    } catch (e) {
      return page({ error: `הגיבוי נכשל ולא נמחק דבר: ${e instanceof Error ? e.message : String(e)}` });
    }
  }
  const form = await request.formData();
  const manifest = await readManifest(buckets.CV_FILES, String(form.get("backupId") ?? ""));
  if (!manifest) return page({ error: "לא נמצא גיבוי. גבה קודם ואז מחק." });
  if (String(form.get("confirm") ?? "").trim() !== "מחק") return page({ manifest, error: "לא נמחק דבר: צריך להקליד בדיוק את המילה מחק." });
  const changed = countsDiffer(manifest.counts, await countCrmTables(env.DB));
  if (changed.length) return page({ manifest, error: "לא נמחק דבר: מאז הגיבוי נוספו רשומות. גבה שוב." });
  const done = await deleteCrm(env.DB, buckets, manifest);
  await notifyOpsRecipients(env, {
    subject: `ניקוי נתוני בדיקה בוצע — ${done.rows} רשומות`,
    html: `<div dir="rtl" style="font-family:sans-serif"><p>נמחקו ${done.rows} רשומות ו-${done.files} קבצים. הגיבוי: backup/${manifest.backupId} בדלי CV_FILES.</p></div>`,
  }).catch(() => null);
  return page({ done });
}

async function handleAdminLaunchCheck(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const checks: LaunchCheck[] = [];
  const add = (area: string, label: string, level: LaunchCheck["level"], detail: string) => checks.push({ area, label, level, detail });
  const has = (v: unknown) => typeof v === "string" && v.trim().length > 0;

  // Storage
  try {
    if (!env.DB) throw new Error("no binding");
    await env.DB.prepare("SELECT 1").first();
    add("תשתית", "מסד נתונים D1", "ok", "שאילתת בדיקה עברה.");
  } catch (e) {
    add("תשתית", "מסד נתונים D1", "fail", "אין חיבור למסד הנתונים — טפסים ותשלומים לא יישמרו.");
  }
  for (const [name, bucket] of [["CV_FILES", env.CV_FILES], ["EVIDENCE_FILES", env.EVIDENCE_FILES]] as const) {
    try {
      if (!bucket) throw new Error("no binding");
      await bucket.list({ limit: 1 });
      add("תשתית", `אחסון קבצים ${name}`, "ok", "הדלי זמין לקריאה.");
    } catch {
      add("תשתית", `אחסון קבצים ${name}`, "fail", "הדלי לא מחובר — העלאות קבצים ייכשלו.");
    }
  }
  add("תשתית", "סוד ניהול ADMIN_SECRET", has(env.ADMIN_SECRET) ? "ok" : "fail", has(env.ADMIN_SECRET) ? "מוגדר (אישור בקליק ממייל פעיל)." : "חסר — קישורי אישור מהיר לא ייחתמו."); 
  add("תשתית", "מפתח חתימת קישורים LINK_SIGNING_KEY", has(env.LINK_SIGNING_KEY) ? "ok" : "warn", has(env.LINK_SIGNING_KEY) ? "מוגדר." : "לא מוגדר — קישורים וקודים נחתמים עם ADMIN_SECRET. מומלץ להגדיר סוד נפרד (32 בתים אקראיים).");

  // Payments
  let mode: "live" | "sandbox" | "unavailable" = "unavailable";
  if (has(env.PAYPAL_CLIENT_ID) && (has(env.PAYPAL_CLIENT_SECRET) || has(env.PAYPAL_SECRET))) {
    try {
      mode = await resolvePayPalMode(env);
    } catch {
      mode = "unavailable";
    }
  }
  add(
    "תשלומים",
    "PayPal — כרטיס אשראי ו-PayPal",
    mode === "live" ? "ok" : mode === "sandbox" ? "warn" : "fail",
    mode === "live"
      ? "מחובר לסביבה החיה — גבייה אמיתית."
      : mode === "sandbox"
        ? "מחובר לסביבת בדיקה (Sandbox) — לא נגבה כסף אמיתי. להשקה: להחליף את PAYPAL_CLIENT_ID ו-PAYPAL_SECRET במפתחות Live."
        : "המפתחות חסרים או נדחו ע״י PayPal — אי אפשר לשלם באתר.",
  );
  {
    const daysLeft = Math.floor((skyTableEnd.getTime() - Date.now()) / 86400_000);
    add("שירותים", "טבלת השמיים של 'בצומת החלטות'", daysLeft > 180 ? "ok" : "warn", daysLeft > 180 ? `מחושבת עד ${skyTableEnd.toISOString().slice(0, 10)}.` : `נגמרת בעוד ${daysLeft} יום. להריץ scripts/build-sky-table.mjs ולפרוס.`);
  }
  const webhookId = await payPalWebhookId(env).catch(() => null);
  add("תשלומים", "Webhook של PayPal", webhookId ? "ok" : "warn", webhookId ? "מוגדר — גיבוי לאימות תשלום." : "עוד לא נרשם (נרשם אוטומטית תוך דקה). התשלום עדיין מאומת בשרת בזמן הקנייה; ה-Webhook הוא גיבוי.");
  const flat = env.DB ? await getFlatPrice(env.DB, env) : { amount: launchTestPriceIls(env), source: "env" as const };
  add(
    "תשלומים",
    "מחיר אחיד לכל השירותים",
    flat.amount == null ? "ok" : "warn",
    flat.amount == null
      ? "כבוי — כל שירות נגבה לפי המחיר שלו ב-/admin/prices."
      : `פעיל — ${flat.amount} ₪ לשירותים שמסומנים «לפי המחיר האחיד»${flat.source === "env" ? " (מוגדר במשתנה LAUNCH_TEST_PRICE_ILS)" : ""}. משנים ב-/admin/prices.`,
  );
  const i4u = env as { I4U_API_KEY?: string; I4U_ENV?: string; I4U_DOCS?: string };
  const i4uOk = has(i4u.I4U_API_KEY) && i4u.I4U_ENV === "live" && i4u.I4U_DOCS === "on";
  add("תשלומים", "קבלה אוטומטית (Invoice4U)", i4uOk ? "ok" : "fail", i4uOk ? "מפיק קבלה לכל תשלום בכרטיס. על תשלום ב-PayPal שלי מפיקה קבלה ידנית." : "Invoice4U לא מוגדר במלואו. לא תופק קבלה אוטומטית.");

  // Email + AI + login
  add("תקשורת", "שליחת מיילים (Resend)", has(env.RESEND_API_KEY) ? "ok" : "fail", has(env.RESEND_API_KEY) ? `מוגדר${has(env.RESEND_FROM_EMAIL) ? ` · שולח: ${env.RESEND_FROM_EMAIL}` : ""}.` : "חסר — לקוחות ואתה לא תקבלו מיילים (אישורים, מסמכים, התראות).");
  add("בינה מלאכותית", "Claude (ANTHROPIC_API_KEY)", has(env.ANTHROPIC_API_KEY) ? "ok" : "fail", has(env.ANTHROPIC_API_KEY) ? "מוגדר — ניסוח משפטי, מגיעים מוכנים, קורות חיים." : "חסר — השירותים עוברים לגיבוי Gemini או נכשלים.");
  add("בינה מלאכותית", "Gemini", "ok", "לא בשימוש — כל ה-AI רץ על Claude (הקלטות מתומללות ב-Whisper של Cloudflare).");
  const googleOk = has(env.GOOGLE_CLIENT_ID) && has(env.GOOGLE_CLIENT_SECRET) && String(env.GOOGLE_CLIENT_SECRET).startsWith("GOCSPX-");
  add("כניסה", "כניסה עם Google", googleOk ? "ok" : "warn", googleOk ? "מוגדר." : "לא מוגדר או שהסוד אינו מסוג GOCSPX- — הרשמה במייל וסיסמה עדיין עובדת.");

  return new Response(renderLaunchCheckPage(checks, new Date().toLocaleString("he-IL", { timeZone: "Asia/Jerusalem" })), {
    headers: { ...HTML_HEADERS, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

async function handleAdminPaymentsPage(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let payments: Awaited<ReturnType<typeof listRecentPayments>> = [];
  try {
    payments = await listRecentPayments(env.DB, 80);
  } catch (e) {
    console.warn("[admin] payments", e);
  }
  return new Response(renderAdminPaymentsPage(payments), { headers: HTML_HEADERS });
}

/** Orders still waiting for money, for the manual Bit confirmation page. */
async function listBitCandidates(env: Env, q: string): Promise<BitCandidate[]> {
  if (!env.DB) return [];
  const like = `%${q.replace(/[%_]/g, "")}%`;
  const out: BitCandidate[] = [];
  const sr = await env.DB.prepare(
    `SELECT id, order_no, service_type, status, contact_name, contact_phone, contact_email, created_at
       FROM service_requests
      WHERE status NOT IN ('PAID','COMPLETED','CLOSED','IN_PROGRESS','IN_REVIEW','ANALYZED','ACTIVE','CONFIRMED','WAITING_FOR_CLIENT','SHOTEF_30_DEMAND')
        AND service_type NOT IN ('customer_account','crm_contact')
        AND created_at > datetime('now', '-45 days')
        AND NOT EXISTS (SELECT 1 FROM payments p WHERE p.service_request_id = service_requests.id AND p.status = 'COMPLETED')
        AND (? = '%%' OR contact_name LIKE ? OR contact_phone LIKE ? OR contact_email LIKE ? OR order_no LIKE ?)
      ORDER BY created_at DESC LIMIT 40`,
  ).bind(like, like, like, like, like).all<Record<string, any>>().catch(() => ({ results: [] as Record<string, any>[] }));
  for (const r of sr.results ?? []) {
    out.push({ kind: "sr", id: String(r.id), orderNo: r.order_no ?? null, name: String(r.contact_name ?? ""), phone: String(r.contact_phone ?? ""), email: String(r.contact_email ?? ""), service: bitServiceLabel(String(r.service_type)), status: String(r.status), createdAt: String(r.created_at) });
  }
  const lt = await env.DB.prepare(
    `SELECT id, order_no, case_type, status, customer_name, customer_phone, customer_email, created_at
       FROM lt_cases
      WHERE status = 'DRAFT' AND created_at > datetime('now', '-45 days')
        AND (? = '%%' OR customer_name LIKE ? OR customer_phone LIKE ? OR customer_email LIKE ? OR order_no LIKE ?)
      ORDER BY created_at DESC LIMIT 40`,
  ).bind(like, like, like, like, like).all<Record<string, any>>().catch(() => ({ results: [] as Record<string, any>[] }));
  for (const r of lt.results ?? []) {
    out.push({ kind: "lt", id: String(r.id), orderNo: r.order_no ?? null, name: String(r.customer_name ?? ""), phone: String(r.customer_phone ?? ""), email: String(r.customer_email ?? ""), service: `מסמך משפטי (${String(r.case_type)})`, status: String(r.status), createdAt: String(r.created_at) });
  }
  return out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

/**
 * Oded confirms that a customer's Bit transfer really arrived (he checked Bit himself), which releases
 * the paid flow. GET lists waiting orders; POST needs the amount he typed and the ticked confirmation.
 */
async function handleAdminBitConfirm(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const url = new URL(request.url);
  const page = (q: string, flash?: { ok: boolean; text: string; waHref?: string }, status = 200) =>
    listBitCandidates(env, q).then((rows) => new Response(renderBitConfirmPage({ rows, q, flash }), { status, headers: { ...HTML_HEADERS, "Cache-Control": "no-store" } }));
  if (!env.DB) return new Response("מסד הנתונים אינו זמין.", { status: 503 });
  if (request.method !== "POST") return page((url.searchParams.get("q") ?? "").trim().slice(0, 80));

  const form = await request.formData();
  const key = String(form.get("key") ?? "");
  const kind = key.slice(0, key.indexOf(":"));
  const id = key.slice(key.indexOf(":") + 1);
  const amount = parseBitAmount(String(form.get("amount") ?? ""));
  const ref = String(form.get("ref") ?? "").trim().slice(0, 120);
  if (form.get("confirm") !== "1") return page("", { ok: false, text: "לא אושר: צריך לסמן שבדקת שהכסף נכנס." }, 400);
  if (amount === null) return page("", { ok: false, text: "לא אושר: צריך להקליד את הסכום שנכנס בפועל." }, 400);
  if ((kind !== "sr" && kind !== "lt") || !id) return page("", { ok: false, text: "לא אושר: הזמנה לא תקינה." }, 400);

  const payRef = bitPaymentRef(id);
  const already = await findPaymentByOrderId(env.DB, payRef);
  let alreadyReleased = false;

  let name = "";
  let phone = "";
  let email = "";
  let label = "";
  let serviceType = "bit_payment";
  if (kind === "sr") {
    const sr = await getServiceRequest(env.DB, id);
    if (!sr) return page("", { ok: false, text: "ההזמנה לא נמצאה." }, 404);
    name = sr.contact_name;
    phone = sr.contact_phone;
    email = sr.contact_email;
    serviceType = sr.service_type;
    label = bitServiceLabel(sr.service_type);
    alreadyReleased = ["PAID", "COMPLETED", "CLOSED", "IN_PROGRESS", "IN_REVIEW", "ANALYZED", "ACTIVE", "CONFIRMED", "WAITING_FOR_CLIENT"].includes(sr.status);
  } else {
    const c = await env.DB.prepare("SELECT customer_name, customer_phone, customer_email, case_type, status FROM lt_cases WHERE id = ?").bind(id).first<Record<string, any>>();
    if (!c) return page("", { ok: false, text: "ההזמנה לא נמצאה." }, 404);
    name = String(c.customer_name ?? "");
    phone = String(c.customer_phone ?? "");
    email = String(c.customer_email ?? "");
    label = `מסמך משפטי (${String(c.case_type)})`;
    alreadyReleased = String(c.status) !== "DRAFT";
  }
  // Only block when the service really was released; a payment row left by a failed release can be retried.
  if (already?.status === "COMPLETED" && alreadyReleased) return page("", { ok: false, text: "התשלום הזה כבר אושר והשירות שוחרר בעבר. לא בוצע שום שינוי." }, 409);

  await upsertPayment(
    env.DB,
    {
      id: crypto.randomUUID(),
      // payments.service_request_id has a foreign key to service_requests: legal-tech cases are only in the ref.
      service_request_id: kind === "sr" ? id : null,
      paypal_order_id: payRef,
      paypal_capture_id: null,
      status: "COMPLETED",
      amount: amount.toFixed(2),
      currency: "ILS",
      item_name: label,
    },
    "bit_admin_confirm",
    { method: "bit", confirmedBy: "admin", confirmedAt: new Date().toISOString(), amountTypedByAdmin: amount, senderRef: ref || null, caseId: id, kind },
  );
  if (kind === "sr") {
    await logEvent(env.DB, { requestId: id, serviceType, eventType: "ADMIN_ACTION", actorType: "admin", metadata: { action: "confirm_bit_payment", amount, ref } });
  }
  await activatePaidServiceRequest(env, request, id, "bit");
  // Bit money is real: Shelly issues the receipt by hand.
  await notifyBookkeeperOfPayment(env, {
    channel: "bit",
    orderRef: payRef,
    amount: amount.toFixed(2),
    currency: "ILS",
    serviceName: label,
    customerName: name || null,
    customerEmail: email || null,
    invoice: "manual",
    caseRef: id,
    note: "תשלום ב-Bit שעודד אישר ידנית.",
  });

  const wa = phone ? waNumber(phone) : "";
  const text = `התשלום ב-Bit אושר והשירות "${label}" של ${name || "הלקוח"} שוחרר (${amount.toFixed(2)} ₪).${email ? " נשלח ללקוח מייל אישור." : " אין ללקוח מייל: כדאי לעדכן אותו בוואטסאפ."}`;
  const waHref = wa
    ? `https://wa.me/${wa}?text=${encodeURIComponent(`שלום ${name}, קיבלתי את התשלום ב-Bit. השירות "${label}" בטיפול, ואעדכן אותך כשיהיה מוכן. עודד, על האספלט`)}`
    : undefined;
  return page("", { ok: true, text, waHref });
}

interface StoredTikTokPack {
  createdAt: string;
  title: string;
  url: string;
  caption: string;
  images: string[];
}

/** Makes the day's TikTok slides from a pool item not used lately, stores them in R2 and returns the pack. */
async function generateTikTokPack(env: Env): Promise<StoredTikTokPack | null> {
  if (!env.BROWSER || !env.CV_FILES) return null;
  const pool = (await loadFbPool(env)).filter((i) => !isPausedTopic(i));
  const histObj = await env.CV_FILES.get(`${TT_IMAGE_PREFIX}history.json`);
  const history: string[] = histObj ? ((await histObj.json().catch(() => [])) as string[]) : [];
  const item = pickPoolItem(pool, new Set(history), null);
  if (!item) return null;
  const pack = buildTikTokPack(item);
  const fonts = {
    hebrew: await assetDataUri(env, "/fonts/cv/Heebo-hebrew.woff2", "font/woff2"),
    latin: await assetDataUri(env, "/fonts/cv/Heebo-latin.woff2", "font/woff2"),
  };
  const day = new Date().toISOString().slice(0, 10);
  const images: string[] = [];
  for (let i = 0; i < pack.slides.length; i++) {
    const res = await env.BROWSER.quickAction("screenshot", {
      html: tiktokSlideHtml(pack.slides[i], i, pack.slides.length, fonts),
      viewport: { width: 1080, height: 1920 },
      screenshotOptions: { type: "png" },
      gotoOptions: { waitUntil: "load", timeout: 15000 },
    });
    if (!res.ok) throw new Error(`tiktok slide ${i + 1}: browser ${res.status}`);
    const key = `${day}-${crypto.randomUUID().slice(0, 8)}`;
    await env.CV_FILES.put(`${TT_IMAGE_PREFIX}${key}.png`, await res.arrayBuffer(), { httpMetadata: { contentType: "image/png" } });
    images.push(`https://al-haasfalt.com${ttImagePublicPath(key)}`);
  }
  const stored: StoredTikTokPack = { createdAt: new Date().toISOString(), title: item.title, url: item.url, caption: pack.caption, images };
  await env.CV_FILES.put(`${TT_IMAGE_PREFIX}latest.json`, JSON.stringify(stored), { httpMetadata: { contentType: "application/json" } });
  await env.CV_FILES.put(`${TT_IMAGE_PREFIX}history.json`, JSON.stringify([item.url, ...history].slice(0, 60)), { httpMetadata: { contentType: "application/json" } });
  return stored;
}

function tiktokPackEmailHtml(p: StoredTikTokPack): string {
  return `<div dir="rtl" style="font-family:sans-serif;max-width:560px">
    <h2>חבילת טיקטוק להיום</h2>
    <p><strong>${escapeHtml(p.title)}</strong></p>
    <p>${p.images.map((u, i) => `<a href="${u}">שקף ${i + 1}</a>`).join(" · ")}</p>
    <p>להורדה והעלאה בלחיצה אחת (שקפים + כיתוב להעתקה): <a href="https://al-haasfalt.com/admin/tiktok">al-haasfalt.com/admin/tiktok</a></p>
    <pre style="white-space:pre-wrap;background:#f1f5f9;padding:12px;border-radius:8px;font-family:inherit">${escapeHtml(p.caption)}</pre></div>`;
}

/** Daily 08:00: make the pack and email it to Oded (he posts it from his phone). */
async function runDailyTikTokPack(env: Env): Promise<void> {
  const pack = await generateTikTokPack(env);
  if (!pack) return;
  // With the Make scenario connected and TIKTOK_LIVE_POSTING=on the pack goes to TikTok by itself;
  // the email stays either way (it is also the fallback when Make fails).
  const sent = tiktokLiveStatus(env).ok ? await sendPackToMake(env, pack, false) : null;
  await notifyOpsRecipients(env, {
    subject: `${sent?.ok ? "נשלח לטיקטוק" : "טיקטוק להיום"}: ${pack.title}`,
    html: `${sent ? `<p><strong>${sent.ok ? "החבילה נשלחה ל-Make ומשם לטיקטוק." : `השליחה ל-Make נכשלה (${escapeHtml(sent.error ?? "")}). אפשר להעלות ידנית:`}</strong></p>` : ""}${tiktokPackEmailHtml(pack)}`,
  });
}

async function sendPackToMake(env: Env, p: StoredTikTokPack, test: boolean): Promise<{ ok: boolean; error?: string }> {
  try {
    const res = await sendTikTokToMake(env, buildTikTokMakePayload(p, test));
    return { ok: res.ok, error: res.error };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : String(e) };
  }
}

async function handleAdminTikTok(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  let note = "";
  const action = request.method === "POST" ? String((await request.formData()).get("action") ?? "generate") : "";
  if (action === "generate") {
    try {
      const made = await generateTikTokPack(env);
      note = made ? "נוצרה חבילה חדשה." : "אי אפשר ליצור כרגע (אין דפדפן או אחסון).";
    } catch (e) {
      console.error("[tiktok] generate failed", e);
      note = "היצירה נכשלה. נסו שוב בעוד דקה.";
    }
  }
  const obj = env.CV_FILES ? await env.CV_FILES.get(`${TT_IMAGE_PREFIX}latest.json`) : null;
  const p = obj ? ((await obj.json().catch(() => null)) as StoredTikTokPack | null) : null;
  if (action === "test" || action === "send") {
    if (!p) note = "אין חבילה לשליחה. צרו חבילה קודם.";
    else if (!tiktokWebhookUrl(env)) note = "חיבור Make לטיקטוק עדיין לא הוגדר (חסר TIKTOK_MAKE_WEBHOOK_URL).";
    else if (action === "send" && !tiktokLiveStatus(env).ok) note = `פרסום אמיתי כבוי (${tiktokLiveStatus(env).reason}). שלחו בדיקה, או הפעילו את TIKTOK_LIVE_POSTING.`;
    else {
      const r = await sendPackToMake(env, p, action === "test");
      note = r.ok ? (action === "test" ? "נשלחה בדיקה ל-Make (לא מתפרסמת)." : "החבילה נשלחה ל-Make ומשם לטיקטוק.") : `השליחה ל-Make נכשלה: ${r.error ?? ""}`;
    }
  }
  const connected = tiktokWebhookUrl(env) ? (tiktokLiveStatus(env).ok ? "מחובר ופעיל: כל בוקר ב-08:00 החבילה נשלחת לטיקטוק לבד." : "מחובר ל-Make, פרסום אוטומטי כבוי.") : "עדיין לא מחובר ל-Make.";
  const body = `
    <p><a href="/admin">← חזרה לניהול</a></p>
    ${note ? `<div class="card"><strong>${escapeHtml(note)}</strong></div>` : ""}
    <div class="card"><h2 style="margin-top:0">טיקטוק: חבילת תמונות להיום</h2>
      <p class="muted">שקפים אנכיים (1080x1920) מתוך מאמר או שירות אמיתיים מהאתר, בלי ניסוחים חדשים. מורידים את השקפים, מעלים בטיקטוק כקרוסלת תמונות ומדביקים את הכיתוב. בכל יום ב-08:00 החבילה נשלחת גם למייל.</p>
      <p><strong>סטטוס פרסום אוטומטי:</strong> ${escapeHtml(connected)}</p>
      <form method="POST" action="/admin/tiktok" style="display:flex;gap:.5rem;flex-wrap:wrap">
        <button type="submit" name="action" value="generate" class="btn">יצירת חבילה חדשה</button>
        <button type="submit" name="action" value="test" class="btn" style="background:#fff;color:#0A192F;border:1px solid #0A192F">שליחת בדיקה ל-Make</button>
        <button type="submit" name="action" value="send" class="btn" style="background:#D4AF37;color:#0A192F" onclick="return confirm('לשלוח את החבילה לטיקטוק עכשיו?')">שליחה לטיקטוק עכשיו</button>
      </form></div>
    ${p ? `<div class="card"><h3 style="margin-top:0">${escapeHtml(p.title)}</h3>
      <p class="muted">${escapeHtml(new Date(p.createdAt).toLocaleString("he-IL"))}</p>
      <div style="display:flex;gap:.5rem;overflow-x:auto;padding-bottom:.5rem">${p.images.map((u, i) => `<a href="${u}" download="tiktok-${i + 1}.png" target="_blank" rel="noopener"><img src="${u}" alt="שקף ${i + 1}" style="height:320px;border-radius:8px;border:1px solid #cbd5e1" /></a>`).join("")}</div>
      <label>כיתוב להעתקה</label><textarea readonly rows="8" style="width:100%;padding:.6rem;border:1px solid #cbd5e1;border-radius:8px">${escapeHtml(p.caption)}</textarea></div>` : `<div class="card"><p class="muted" style="margin:0">עדיין אין חבילה. לחצו על "יצירת חבילה חדשה".</p></div>`}`;
  return new Response(renderQuickApproveShellBase("טיקטוק - ניהול", body, "אספלט"), { headers: { ...HTML_HEADERS, "Cache-Control": "no-store" } });
}

async function handleAdminGmailPage(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const serviceType = new URL(request.url).searchParams.get("service") || "cv_polish";
  const label = serviceLabelFor(serviceType) ?? SERVICE_LABELS[0];
  const connectionId = await getGmailConnectionId(env.DB);
  if (!connectionId || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return new Response(
      renderAdminGmailInbox({ serviceType: label.serviceType, displayName: label.displayName, connected: false, messages: [] }),
      { headers: HTML_HEADERS },
    );
  }
  try {
    const vault = createGoogleTokenVault((version) => (version === 1 ? env.GOOGLE_TOKEN_KEY_V1 : undefined));
    const tokenSource = createD1AccessTokenSource(env.DB, vault, { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET });
    const restClient = new GoogleRestClient(fetch.bind(globalThis), tokenSource);
    const connectionRow = await env.DB.prepare(`SELECT account_email FROM google_connections WHERE id = ?`).bind(connectionId).first<{ account_email: string }>();
    const gmailProvider = new GoogleGmailProvider(connectionId, connectionRow?.account_email ?? "", restClient);
    const query = `label:"${label.displayName}"`;
    const found = await gmailProvider.listMessages(query, 8);
    const messages = (found.ok ? found.value ?? [] : []).map((m) => ({
      subject: m.subject ?? "",
      snippet: m.body.slice(0, 180),
      from: m.sender.address,
      timestamp: m.timestamp,
    }));
    return new Response(
      renderAdminGmailInbox({
        serviceType: label.serviceType,
        displayName: label.displayName,
        connected: true,
        accountEmail: connectionRow?.account_email,
        error: found.ok ? undefined : found.error?.message,
        messages,
      }),
      { headers: HTML_HEADERS },
    );
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    return new Response(
      renderAdminGmailInbox({ serviceType: label.serviceType, displayName: label.displayName, connected: true, error: message, messages: [] }),
      { headers: HTML_HEADERS },
    );
  }
}

// Phase 1 of the Gmail + Calendar CRM: the OAuth connect flow only. Nothing
// downstream (email classification/routing, calendar sync) is wired yet -
// that is explicitly deferred until this flow is confirmed working. See
// src/lib/google-operations/README.md for the provider library this
// composes, which shipped complete but entirely unwired (no route, no
// repository, no key management).
function googleOAuthConfig(env: Env, request: Request): GoogleOAuthConfig | null {
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return null;
  return {
    clientId: env.GOOGLE_CLIENT_ID,
    clientSecret: env.GOOGLE_CLIENT_SECRET,
    redirectUri: adminGoogleRedirectUri(request),
    scopes: [...GOOGLE_SCOPES.gmailOperational, ...GOOGLE_SCOPES.calendarOperational, "https://www.googleapis.com/auth/userinfo.email"],
  };
}

async function handleGoogleConnectStart(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;

  const config = googleOAuthConfig(env, request);
  if (!config) {
    return new Response("חסרים פרטי חיבור Google (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET) - יש להגדיר אותם כ-Secrets ב-Cloudflare תחילה.", { status: 503 });
  }
  if (!env.DB) return new Response("DB not configured", { status: 503 });

  const codeVerifier = generateSecureToken();
  const codeChallenge = await sha256Base64Url(codeVerifier);
  const stateNonce = generateSecureToken();
  const stateDigest = await sha256Hex(stateNonce);
  const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

  const stateRepo = createD1OAuthStateRepository(env.DB);
  await stateRepo.create({ digest: stateDigest, verifier: codeVerifier, redirectUri: config.redirectUri, expiresAt });

  const authorizeUrl = createAuthorizationUrl(
    { clientId: config.clientId, redirectUri: config.redirectUri, scopes: config.scopes },
    { state: stateNonce, codeChallenge, promptConsent: true },
  );
  return Response.redirect(authorizeUrl, 302);
}

// The callback is a cross-site redirect landing from accounts.google.com -
// the admin_session cookie (SameSite=Strict) is not guaranteed to be sent
// here, so this route is intentionally NOT gated on it. Its security instead
// rests on the one-time PKCE state token, which only /admin/google/connect
// (itself admin-gated) can mint - the standard OAuth model.
async function handleGoogleConnectCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const oauthError = url.searchParams.get("error");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");

  if (oauthError) {
    return new Response(`Google דחה את הבקשה: ${escapeHtml(oauthError)}`, { status: 400 });
  }
  if (!code || !state) {
    return new Response("תגובת Google חסרה code/state.", { status: 400 });
  }
  const config = googleOAuthConfig(env, request);
  if (!config) return new Response("חסרים פרטי חיבור Google.", { status: 503 });
  if (!env.DB) return new Response("DB not configured", { status: 503 });

  const stateDigest = await sha256Hex(state);
  const stateRepo = createD1OAuthStateRepository(env.DB);
  const consumed = await stateRepo.consume(stateDigest, new Date().toISOString());
  if (!consumed) {
    return new Response("קישור החיבור פג תוקף או כבר נוצל. יש להתחיל שוב מ-/admin/google/connect.", { status: 400 });
  }

  const tokenResult = await exchangeAuthorizationCode(
    fetch,
    { ...config, redirectUri: consumed.redirectUri },
    code,
    consumed.verifier,
  );
  if (!tokenResult.ok) {
    return new Response(`שגיאת Google OAuth: ${escapeHtml(tokenResult.error.message)}`, { status: 502 });
  }
  const tokens = tokenResult.value;

  let accountEmail = "unknown";
  try {
    const profileResponse = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { authorization: `Bearer ${tokens.accessToken}` },
    });
    const profile = (await profileResponse.json().catch(() => ({}))) as { email?: string };
    if (profile.email) accountEmail = profile.email;
  } catch {
    // Non-fatal - the connection still works without a known display email.
  }

  const KEY_VERSION = 1;
  const vault = createGoogleTokenVault((version) => (version === KEY_VERSION ? env.GOOGLE_TOKEN_KEY_V1 : undefined));
  const now = new Date().toISOString();

  const providers: Array<{ provider: "gmail" | "google-calendar"; scopes: readonly string[] }> = [
    { provider: "gmail", scopes: GOOGLE_SCOPES.gmailOperational },
    { provider: "google-calendar", scopes: GOOGLE_SCOPES.calendarOperational },
  ];

  for (const { provider, scopes } of providers) {
    const connectionId = crypto.randomUUID();
    const envelope = await vault.seal(connectionId, { accessToken: tokens.accessToken, refreshToken: tokens.refreshToken }, KEY_VERSION);
    await env.DB.prepare(
      `INSERT INTO google_connections (id, provider, account_email, status, granted_scopes_json, token_envelope_json, token_key_version, reauthorization_required, created_at, updated_at)
       VALUES (?, ?, ?, 'connected', ?, ?, ?, 0, ?, ?)`,
    )
      .bind(connectionId, provider, accountEmail, JSON.stringify(scopes), JSON.stringify(envelope), KEY_VERSION, now, now)
      .run();
  }

  const adminUrl = new URL("/admin", request.url).toString();
  return new Response(
    `<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><title>Google מחובר</title>
     <body style="font-family:sans-serif;max-width:520px;margin:4rem auto;text-align:center">
       <h1 style="color:#065f46">✓ Google מחובר בהצלחה</h1>
       <p>Gmail ו-Google Calendar חוברו לחשבון <strong>${escapeHtml(accountEmail)}</strong>.</p>
       <p style="color:#6b7280;font-size:0.9rem">שלב זה חיבר את ההרשאות בלבד. סיווג מיילים אוטומטי, ניתוב לפי שירות, וסנכרון יומן עדיין לא מחוברים לחשבון הזה - זה השלב הבא.</p>
       <a href="${adminUrl}">חזרה לאזור הניהול</a>
     </body></html>`,
    { headers: HTML_HEADERS },
  );
}

// Phase 2 (partial): one real, distinctly-colored Gmail label per service
// type (see service-labels.ts for the exact palette values, verified
// against Google's real API docs). Idempotent - safe to run again after
// adding a new service to SERVICE_LABELS, only creates what's missing and
// refreshes color on what already exists. Requires a connected Gmail
// account (GOOGLE_CLIENT_SECRET must be set and the OAuth flow completed)
// - this cannot be tested until that connection exists.
async function handleGoogleSetupServiceLabels(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) {
    return Response.json({ error: "GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET not configured." }, { status: 503 });
  }

  const connectionId = await getGmailConnectionId(env.DB);
  if (!connectionId) {
    return Response.json({ error: "אין חיבור Gmail פעיל. יש להתחבר קודם דרך /admin/google/connect." }, { status: 400 });
  }

  const vault = createGoogleTokenVault((version) => (version === 1 ? env.GOOGLE_TOKEN_KEY_V1 : undefined));
  const tokenSource = createD1AccessTokenSource(env.DB, vault, { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET });
  const restClient = new GoogleRestClient(fetch.bind(globalThis), tokenSource);

  const connectionRow = await env.DB.prepare(`SELECT account_email FROM google_connections WHERE id = ?`).bind(connectionId).first<{ account_email: string }>();
  const gmailProvider = new GoogleGmailProvider(connectionId, connectionRow?.account_email ?? "", restClient);

  const existingMappings = await listLabelMappings(env.DB, connectionId);
  const existingByInternalId = new Map(existingMappings.map((m) => [m.internal_label_id, m]));

  // A reconnect makes a new connection id with no mappings, while the labels already exist in
  // Gmail ("Label name exists or conflicts"): adopt those by name instead of creating them.
  const gmailLabels = await gmailProvider.listLabels();
  const gmailLabelIdByName = new Map((gmailLabels.ok ? gmailLabels.value ?? [] : []).map((l) => [l.name, l.id]));

  const results: Array<{ serviceType: string; status: string; error?: string }> = [];
  for (const label of SERVICE_LABELS) {
    const existing = existingByInternalId.get(label.serviceType);
    if (existing) {
      const colorResult = await gmailProvider.updateLabelColor(existing.gmail_label_id, label.color);
      results.push({ serviceType: label.serviceType, status: colorResult.ok ? "color_updated" : "color_update_failed", error: colorResult.error?.message });
      continue;
    }
    const adoptId = gmailLabelIdByName.get(label.displayName);
    if (adoptId) {
      await saveLabelMapping(env.DB, { connectionId, internalLabelId: label.serviceType, gmailLabelId: adoptId, gmailDisplayName: label.displayName });
      await gmailProvider.updateLabelColor(adoptId, label.color);
      results.push({ serviceType: label.serviceType, status: "linked_existing" });
      continue;
    }
    const created = await gmailProvider.createLabel(label.serviceType, label.displayName, label.color);
    if (created.ok && created.value) {
      await saveLabelMapping(env.DB, { connectionId, internalLabelId: label.serviceType, gmailLabelId: created.value.providerLabelId, gmailDisplayName: label.displayName });
      results.push({ serviceType: label.serviceType, status: "created" });
    } else {
      results.push({ serviceType: label.serviceType, status: "create_failed", error: created.error?.message });
    }
  }

  return Response.json({ ok: true, results });
}

// Applies this service's color-coded Gmail label to the admin notification
// email just sent via Resend, so every service's correspondence is
// actually visible/filterable in Gmail - not just decoratively created
// (found 2026-09-04: SERVICE_LABELS created real labels with real colors,
// but nothing ever called addLabel() on a real thread, so they sat
// unused). Best-effort by design: a missing OAuth connection, a missing
// label mapping, or a Gmail API hiccup here must never fail the actual
// service submission the customer is waiting on - only console.warn.
/**
 * Gmail labels for ops emails. Labeling right after sending used to fail
 * silently (the message is not in the inbox yet seconds after Resend accepts
 * it), so the request is queued and the every-minute cron applies it, with
 * retries and the last error kept for diagnosis.
 */
async function applyServiceGmailLabel(env: Env, serviceType: string, subject: string): Promise<void> {
  try {
    if (!env.DB) return;
    await ensureGmailLabelQueue(env.DB);
    await env.DB.prepare(`INSERT INTO gmail_label_queue (service_type, subject, created_at, attempts) VALUES (?, ?, ?, 0)`)
      .bind(serviceType, subject.slice(0, 300), new Date().toISOString()).run();
  } catch (e) {
    console.warn("[gmail-label] enqueue failed", serviceType, e);
  }
}

async function ensureGmailLabelQueue(db: D1Database): Promise<void> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS gmail_label_queue (
    id INTEGER PRIMARY KEY AUTOINCREMENT, service_type TEXT NOT NULL, subject TEXT NOT NULL,
    created_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, last_error TEXT, done_at TEXT)`).run();
}

/** Labels one ops email thread. Returns null on success, else why it could not. */
async function labelOpsEmailNow(env: Env, serviceType: string, subject: string): Promise<string | null> {
  if (!env.DB || !env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET) return "Google OAuth not configured";
  const connectionId = await getGmailConnectionId(env.DB);
  if (!connectionId) return "Gmail not connected (/admin/google/connect)";
  const vault = createGoogleTokenVault((version) => (version === 1 ? env.GOOGLE_TOKEN_KEY_V1 : undefined));
  const tokenSource = createD1AccessTokenSource(env.DB, vault, { clientId: env.GOOGLE_CLIENT_ID, clientSecret: env.GOOGLE_CLIENT_SECRET });
  const restClient = new GoogleRestClient(fetch.bind(globalThis), tokenSource);
  let mapping = await getLabelMapping(env.DB, connectionId, serviceType);
  if (!mapping) {
    // A label added to SERVICE_LABELS after the last "create / refresh labels" run: link the
    // Gmail label of that name, or create it, so a new service is labelled without an admin step.
    const def = serviceLabelFor(serviceType);
    if (!def) return `no label mapping for ${serviceType}`;
    const provider = new GoogleGmailProvider(connectionId, "", restClient);
    const existing = await provider.listLabels();
    let gmailLabelId = (existing.ok ? existing.value ?? [] : []).find((l) => l.name === def.displayName)?.id;
    if (!gmailLabelId) {
      const created = await provider.createLabel(def.serviceType, def.displayName, def.color);
      if (!created.ok || !created.value) return `create label: ${created.error?.message ?? "failed"}`.slice(0, 300);
      gmailLabelId = created.value.providerLabelId;
    }
    await saveLabelMapping(env.DB, { connectionId, internalLabelId: def.serviceType, gmailLabelId, gmailDisplayName: def.displayName });
    mapping = { internal_label_id: def.serviceType, gmail_label_id: gmailLabelId, gmail_display_name: def.displayName };
  }
  const url = new URL("https://gmail.googleapis.com/gmail/v1/users/me/messages");
  // Words only: emoji, "|" and brackets in an ops subject make Gmail's quoted subject search miss.
  const words = subject.replace(/[^\p{L}\p{N}\s]+/gu, " ").split(/\s+/).filter((w) => w.length >= 2);
  url.searchParams.set("q", `subject:(${words.join(" ")}) newer_than:2d`);
  url.searchParams.set("maxResults", "5");
  const list = await restClient.request<{ messages?: Array<{ id: string; threadId: string }> }>(connectionId, url.toString());
  if (!list.ok) return `search: ${list.error.code} ${list.error.message}`.slice(0, 300);
  const threads = [...new Set((list.value.messages ?? []).map((m) => m.threadId))];
  if (!threads.length) return "not in inbox yet";
  const gmailProvider = new GoogleGmailProvider(connectionId, "", restClient);
  for (const threadId of threads) {
    const r = await gmailProvider.addLabel(threadId, mapping.gmail_label_id);
    if (!r.ok) return `label: ${r.error?.code ?? "error"} ${r.error?.message ?? ""}`.slice(0, 300);
  }
  return null;
}

const GMAIL_LABEL_MAX_ATTEMPTS = 10;

/** Every minute: apply queued Gmail labels (a minute after sending, so the mail has landed). */
async function processGmailLabelQueue(env: Env): Promise<void> {
  if (!env.DB) return;
  await ensureGmailLabelQueue(env.DB);
  const cutoff = new Date(Date.now() - 60_000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT id, service_type, subject, attempts FROM gmail_label_queue
     WHERE done_at IS NULL AND attempts < ? AND created_at < ? ORDER BY id LIMIT 10`,
  ).bind(GMAIL_LABEL_MAX_ATTEMPTS, cutoff).all<{ id: number; service_type: string; subject: string; attempts: number }>();
  for (const row of results ?? []) {
    let error: string | null;
    try {
      error = await labelOpsEmailNow(env, row.service_type, row.subject);
    } catch (e) {
      error = String(e).slice(0, 300);
    }
    const now = new Date().toISOString();
    if (!error) {
      await env.DB.prepare(`UPDATE gmail_label_queue SET done_at = ?, attempts = attempts + 1, last_error = NULL WHERE id = ?`).bind(now, row.id).run();
      continue;
    }
    await env.DB.prepare(`UPDATE gmail_label_queue SET attempts = attempts + 1, last_error = ? WHERE id = ?`).bind(error, row.id).run();
    if (row.attempts + 1 >= GMAIL_LABEL_MAX_ATTEMPTS) {
      // One alert a day at most: only when this is the first give-up in 24h.
      const since = new Date(Date.now() - 24 * 3600_000).toISOString();
      const n = await env.DB.prepare(`SELECT count(*) AS n FROM gmail_label_queue WHERE done_at IS NULL AND attempts >= ? AND created_at > ?`)
        .bind(GMAIL_LABEL_MAX_ATTEMPTS, since).first<{ n: number }>();
      if ((n?.n ?? 0) <= 1) {
        await notifyOpsRecipients(env, {
          subject: "תיוג אוטומטי ב-Gmail לא עובד",
          html: `<div dir="rtl" style="font-family:sans-serif"><p>המערכת לא הצליחה לתייג מיילים תפעוליים בתוויות "אספלט/...".</p><p>הסיבה האחרונה: ${escapeHtml(error)}</p><p>אם הסיבה היא invalid_grant או token — יש לחבר מחדש את Gmail ב-<a href="https://al-haasfalt.com/admin/google/connect">/admin/google/connect</a>.</p></div>`,
        }).catch(() => null);
      }
    }
  }
}

/** Admin search: an AS- order number, a case id prefix, an email or a phone. */
/** The finished document page as a real PDF or Word file (src/lib/doc-render.ts). */
/**
 * Arabic for one delivered document, fragment by fragment. Each fragment is translated once and
 * kept with the request, so later views and the PDF/Word files reuse it.
 */
async function translatedSegments(env: Env, requestId: string, segments: string[], keep: string[] = []): Promise<Map<string, string>> {
  const db = env.DB!;
  await db.prepare(`CREATE TABLE IF NOT EXISTS doc_translations (
    request_id TEXT NOT NULL, seg_hash TEXT NOT NULL, source TEXT NOT NULL, ar TEXT NOT NULL, created_at TEXT NOT NULL,
    PRIMARY KEY (request_id, seg_hash))`).run();
  const hashOf = new Map<string, string>();
  for (const seg of segments) hashOf.set(seg, await sha256Hex(seg));
  const { results } = await db.prepare(`SELECT seg_hash, ar FROM doc_translations WHERE request_id = ?`).bind(requestId).all<{ seg_hash: string; ar: string }>();
  const cached = new Map((results ?? []).map((r) => [r.seg_hash, r.ar]));
  // The legal disclaimer has an approved Arabic wording: use it, not a machine translation.
  const map = new Map<string, string>([
    [`${LEGAL_DISCLAIMER_TITLE}:`, `${LEGAL_DISCLAIMER_TITLE_AR}:`],
    [LEGAL_DISCLAIMER_PARAGRAPHS.join(" ").replace(/\s+/g, " ").trim(), LEGAL_DISCLAIMER_PARAGRAPHS_AR.join(" ")],
  ]);
  // Names of the people and companies in the case stay exactly as the customer typed them.
  for (const name of keep) if (name) map.set(name.replace(/\s+/g, " ").trim(), name.replace(/\s+/g, " ").trim());
  const missing = segments.filter((seg) => {
    if (map.has(seg)) return false;
    const hit = cached.get(hashOf.get(seg)!);
    if (hit) map.set(seg, hit);
    return !hit;
  });
  await Promise.all(batchSegments(missing).map(async (batch) => {
    let items: string[] | null = null;
    for (let attempt = 0; attempt < 2 && !items; attempt++) {
      const reply = await generateText(env, "document_translation", { system: TRANSLATION_SYSTEM, prompt: translationPrompt(batch), json: true, maxTokens: 16000 });
      items = parseTranslationReply(reply.text, batch);
    }
    if (!items) throw new Error(`translation reply did not match the document (${batch.length} fragments)`);
    const now = new Date().toISOString();
    await db.batch(batch.map((src, i) => {
      map.set(src, items![i]);
      return db.prepare(`INSERT OR REPLACE INTO doc_translations (request_id, seg_hash, source, ar, created_at) VALUES (?, ?, ?, ?, ?)`)
        .bind(requestId, hashOf.get(src)!, src, items![i], now);
    }));
  }));
  return map;
}

/** The finished Hebrew document page in the customer's language (Arabic, or Hebrew then Arabic). */
async function localizeDeliveryResponse(res: Response, lang: DocumentLanguage, requestId: string, path: string, env: Env, ctx?: ExecutionContext, keepNames: string[] = []): Promise<Response> {
  const type = res.headers.get("Content-Type") ?? "";
  if (lang === "he" || res.status !== 200 || !type.includes("text/html") || !env.DB) return res;
  // The legal notice goes in before translating, so the Arabic copy carries it in Arabic.
  const html = withLegalNotice(await res.text(), path);
  let out: string;
  try {
    // A first opening translates the whole document, which can take a while: after a few seconds
    // the customer gets a short "being prepared" page that refreshes itself, and the work goes on.
    const work = translatedSegments(env, requestId, extractSegments(html), keepNames);
    const map = ctx ? await Promise.race([work, new Promise<null>((r) => setTimeout(() => r(null), 8000))]) : await work;
    if (!map) {
      ctx!.waitUntil(work.catch((e) => console.error("[doc-translate] background run failed", requestId, e)));
      return new Response(
        `<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="refresh" content="15"><meta name="robots" content="noindex"><title>المستند قيد التحضير</title></head><body style="font-family:'Noto Sans Arabic',Heebo,Arial,sans-serif;max-width:640px;margin:60px auto;padding:0 16px;text-align:center;color:#2E2118;background:#F3EBDD"><h1>المستند قيد التحضير باللغة العربية</h1><p>سيتم تحديث هذه الصفحة تلقائيًا خلال لحظات.</p><p lang="he" dir="rtl" style="color:#54453A">המסמך בערבית בהכנה. הדף יתרענן מעצמו בעוד רגע.</p></body></html>`,
        { status: 202, headers: HTML_HEADERS },
      );
    }
    // Marked as carrying its notice: translated, the Hebrew wording that withLegalNotice looks for is gone.
    out = localizeDocumentHtml(html, lang, map, cvFontCss(`${PUBLIC_SITE_ORIGIN}/fonts/cv`)).replace(/<\/body>/i, "<!-- ah-legal-notice --></body>");
  } catch (e) {
    console.error("[doc-translate] failed", requestId, e);
    const notice = `<div dir="rtl" style="margin:12px auto;max-width:820px;padding:12px 16px;border:1px solid #E8DFD2;border-radius:12px;background:#F7EFEA;color:#2E2118;font-family:Arial,sans-serif;font-weight:700"><p lang="ar" style="margin:0 0 4px">الترجمة إلى العربية غير متاحة في هذه اللحظة، لذلك يُعرض المستند بالعبرية. يُرجى تحديث الصفحة بعد دقيقة.</p><p style="margin:0">התרגום לערבית לא זמין כרגע, ולכן מוצג המסמך בעברית. נסו לרענן בעוד דקה.</p></div>`;
    out = /<body[^>]*>/i.test(html) ? html.replace(/<body([^>]*)>/i, `<body$1>${notice}`) : notice + html;
  }
  const headers = new Headers(res.headers);
  headers.delete("Content-Length");
  return new Response(out, { status: 200, headers });
}

async function renderDeliveryFile(res: Response, format: "pdf" | "docx", path: string, request: Request, env: Env, lang: DocumentLanguage = "he"): Promise<Response> {
  const type = res.headers.get("Content-Type") ?? "";
  if (res.status !== 200 || !type.includes("text/html")) return res; // still in review, or an error page
  const html = withLegalNotice(await res.text(), path);
  const blocks = htmlToBlocks(html);
  // Images marked for the files ("כל מסמך ומסמך": article image, signature block) are loaded here.
  for (const b of blocks) {
    const m = b.t === "img" ? b.src.match(/\/documents\/view\/([a-f0-9]{64})\/img\/(\d{1,2})$/) : null;
    if (b.t === "img" && m) b.data = (await docImageBytes(env, m[1], Number(m[2])))?.bytes;
  }
  const title = documentTitle(html);
  const token = path.split("/").pop() ?? "";
  const requestId = env.DB ? await resolveSecureLink(env.DB, token).catch(() => null) : null;
  const orderNo = requestId && env.DB ? await ensureOrderNo(env.DB, requestId) : null;
  const base = `${path.split("/").filter(Boolean)[0] ?? "document"}${orderNo ? `-${orderNo}` : ""}`;
  const headers = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  // X4 lock 2: legal deliveries carry the fixed notice in every file footer.
  const notice = isLegalDeliveryPath(path) ? LEGAL_SHIELD_FOOTER_NOTICE : undefined;
  if (format === "docx") {
    const bytes = await blocksToDocx(blocks, { title, orderNo, notice });
    return new Response(bytes as unknown as BodyInit, { headers: { ...headers, "Content-Type": "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Content-Disposition": `attachment; filename="${base}${lang === "he" ? "" : `-${lang}`}.docx"` } });
  }
  if (lang !== "he") {
    // Arabic letters must join; the built-in PDF writer cannot shape them, so the browser prints the page.
    const printed = await cvHtmlToPdf(env, notice ? withPrintFooter(html, notice) : html, false);
    if (printed) return new Response(printed as unknown as BodyInit, { headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${base}-${lang}.pdf"` } });
    return new Response("إنشاء ملف PDF غير متاح في هذه اللحظة، يمكن استخدام زر الطباعة. · הפקת PDF אינה זמינה כרגע. אפשר להשתמש בכפתור ההדפסה.", { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const fontUrl = (name: string) => new URL(`/fonts/${name}`, request.url).toString();
  const [regular, bold] = await Promise.all([env.ASSETS.fetch(fontUrl("LiberationSans-Regular.ttf")), env.ASSETS.fetch(fontUrl("LiberationSans-Bold.ttf"))]);
  if (!regular.ok || !bold.ok) return new Response("הפקת PDF אינה זמינה כרגע. אפשר להשתמש בכפתור ההדפסה.", { status: 503 });
  const bytes = await blocksToPdf(blocks, { title, orderNo, notice }, { regular: await regular.arrayBuffer(), bold: await bold.arrayBuffer() });
  return new Response(bytes as unknown as BodyInit, { headers: { ...headers, "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="${base}.pdf"` } });
}

/** The customer's personal order page link (reuses the request's secure token). */
async function orderPageUrl(env: Env, serviceRequestId: string): Promise<string | undefined> {
  if (!env.DB) return undefined;
  let token = await getPortalTokenForRequest(env.DB, serviceRequestId);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, serviceRequestId, token);
  }
  return `${PUBLIC_SITE_ORIGIN}/order/${token}`;
}

async function handleOrderPage(token: string, env: Env): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const id = await resolveSecureLink(env.DB, token);
  const sr = id ? await getServiceRequest(env.DB, id) : null;
  if (!sr) return new Response("קישור לא תקין.", { status: 404, headers: HTML_HEADERS });
  const orderNo = (await ensureOrderNo(env.DB, sr.id)) ?? sr.id.slice(0, 8).toUpperCase();
  const view = requestView(sr.service_type, sr.status, sr.delivered_at);
  const docPath = documentPathFor(sr.service_type, token);
  let pdfDownloadUrl: string | null | undefined;
  let docxDownloadUrl: string | null | undefined;
  let missingFormatsNote: string | null = null;
  if (sr.service_type === "cv_polish" || sr.service_type === "cv_executive") {
    if (clientMaySeeUpgradedCv(sr.status)) {
      const files = await listCvFiles(env.DB, sr.id);
      const hasDocx = files.some((f) => f.version_number >= 1 && f.mime_type.includes("wordprocessingml"));
      const hasPdf = files.some((f) => f.version_number >= 1 && f.mime_type === "application/pdf");
      pdfDownloadUrl = hasPdf ? `/cv-polish/portal/${encodeURIComponent(token)}/download?format=pdf` : null;
      docxDownloadUrl = hasDocx ? `/cv-polish/portal/${encodeURIComponent(token)}/download?format=docx` : null;
      if (!hasPdf || !hasDocx) {
        const missing = [!hasPdf ? "PDF" : "", !hasDocx ? "Word" : ""].filter(Boolean).join(" ו־");
        missingFormatsNote = `קובץ ${missing} חסר כרגע באחסון — נא לפנות לתמיכה עם מספר ההזמנה.`;
      }
    } else {
      pdfDownloadUrl = null;
      docxDownloadUrl = null;
    }
  }
  return new Response(renderOrderPage({
    orderNo,
    serviceName: view.service,
    statusLabel: view.label,
    createdAt: sr.created_at,
    access: accessState(sr.delivered_at),
    documentUrl: docPath,
    pdfDownloadUrl,
    docxDownloadUrl,
    missingFormatsNote,
    // 22.11.2026: production failed for good (the deferred job gave up and ops got the alert): say so instead of
    // "still being prepared" forever.
    productionStalled: !sr.delivered_at && (() => { try { return Boolean(JSON.parse(sr.payload_json || "{}").aiJobFailed); } catch { return false; } })(),
    footer: BUSINESS_FOOTER_TEXT,
    guideHtml: (() => { const g = guideFor(sr.service_type); return g ? submissionGuideHtml(g) : undefined; })(),
  }), { headers: { ...HTML_HEADERS, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

/** Daily: five days before access ends, remind the customer to download a copy. */
async function runAccessEndingReminders(env: Env): Promise<void> {
  if (!env.DB) return;
  const from = new Date(Date.now() - (ACCESS_REMINDER_DAY + 1) * 86400000).toISOString();
  const to = new Date(Date.now() - ACCESS_REMINDER_DAY * 86400000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT id, contact_name, contact_email FROM service_requests WHERE delivered_at >= ? AND delivered_at < ? AND contact_email <> '' LIMIT 100`,
  ).bind(from, to).all<{ id: string; contact_name: string; contact_email: string }>();
  for (const r of results ?? []) {
    const url = await orderPageUrl(env, r.id);
    const orderNo = await ensureOrderNo(env.DB, r.id);
    await sendEmail(env, {
      to: r.contact_email,
      subject: `תזכורת: הגישה למסמך בהזמנה ${orderNo ?? ""} נסגרת בעוד 5 ימים | על האספלט`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px"><p>שלום ${escapeHtml(r.contact_name)},</p>
        <p>המסמכים שלך פתוחים להורדה 30 יום מהמסירה. נשארו 5 ימים. כדאי להוריד עותק (PDF או Word) ולשמור אצלכם.</p>
        <p style="margin:20px 0"><a href="${url}" style="background:#1F5FBF;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:800">לאזור האישי והורדה</a></p></div>`,
    }).catch(() => null);
  }
}

/** Personal area sign-in by emailed one-time code (src/lib/account-code.ts). */
async function ensureAccountCodeTable(db: D1Database): Promise<void> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS account_codes (
    id INTEGER PRIMARY KEY AUTOINCREMENT, email TEXT NOT NULL, code_hash TEXT NOT NULL,
    created_at TEXT NOT NULL, expires_at TEXT NOT NULL, tries INTEGER NOT NULL DEFAULT 0, used_at TEXT)`).run();
}

async function handleAccountCodeRequest(request: Request, env: Env): Promise<Response> {
  if (!env.DB || !linkSigningKey(env)) return Response.json({ ok: false, error: "השירות לא זמין כרגע." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { email?: unknown };
  const email = normalizeEmail(body.email);
  if (!email) return Response.json({ ok: false, error: "כתבו כתובת מייל מלאה, למשל name@gmail.com" }, { status: 400 });
  await ensureAccountCodeTable(env.DB);
  const since = new Date(Date.now() - CODE_WINDOW_MS).toISOString();
  const recent = await env.DB.prepare(`SELECT count(*) AS n FROM account_codes WHERE email = ? AND created_at > ?`).bind(email, since).first<{ n: number }>();
  if ((recent?.n ?? 0) >= CODES_PER_WINDOW) {
    return Response.json({ ok: false, error: "נשלחו כבר כמה קודים. בדקו את המייל (גם בספאם), או נסו שוב בעוד רבע שעה." }, { status: 429 });
  }
  const code = generateCode();
  const now = new Date();
  // A fresh code ends any wrong-code lock for this email from this IP.
  await clearRateLimit(env.DB, `acct-verify-fail:${email}:${clientIp(request)}`);
  await env.DB.prepare(`INSERT INTO account_codes (email, code_hash, created_at, expires_at) VALUES (?, ?, ?, ?)`)
    .bind(email, await hashCode(linkSigningKey(env), email, code), now.toISOString(), new Date(now.getTime() + CODE_TTL_MS).toISOString()).run();
  await sendEmail(env, {
    to: email,
    subject: `קוד הכניסה שלך: ${code} | על האספלט`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:520px"><p>שלום,</p>
      <p>קוד הכניסה לאזור האישי:</p>
      <p style="font-size:32px;font-weight:900;letter-spacing:6px;margin:12px 0;color:#1a2a4a" dir="ltr">${code}</p>
      <p>הקוד תקף ל-10 דקות. אם לא ביקשתם קוד, אפשר להתעלם מהמייל.</p></div>`,
  }).catch(() => null);
  return Response.json({ ok: true });
}

async function handleAccountCodeVerify(request: Request, env: Env): Promise<Response> {
  if (!env.DB || !linkSigningKey(env)) return Response.json({ ok: false, error: "השירות לא זמין כרגע." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { email?: unknown; code?: unknown };
  const email = normalizeEmail(body.email);
  const code = String(body.code ?? "").replace(/\D/g, "");
  if (!email || code.length !== 6) return Response.json({ ok: false, error: "הקוד הוא 6 ספרות מהמייל." }, { status: 400 });
  await ensureAccountCodeTable(env.DB);
  // 10 wrong codes per email per day locks that email until the window passes.
  const failKey = `acct-verify-fail:${email}:${clientIp(request)}`;
  if (await peekRateLimit(env.DB, failKey, 10, 86400)) {
    return Response.json({ ok: false, error: "יותר מדי ניסיונות. נסו שוב מאוחר יותר." }, { status: 429 });
  }
  const row = await env.DB.prepare(
    `SELECT id, code_hash, tries FROM account_codes WHERE email = ? AND used_at IS NULL AND expires_at > ? ORDER BY id DESC LIMIT 1`,
  ).bind(email, new Date().toISOString()).first<{ id: number; code_hash: string; tries: number }>();
  if (!row || row.tries >= CODE_MAX_TRIES) {
    return Response.json({ ok: false, error: "הקוד פג או נוצל. בקשו קוד חדש." }, { status: 400 });
  }
  if (!constantTimeEqual(row.code_hash, await hashCode(linkSigningKey(env), email, code))) {
    await checkRateLimit(env.DB, failKey, 10, 86400);
    await env.DB.prepare(`UPDATE account_codes SET tries = tries + 1 WHERE id = ?`).bind(row.id).run();
    return Response.json({ ok: false, error: "הקוד לא נכון. בדקו שוב את 6 הספרות במייל." }, { status: 400 });
  }
  await env.DB.prepare(`UPDATE account_codes SET used_at = ? WHERE id = ?`).bind(new Date().toISOString(), row.id).run();
  const cookie = sessionCookieHeader(await sessionCookieValue(linkSigningKey(env), email));
  return new Response(JSON.stringify({ ok: true }), { headers: { "Content-Type": "application/json", "Set-Cookie": cookie, "Cache-Control": "no-store" } });
}

async function ensureFormDraftsTable(db: D1Database): Promise<void> {
  await db.prepare(`CREATE TABLE IF NOT EXISTS form_drafts (
    token TEXT PRIMARY KEY, email TEXT NOT NULL, path TEXT NOT NULL, storage_key TEXT NOT NULL,
    values_json TEXT NOT NULL, created_at TEXT NOT NULL, expires_at TEXT NOT NULL)`).run();
}

/** "Continue later": keeps a half-filled form for 14 days and emails a link that restores it. */
async function handleFormDraftSave(request: Request, env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ ok: false, error: "השירות לא זמין כרגע." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const email = normalizeEmail(body.email);
  if (!email) return Response.json({ ok: false, error: "כתבו כתובת מייל מלאה, למשל name@gmail.com" }, { status: 400 });
  const draft = cleanDraft(body);
  if (!draft) return Response.json({ ok: false, error: "עוד אין מה לשמור. מלאו לפחות שדה אחד ונסו שוב." }, { status: 400 });
  await ensureFormDraftsTable(env.DB);
  const now = new Date();
  await env.DB.prepare(`DELETE FROM form_drafts WHERE expires_at < ?`).bind(now.toISOString()).run();
  const recent = await env.DB.prepare(`SELECT count(*) AS n FROM form_drafts WHERE email = ? AND created_at > ?`)
    .bind(email, new Date(now.getTime() - 3600_000).toISOString()).first<{ n: number }>();
  if ((recent?.n ?? 0) >= DRAFTS_PER_HOUR) {
    return Response.json({ ok: false, error: "כבר נשלחו כמה קישורים בשעה האחרונה. בדקו את המייל (גם בספאם)." }, { status: 429 });
  }
  const token = draftToken();
  const expires = new Date(now.getTime() + DRAFT_TTL_MS);
  await env.DB.prepare(`INSERT INTO form_drafts (token, email, path, storage_key, values_json, created_at, expires_at) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    .bind(token, email, draft.path, draft.key, JSON.stringify(draft.values), now.toISOString(), expires.toISOString()).run();
  const link = `${PUBLIC_SITE_ORIGIN}${draft.path}?draft=${token}`;
  await sendEmail(env, {
    to: email,
    subject: "הקישור להמשך מילוי הטופס | על האספלט",
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:520px"><p>שלום,</p>
      <p>שמרנו את מה שמילאתם עד עכשיו. כדי להמשיך מאותה נקודה, מכל מכשיר:</p>
      <p style="margin:18px 0"><a href="${link}" style="background:#1a2a4a;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold;display:inline-block">להמשך מילוי הטופס</a></p>
      <p>הקישור תקף עד ${expires.toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" })}. אחר כך הטיוטה נמחקת. קבצים לא נשמרים, צריך לצרף אותם שוב.</p>
      <p>אם לא ביקשתם את הקישור, אפשר להתעלם מהמייל.</p></div>`,
  }).catch(() => null);
  return Response.json({ ok: true });
}

async function handleFormDraftLoad(token: string, env: Env): Promise<Response> {
  if (!env.DB || !isDraftToken(token)) return Response.json({ ok: false }, { status: 404 });
  await ensureFormDraftsTable(env.DB);
  const row = await env.DB.prepare(`SELECT path, storage_key, values_json FROM form_drafts WHERE token = ? AND expires_at > ?`)
    .bind(token, new Date().toISOString()).first<{ path: string; storage_key: string; values_json: string }>();
  if (!row) return Response.json({ ok: false, error: "הטיוטה פגה או נמחקה." }, { status: 404 });
  return new Response(JSON.stringify({ ok: true, path: row.path, key: row.storage_key, values: JSON.parse(row.values_json) }), {
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
}

// ---------------------------------------------------------------------------
// Job-tailored CV (cv_custom / cv_custom_bilingual). Before payment the page
// shows a free keyword match (no AI). After payment Claude structures and
// tailors the CV; any line carrying a fact that is not in the original is
// removed; the customer approves the before/after; only then are the files made.
// ---------------------------------------------------------------------------

const CV_CUSTOM_TEMPLATES = new Set<string>(CV_TEMPLATE_IDS);
const CV_CUSTOM_MAX_REVISIONS = 2;
const CV_PHOTO_MAX_BYTES = 400_000;

async function handleSubmitCvCustom(request: Request, env: Env): Promise<Response> {
  const ip = clientIp(request);
  if ((await checkRateLimit(env.DB, `cv-custom:${ip}`, 12, 60, () => isRateLimited(ip))).limited) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }
  if (!env.DB) return Response.json({ error: "השירות לא זמין כרגע." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const name = sanitizeHeaderField(body.name, 100);
  const email = sanitizeHeaderField(body.email, 150);
  const phone = sanitizeHeaderField(body.phone, 30);
  const cvText = typeof body.cvText === "string" ? body.cvText.replace(/\u0000/g, "").slice(0, 40000) : "";
  const jobAd = typeof body.jobAd === "string" ? body.jobAd.replace(/\u0000/g, "").slice(0, 12000) : "";
  const jobTitle = sanitizeHeaderField(body.jobTitle, 120);
  const company = sanitizeHeaderField(body.company, 120);
  const lang = body.lang === "en" || body.lang === "both" || body.lang === "ar" ? body.lang : "he";
  const template = CV_CUSTOM_TEMPLATES.has(String(body.template)) ? String(body.template) : "classic";
  // Density / font size picked in the full preview (whitelisted); the delivered PDFs use the same.
  const cvFit = normalizeCvFit(body.cvFit);
  if (!name || !email || !phone) return Response.json({ error: "חסרים שם, טלפון או מייל." }, { status: 400 });
  if (body.privacy !== true) return Response.json({ error: "צריך לאשר את מדיניות הפרטיות." }, { status: 400 });
  if (cvText.trim().length < 200) return Response.json({ error: "לא הצלחנו לקרוא מספיק טקסט מקורות החיים. נסו קובץ אחר, או הדביקו את הטקסט." }, { status: 400 });
  const mode = body.mode === "scratch" ? "scratch" : "file";
  if (jobAd.trim() && jobAd.trim().length < 80) return Response.json({ error: "הדביקו את כל טקסט המודעה (לפחות כמה שורות)." }, { status: 400 });

  // Photo: optional, already cropped square in the browser; kept in R2, deleted 30 days after delivery.
  let photoKey: string | undefined;
  if (typeof body.photo === "string" && body.photo) {
    const m = body.photo.match(/^data:image\/(jpeg|png);base64,([A-Za-z0-9+/=]+)$/);
    if (!m || body.photoConsent !== true) return Response.json({ error: "כדי לצרף תמונה צריך לאשר את השימוש בה." }, { status: 400 });
    const bytes = Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0));
    if (bytes.byteLength > CV_PHOTO_MAX_BYTES) return Response.json({ error: "התמונה גדולה מדי. נסו תמונה אחרת." }, { status: 400 });
    photoKey = `cvcustom/photo/${crypto.randomUUID()}.${m[1] === "png" ? "png" : "jpg"}`;
    await putCvFile(env.CV_FILES, photoKey, bytes.buffer as ArrayBuffer, `image/${m[1]}`);
  }

  const serviceType = lang === "both" ? "cv_custom_bilingual" : "cv_custom";
  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, { serviceType, contactName: name, contactEmail: email, contactPhone: phone, payload: {} });
  const portalToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, portalToken);
  await env.DB.prepare("UPDATE service_requests SET status = 'AWAITING_PAYMENT', payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify({
      cvText, jobAd, jobTitle, company, lang, template, photoKey, mode, cvFit,
      aiJob: { kind: "cv_custom", requirePaid: true, origin: new URL(request.url).origin, portalToken, customerId },
    }), new Date().toISOString(), serviceRequestId).run();
  await logEvent(env.DB, { requestId: serviceRequestId, customerId, serviceType, eventType: "REQUEST_CREATED", actorType: "client" });
  return Response.json({ ok: true, requestId: serviceRequestId, serviceId: serviceType, message: "הפרטים נקלטו. אחרי התשלום נתאים את קורות החיים ונשלח לך לאישור." });
}

async function cvJsonCall(env: Env, call: { system: string; prompt: string; attachments?: Array<{ mimeType: string; data: string; filename?: string }> }, lang: CvLang): Promise<CvData> {
  const res = await generateText(env, "cv_rewrite", { ...call, json: true, maxTokens: 24000 });
  let parsed: unknown;
  try { parsed = JSON.parse(unwrapJson(res.text)); } catch { throw new Error("cv_custom: model reply was not JSON"); }
  const cv = toCvData(parsed, lang);
  if (!cv) throw new Error("cv_custom: model reply had no CV content");
  return cv;
}

/** Was the bilingual price actually paid? Coupons/test payments without a PayPal row keep the requested option. */
async function cvCustomPaidBilingual(env: Env, serviceRequestId: string): Promise<boolean> {
  const row = await env.DB.prepare("SELECT raw_event_json FROM payments WHERE service_request_id = ? AND status = 'COMPLETED' ORDER BY created_at DESC LIMIT 1")
    .bind(serviceRequestId).first<{ raw_event_json: string | null }>();
  if (!row) return true;
  try {
    const order = JSON.parse(row.raw_event_json || "{}") as { customId?: string };
    return String(order.customId ?? "").startsWith("cv_custom_bilingual");
  } catch {
    return false;
  }
}

/** After payment (or after a correction): structure, tailor, strip inventions, then wait for the customer's approval. */
async function finishCvCustomJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<void> {
  if (!aiConfigured(env)) throw new Error("cv_custom: AI not configured");
  const lang: CvLang = /[A-Za-z]{3,}/.test(p.cvText ?? "") && !/[א-ת]/.test(p.cvText ?? "") ? "en" : "he";
  const base: CvData = p.cvBase ?? (await cvJsonCall(env, structurePrompt(p.cvText ?? ""), lang));
  // Contact details always from the order form.
  base.basics = { ...base.basics, name: base.basics.name || sr.contact_name, email: sr.contact_email || base.basics.email, phone: sr.contact_phone || base.basics.phone };
  const notes: string = p.customerNotes ?? "";
  const tailoredRaw = await cvJsonCall(env, tailorPrompt(base, p.jobAd ?? "", notes, p.jobTitle ?? ""), base.lang);
  const { cv: stripped, removed } = stripInventions(base, tailoredRaw, notes);
  // 22.11.2026: a job / education line / languages the customer gave and the tailoring dropped come back from
  // the customer's own data (no AI), so the CV shown for approval has everything they gave.
  const { cv: tailored, restored } = restoreCvOmissions(base, stripped);
  if (restored.length) console.warn("[cv_custom] restored after tailoring:", restored.length);
  tailored.targetJob = { title: p.jobTitle || parseJobAd(p.jobAd ?? "").title.slice(0, 120), company: p.company || undefined };
  const report = matchCvToJob(tailored, parseJobAd(p.jobAd ?? ""));
  let bilingual = p.lang === "both";
  if (bilingual && !(await cvCustomPaidBilingual(env, sr.id))) {
    bilingual = false;
    await notifyOpsRecipients(env, {
      subject: `קורות חיים מותאמים — הוזמנו שתי שפות אבל שולם מחיר של שפה אחת — ${sr.contact_name}`,
      html: `<div dir="rtl">ההזמנה תופק בעברית בלבד. אם צריך, אפשר להשלים ידנית.</div>`,
    });
  }
  await persistJobPayload(env, sr.id, { cvBase: base, cvTailored: tailored, report, removedLines: removed, bilingualConfirmed: bilingual, reviewReadyAt: new Date().toISOString() }, true,
    ["generationFailed", "generationFailedAt", "aiJobFailed", "customerFailureNoticeAt"]);
  await env.DB.prepare("UPDATE service_requests SET status = 'WAITING_FOR_CLIENT', updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), sr.id).run();
  const token = job.portalToken ?? (await getPortalTokenForRequest(env.DB, sr.id));
  const orderNo = await ensureOrderNo(env.DB, sr.id);
  const link = `${PUBLIC_SITE_ORIGIN}/cv-custom/view/${token}`;
  if (sr.contact_email) {
    await sendEmail(env, {
      to: sr.contact_email,
      subject: `קורות החיים המותאמים מוכנים לאישורך${orderNo ? ` — הזמנה ${orderNo}` : ""} | על האספלט`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px"><p>שלום ${escapeHtml(sr.contact_name)},</p>
<p>התאמנו את קורות החיים שלך למשרה. ההתאמה: <b>${report.score}%</b>.</p>
<p>לפני שנפיק את הקבצים, בדקו את השינויים ואשרו. אפשר גם לשלוח תיקון.</p>
<p style="margin:20px 0"><a href="${link}" style="background:#3F4A28;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:800">לבדיקה ואישור</a></p></div>`,
    }).catch(() => null);
  }
  await notifyOpsRecipients(env, {
    subject: `קורות חיים מותאמים — נשלח ללקוח לאישור — ${sr.contact_name}`,
    html: `<div dir="rtl">התאמה ${report.score}%. הוסרו ${removed.length} שורות עם פרט שלא במקור.<br><a href="${link}">דף האישור של הלקוח</a></div>`,
  });
}

/** Renders the approved CV to PDF (designed + ATS, per language) and Word, and stores them in R2. */
async function produceCvCustomFiles(env: Env, sr: ServiceRequestRow, p: Record<string, any>): Promise<Array<{ name: string; key: string; type: string }>> {
  const versions: CvData[] = [p.cvTailored];
  if ((p.lang === "ar" || p.lang === "en") && p.cvTailored.lang !== p.lang) {
    // Single-language order in another language than the source: the customer gets that language (same facts, checked against the original) instead of the source one.
    const tr = await cvJsonCall(env, p.lang === "ar" ? arabicPrompt(p.cvTailored) : englishPrompt(p.cvTailored), p.lang);
    const { cv } = stripInventions(p.cvBase, tr, p.customerNotes ?? "");
    cv.basics = { ...cv.basics, name: cv.basics.name || p.cvTailored.basics.name };
    cv.targetJob = p.cvTailored.targetJob;
    versions[0] = cv;
  }
  if (p.bilingualConfirmed && p.cvTailored.lang === "he") {
    const en = await cvJsonCall(env, englishPrompt(p.cvTailored), "en");
    const { cv } = stripInventions(p.cvBase, en, p.customerNotes ?? "");
    cv.basics = { ...cv.basics, name: cv.basics.name || p.cvTailored.basics.name };
    cv.targetJob = p.cvTailored.targetJob;
    versions.push(cv);
  }
  if (p.photoKey) {
    const obj = await getCvFile(env.CV_FILES, p.photoKey);
    if (obj) {
      const bytes = new Uint8Array(await obj.arrayBuffer());
      let bin = "";
      for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
      const b64 = btoa(bin);
      // Default: photo on the Hebrew version only; English CVs abroad usually go without.
      versions[0].photo = `data:${obj.httpMetadata?.contentType ?? "image/jpeg"};base64,${b64}`;
    }
  }
  const fontCss = cvFontCss(`${PUBLIC_SITE_ORIGIN}/fonts/cv`);
  const files: Array<{ name: string; key: string; type: string }> = [];
  const store = async (name: string, data: Uint8Array, type: string) => {
    const key = `cvcustom/${sr.id}/${name}`;
    await putCvFile(env.CV_FILES, key, data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) as ArrayBuffer, type);
    files.push({ name, key, type });
  };
  // 22.11.2026: every file is checked before the order is marked delivered (cv-deliverable-check.ts). A missing PDF
  // used to be skipped quietly (the customer got Word only while the email promised a PDF). Now a failure throws, and
  // handleCvCustomDecision answers "production failed, try again", keeps the order open and alerts ops; no email,
  // no second charge. Content first: contact details from the order, no placeholders, duplicates or impossible dates.
  for (const cv of versions) {
    const contentIssues = checkCvContent(cv, { email: sr.contact_email, phone: sr.contact_phone });
    if (contentIssues.length) throw new Error(`cv_custom: quality_check_failed (${cv.lang}): ${describeIssues(contentIssues)}`);
  }
  for (const cv of versions) {
    for (const variant of ["designed", "ats"] as const) {
      const html = renderCvHtml(cv, { template: (p.template ?? "classic") as CvTemplate, variant, fontCss, fit: normalizeCvFit(p.cvFit) });
      const maxPages = variant === "ats" ? 3 : 2;
      let pdf = await cvHtmlToPdf(env, html, variant === "designed");
      // One more try on a missing or broken PDF (Browser Rendering hiccup), then stop.
      if (checkCvPdf(pdf, maxPages).length) pdf = await cvHtmlToPdf(env, html, variant === "designed");
      const pdfIssues = checkCvPdf(pdf, maxPages);
      if (pdfIssues.length || !pdf) throw new Error(`cv_custom: quality_check_failed (${cv.lang}-${variant}.pdf): ${describeIssues(pdfIssues)}`);
      await store(`cv-${cv.lang}-${variant}.pdf`, pdf, "application/pdf");
    }
    const docx = await cvToDocx(cv);
    const docxIssues = await checkCvDocx(docx, cv, (b) => JSZip.loadAsync(b));
    if (docxIssues.length) throw new Error(`cv_custom: quality_check_failed (${cv.lang}.docx): ${describeIssues(docxIssues)}`);
    await store(`cv-${cv.lang}.docx`, docx, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
  }
  return files;
}

/** CV builder: three measurable rewrites of one achievement line. No D1, R2, payment or email. */
const achievementVariantsLog = new Map<string, number[]>();
async function handleCvAchievementVariants(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const now = Date.now();
  if (achievementVariantsLog.size > 1000) {
    for (const [key, times] of achievementVariantsLog) {
      if (!times.some((t) => now - t < 60_000)) achievementVariantsLog.delete(key);
    }
  }
  const recent = (achievementVariantsLog.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 6) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  achievementVariantsLog.set(ip, [...recent, now]);
  const raw = await request.text();
  if (new TextEncoder().encode(raw).length > 4096) return Response.json({ error: "הבקשה גדולה מדי." }, { status: 413 });
  let body: { text?: unknown; role?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  if (!body || typeof body !== "object") return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  const text = typeof body.text === "string" ? body.text.trim() : "";
  const role = typeof body.role === "string" ? body.role.trim().slice(0, 100) : undefined;
  if (text.length < 10 || text.length > ACHIEVEMENT_INPUT_MAX) {
    return Response.json({ error: `יש לכתוב הישג באורך של 10 עד ${ACHIEVEMENT_INPUT_MAX} תווים.` }, { status: 400 });
  }
  if (!env.ANTHROPIC_API_KEY || env.DOC_AI_FIXTURE) {
    return Response.json({ variants: sampleAchievementVariants(text), source: "sample" });
  }
  let fallbackErr: unknown = null;
  try {
    const { system, user } = buildAchievementPrompt({ text, role });
    const reply = await generateText(env, "cv_achievement_variants", { system, prompt: user, json: true, maxTokens: 2000 });
    const variants = parseAchievementVariants(reply.text, text);
    if (variants) return Response.json({ variants, source: "llm", aiFallbackUsed: false });
    fallbackErr = new Error("cv_achievement_variants: reply rejected by parser");
    console.error("cv achievement variants: reply rejected by the parser");
  } catch (err) {
    fallbackErr = err;
    console.error("cv achievement variants failed", err);
  }
  if (env.DB) {
    await logEvent(env.DB, {
      serviceType: "cv_achievement_variants",
      eventType: "AI_FALLBACK_USED",
      actorType: "system",
      metadata: { error: String(fallbackErr instanceof Error ? fallbackErr.message : fallbackErr).slice(0, 240) },
    }).catch(() => undefined);
  }
  await noteGeminiFailure(
    env,
    fallbackErr ?? new Error("cv_achievement_variants fallback"),
    "שדרוג שורת הישג (קו\"ח) — נפילה לתבנית דוגמה",
    (args) => notifyOpsRecipients(env, args),
  ).catch(() => undefined);
  return Response.json({ variants: sampleAchievementVariants(text), source: "sample", aiFallbackUsed: true });
}

/** Chromium in Cloudflare (Browser Run, free daily allowance). Returns null when unavailable; Word is always produced. */
/** Draft sheets before payment (small claim / defense) as a PDF file instead of the print dialog. */
const draftPdfLog = new Map<string, number[]>();
async function handleDraftPdf(request: Request, env: Env): Promise<Response> {
  const pdfIp = clientIp(request);
  const pdfHit = await checkRateLimit(env.DB, `draft-pdf:${pdfIp}`, 6, 60, () => {
    const now = Date.now();
    const recent = (draftPdfLog.get(pdfIp) ?? []).filter((t) => now - t < 60_000);
    draftPdfLog.set(pdfIp, [...recent, now]);
    return recent.length >= 6;
  });
  if (pdfHit.limited) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד דקה." }, { status: 429 });
  let body: { html?: unknown; title?: unknown; lang?: unknown; stylesheets?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const html = typeof body.html === "string" ? sanitizeDraftHtml(body.html) : "";
  if (html.replace(/<[^>]+>/g, "").trim().length < 20) return Response.json({ error: "אין עדיין מסמך להפקה." }, { status: 400 });
  const lang = parseDocumentLanguage(body.lang);
  const doc = draftPdfDocument({
    bodyHtml: html,
    title: typeof body.title === "string" ? body.title : "טיוטה",
    lang,
    stylesheets: safeStylesheets(body.stylesheets, PUBLIC_SITE_ORIGIN),
    fontCss: cvFontCss(`${PUBLIC_SITE_ORIGIN}/fonts/cv`),
    watermark: DRAFT_WATERMARK_TEXT,
  });
  const pdf = await cvHtmlToPdf(env, doc, false);
  if (!pdf) return Response.json({ error: "הפקת ה-PDF אינה זמינה כרגע. אפשר להשתמש בכפתור ההדפסה." }, { status: 503 });
  return new Response(pdf as unknown as BodyInit, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": 'attachment; filename="al-haasfalt-draft.pdf"', "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

/** For a mail attachment. In pieces: one big String.fromCharCode call overflows the stack. */
function bytesToBase64(bytes: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < bytes.length; i += 8192) bin += String.fromCharCode(...bytes.subarray(i, i + 8192));
  return btoa(bin);
}

async function cvHtmlToPdf(env: Env, html: string, waitForFit: boolean): Promise<Uint8Array | null> {
  if (!env.BROWSER) return null;
  try {
    const res = await env.BROWSER.quickAction("pdf", {
      html,
      gotoOptions: { waitUntil: "networkidle0", timeout: 30000 },
      // Designed pages shrink the type to fit one page after the fonts load; print only after that.
      ...(waitForFit ? { waitForSelector: { selector: "html[data-fit]", timeout: 10000 } } : {}),
      pdfOptions: { format: "a4", printBackground: true, preferCSSPageSize: true },
    });
    if (!res.ok) throw new Error(`browser ${res.status}`);
    return new Uint8Array(await res.arrayBuffer());
  } catch (e) {
    console.error("[cv_custom] PDF rendering failed", e);
    return null;
  }
}

async function handleCvCustomDecision(request: Request, env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ ok: false, error: "השירות לא זמין כרגע." }, { status: 503 });
  const body = (await request.json().catch(() => ({}))) as { token?: string; action?: string; notes?: string };
  const token = String(body.token ?? "");
  if (!/^[a-f0-9]{64}$/.test(token)) return Response.json({ ok: false, error: "קישור לא תקין." }, { status: 400 });
  const id = await resolveSecureLink(env.DB, token);
  const sr = id ? await getServiceRequest(env.DB, id) : null;
  if (!sr || !sr.service_type.startsWith("cv_custom")) return Response.json({ ok: false, error: "קישור לא תקין." }, { status: 404 });
  if (sr.status !== "WAITING_FOR_CLIENT") return Response.json({ ok: false, error: "ההזמנה כבר טופלה." }, { status: 409 });
  const p = JSON.parse(sr.payload_json || "{}") as Record<string, any>;
  const notes = typeof body.notes === "string" ? body.notes.replace(/[\u0000-\u0008]/g, "").slice(0, 3000).trim() : "";
  if (body.action === "revise") {
    const used = Number(p.revisionsUsed ?? 0);
    if (used >= CV_CUSTOM_MAX_REVISIONS) return Response.json({ ok: false, error: "נוצלו כל סבבי התיקון. אפשר לאשר, או לכתוב לנו." }, { status: 400 });
    if (!notes) return Response.json({ ok: false, error: "כתבו מה לתקן." }, { status: 400 });
    // Merged into the stored payload (not a stale copy of it), so concurrent writers keep their keys.
    await persistJobPayload(env, sr.id, {
      customerNotes: [p.customerNotes, notes].filter(Boolean).join("\n"), revisionsUsed: used + 1,
      aiJob: { kind: "cv_custom", requirePaid: true, origin: new URL(request.url).origin, portalToken: token },
    }, false);
    await env.DB.prepare("UPDATE service_requests SET status = 'PAID', updated_at = ? WHERE id = ?").bind(new Date().toISOString(), sr.id).run();
    return Response.json({ ok: true, message: "קיבלנו. מעדכנים — מייל יגיע תוך כמה דקות." });
  }
  if (body.action !== "approve") return Response.json({ ok: false, error: "פעולה לא מוכרת." }, { status: 400 });
  if (notes) {
    // A note at approval time: apply it with one more tailoring round instead of ignoring it.
    await persistJobPayload(env, sr.id, {
      customerNotes: [p.customerNotes, notes].filter(Boolean).join("\n"),
      aiJob: { kind: "cv_custom", requirePaid: true, origin: new URL(request.url).origin, portalToken: token },
    }, false);
    await env.DB.prepare("UPDATE service_requests SET status = 'PAID', updated_at = ? WHERE id = ?").bind(new Date().toISOString(), sr.id).run();
    return Response.json({ ok: true, message: "קיבלנו את ההערה. נעדכן ונשלח שוב לאישור." });
  }
  // Atomic: only one concurrent approve moves WAITING_FOR_CLIENT -> IN_PROGRESS (a double click must not produce the files twice).
  // The claim also stamps approveStartedAt; the stuck-order sweep keys on that marker, never on status + updated_at.
  const claimNow = new Date().toISOString();
  const claimApprove = await env.DB.prepare("UPDATE service_requests SET status = 'IN_PROGRESS', payload_json = json_set(COALESCE(payload_json, '{}'), '$.approveStartedAt', ?), updated_at = ? WHERE id = ? AND status = 'WAITING_FOR_CLIENT'")
    .bind(claimNow, claimNow, sr.id).run();
  if (claimApprove.meta && Number(claimApprove.meta.changes ?? 1) === 0) {
    return Response.json({ ok: false, error: "ההזמנה כבר טופלה." }, { status: 409 });
  }
  try {
    const files = await produceCvCustomFiles(env, sr, p);
    const now = new Date().toISOString();
    await persistJobPayload(env, sr.id, { cvCustomFiles: files, approvedAt: now }, false, ["approveStartedAt"]);
    await env.DB.prepare("UPDATE service_requests SET status = 'COMPLETED', delivered_at = ?, updated_at = ? WHERE id = ?")
      .bind(now, now, sr.id).run();
    const orderUrl = await orderPageUrl(env, sr.id);
    if (sr.contact_email) {
      await sendEmail(env, {
        to: sr.contact_email,
        subject: "קורות החיים שלך מוכנים להורדה | על האספלט",
        html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px"><p>שלום ${escapeHtml(sr.contact_name)},</p><p>הקבצים מוכנים: PDF מעוצב, גרסת ATS לאתרי משרות, וקובץ Word לעריכה.</p>
<p style="margin:20px 0"><a href="${PUBLIC_SITE_ORIGIN}/cv-custom/view/${token}" style="background:#3F4A28;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:800">להורדת הקבצים</a></p>
<p style="margin:16px 0;padding:12px 14px;background:#FFFBF4;border:1px solid #D7DDC8;border-radius:10px;font-size:14px;"><strong>השלב הבא (אופציונלי):</strong> רוצים להגיע לראיון חדים עם 9 שאלות ממוקדות למשרה והודעת וואטסאפ + מייל מוכנים למגייס? <a href="${PUBLIC_SITE_ORIGIN}/services/interview-pack/?token=${encodeURIComponent(token)}" style="color:#3F4A28;font-weight:800;">לתצוגה מקדימה של ערכת ההכנה (29 ₪ חד-פעמי) ←</a></p>
<p>הקבצים פתוחים להורדה 30 יום. כל ההזמנות שלך: <a href="${orderUrl ?? PUBLIC_SITE_ORIGIN + "/account/"}">האזור האישי</a></p></div>`,
      }).catch(() => null);
    }
    await notifyOpsRecipients(env, { subject: `קורות חיים מותאמים — אושר והופק — ${sr.contact_name}`, html: `<div dir="rtl">הופקו ${files.length} קבצים.</div>` });
    return Response.json({ ok: true, message: "הקבצים מוכנים." });
  } catch (e) {
    console.error("[cv_custom] production failed", e);
    await env.DB.prepare("UPDATE service_requests SET status = 'WAITING_FOR_CLIENT', payload_json = json_remove(COALESCE(payload_json, '{}'), '$.approveStartedAt'), updated_at = ? WHERE id = ?").bind(new Date().toISOString(), sr.id).run();
    await notifyOpsRecipients(env, { subject: `⚠️ קורות חיים מותאמים — הפקת הקבצים נכשלה — ${sr.contact_name}`, html: `<div dir="rtl">${escapeHtml(String(e).slice(0, 300))}</div>` });
    return Response.json({ ok: false, error: "הפקת הקבצים נכשלה. קיבלנו התראה ונטפל. אפשר לנסות שוב בעוד כמה דקות." }, { status: 500 });
  }
}

const CV_FILE_LABELS: Record<string, [string, string]> = {
  "cv-he-designed.pdf": ["קורות חיים מעוצבים — PDF", "לשליחה לאדם"],
  "cv-he-ats.pdf": ["גרסת ATS — PDF", "לאתרי משרות"],
  "cv-he.docx": ["קורות חיים — Word", "לעריכה"],
  "cv-en-designed.pdf": ["CV in English — PDF", "designed"],
  "cv-en-ats.pdf": ["CV in English — ATS PDF", "for job sites"],
  "cv-en.docx": ["CV in English — Word", "editable"],
  "cv-ar-designed.pdf": ["קורות חיים בערבית מעוצבים — PDF", "לשליחה לאדם"],
  "cv-ar-ats.pdf": ["קורות חיים בערבית, גרסת ATS — PDF", "לאתרי משרות"],
  "cv-ar.docx": ["קורות חיים בערבית — Word", "לעריכה"],
};

async function handleCvCustomView(token: string, env: Env): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const id = await resolveSecureLink(env.DB, token);
  const sr = id ? await getServiceRequest(env.DB, id) : null;
  if (!sr || !sr.service_type.startsWith("cv_custom")) return new Response("קישור לא תקין.", { status: 404, headers: HTML_HEADERS });
  const orderNo = (await ensureOrderNo(env.DB, sr.id)) ?? sr.id.slice(0, 8).toUpperCase();
  const p = JSON.parse(sr.payload_json || "{}") as Record<string, any>;
  const headers = { ...HTML_HEADERS, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" };
  if (sr.status === "COMPLETED" && Array.isArray(p.cvCustomFiles)) {
    const access = accessState(sr.delivered_at);
    const files = (p.cvCustomFiles as Array<{ name: string }>).map((f) => ({ name: f.name, label: CV_FILE_LABELS[f.name]?.[0] ?? f.name, hint: CV_FILE_LABELS[f.name]?.[1] ?? "" }));
    return new Response(renderCvCustomDelivered({ orderNo, token, files, open: access.open, daysLeft: access.daysLeft }), { headers });
  }
  if (sr.status === "WAITING_FOR_CLIENT" && p.cvTailored && p.cvBase) {
    return new Response(renderCvCustomReview({
      token, orderNo, jobTitle: p.cvTailored.targetJob?.title ?? "", report: p.report, before: p.cvBase, after: p.cvTailored,
      englishIncluded: Boolean(p.bilingualConfirmed), removedCount: (p.removedLines ?? []).length,
      revisionsLeft: CV_CUSTOM_MAX_REVISIONS - Number(p.revisionsUsed ?? 0),
    }), { headers });
  }
  const text = sr.status === "AWAITING_PAYMENT" || sr.status === "NEW" ? "ההזמנה ממתינה לתשלום."
    : p.generationFailed ? CV_CUSTOM_FAILURE_VIEW_TEXT
    : sr.status === "IN_PROGRESS" ? "מפיקים את הקבצים. זה לוקח עד דקה."
      : "מתאימים את קורות החיים למשרה. זה לוקח כמה דקות, ונשלח מייל כשמוכן לאישורך.";
  return new Response(renderCvCustomWaiting(orderNo, text), { headers });
}

async function handleCvCustomFile(token: string, name: string, env: Env): Promise<Response> {
  // The file must be one of the order's own stored files (not a fixed label list), so every language the order produced downloads.
  if (!env.DB) return new Response("לא נמצא.", { status: 404 });
  const id = await resolveSecureLink(env.DB, token);
  const sr = id ? await getServiceRequest(env.DB, id) : null;
  if (!sr || sr.status !== "COMPLETED" || !accessState(sr.delivered_at).open) return new Response("הקובץ לא זמין.", { status: 404 });
  const p = JSON.parse(sr.payload_json || "{}") as Record<string, any>;
  const f = (p.cvCustomFiles as Array<{ name: string; key: string; type: string }> | undefined)?.find((x) => x.name === name);
  const obj = f ? await getCvFile(env.CV_FILES, f.key) : null;
  if (!f || !obj) return new Response("הקובץ לא נמצא.", { status: 404 });
  const orderNo = await ensureOrderNo(env.DB, sr.id);
  const base = name.replace(/^cv-/, `cv-${orderNo ?? "order"}-`);
  return new Response(obj.body, { headers: { "Content-Type": f.type, "Content-Disposition": `attachment; filename="${base}"`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

async function handleAdminFind(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const q = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 80);
  if (!q || !env.DB) return Response.redirect(new URL("/admin", request.url).toString(), 302);
  const upper = q.toUpperCase();
  const digits = q.replace(/\D/g, "");
  const { results } = await env.DB.prepare(
    `SELECT id, order_no, service_type, status, contact_name, contact_email, contact_phone, created_at FROM service_requests
     WHERE order_no = ? OR order_no = ? OR id LIKE ? OR contact_email = ? COLLATE NOCASE OR (? <> '' AND replace(replace(contact_phone,'-',''),' ','') LIKE ?)
     ORDER BY created_at DESC LIMIT 30`,
  ).bind(upper, `AS-${digits}`, `${q.toLowerCase()}%`, q, digits, `%${digits.slice(-9)}%`).all<Record<string, string>>();
  const rows = results ?? [];
  if (rows.length === 1) return Response.redirect(new URL(`/admin/requests/${rows[0].id}`, request.url).toString(), 302);
  const list = rows.map((r) => `<tr><td><a href="/admin/requests/${escapeHtml(r.id)}">${escapeHtml(r.order_no || r.id.slice(0, 8))}</a></td><td>${escapeHtml(r.contact_name)}</td><td>${escapeHtml(r.service_type)}</td><td>${escapeHtml(r.status)}</td><td>${escapeHtml(new Date(r.created_at).toLocaleDateString("he-IL"))}</td></tr>`).join("");
  return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>חיפוש הזמנה</title></head>
    <body style="font-family:sans-serif;max-width:900px;margin:24px auto;padding:0 16px"><p><a href="/admin">← חזרה</a></p><h2>תוצאות עבור "${escapeHtml(q)}"</h2>
    ${rows.length ? `<table style="width:100%;border-collapse:collapse" border="1" cellpadding="6"><tr><th>הזמנה</th><th>שם</th><th>שירות</th><th>סטטוס</th><th>תאריך</th></tr>${list}</table>` : "<p>לא נמצא.</p>"}</body></html>`, { headers: HTML_HEADERS });
}

/** Drop-off report: per service, how many sessions viewed, started, reached each wizard step, and paid (last 30 days). */
async function handleAdminFlow(request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("אין מסד נתונים.", { status: 503 });
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT service, event_type, CASE WHEN event_type = 'FORM_STEP' THEN path END AS step_path, COUNT(DISTINCT session_id) AS n
     FROM marketing_events
     WHERE created_at > ? AND service IS NOT NULL AND event_type IN ('SERVICE_VIEW','FORM_STARTED','FORM_STEP','PAID')
     GROUP BY service, event_type, step_path`,
  ).bind(since).all<{ service: string; event_type: string; step_path: string | null; n: number }>();
  const by = new Map<string, { view: number; started: number; paid: number; steps: Map<number, number> }>();
  let maxStep = 1;
  for (const r of results ?? []) {
    const row = by.get(r.service) ?? { view: 0, started: 0, paid: 0, steps: new Map<number, number>() };
    if (r.event_type === "SERVICE_VIEW") row.view = r.n;
    else if (r.event_type === "FORM_STARTED") row.started = r.n;
    else if (r.event_type === "PAID") row.paid = r.n;
    else {
      const step = Number(r.step_path?.match(/#step-(\d+)$/)?.[1] ?? 0);
      if (step >= 2 && step <= 20) {
        row.steps.set(step, (row.steps.get(step) ?? 0) + r.n);
        maxStep = Math.max(maxStep, step);
      }
    }
    by.set(r.service, row);
  }
  const stepCols = Array.from({ length: Math.max(0, maxStep - 1) }, (_, i) => i + 2);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");
  const rows = [...by.entries()].sort((a, b) => b[1].view - a[1].view).map(([service, r]) =>
    `<tr><td>${escapeHtml(service)}</td><td>${r.view}</td><td>${r.started} (${pct(r.started, r.view)})</td>${stepCols.map((s) => `<td>${r.steps.get(s) ?? ""}</td>`).join("")}<td><b>${r.paid}</b></td><td><b>${pct(r.paid, r.started)}</b></td></tr>`).join("");
  return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>איפה לקוחות נוטשים</title></head>
    <body style="font-family:sans-serif;max-width:1100px;margin:24px auto;padding:0 16px"><p><a href="/admin">← חזרה</a></p>
    <h2>איפה לקוחות נוטשים — 30 הימים האחרונים</h2>
    <p style="color:#475569">ספירה של ביקורים (session) אנונימיים, בלי שם, מייל או טלפון. "שלב N" נמדד רק בשירותים עם אשף שלבים. אחוז ההשלמה = שילמו מתוך התחילו למלא.</p>
    ${rows ? `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse" border="1" cellpadding="6"><tr><th>שירות</th><th>צפו</th><th>התחילו למלא</th>${stepCols.map((s) => `<th>הגיעו לשלב ${s}</th>`).join("")}<th>שילמו</th><th>השלמה</th></tr>${rows}</table></div>` : "<p>עוד אין נתונים.</p>"}
    </body></html>`, { headers: HTML_HEADERS });
}

async function handleAdminRequestDetail(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const serviceRequest = await getServiceRequest(env.DB, id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });

  // before_sign is a distinct product (employer/role/compensation intake +
  // document review workspace, not a cv_polish-style file-revision flow) -
  // branches to its own renderer rather than overloading
  // renderAdminRequestDetail with unrelated fields. See before-sign-html.ts.
  if (serviceRequest.service_type === "before_sign") {
    const bsRequest = await getBeforeSignRequestByServiceRequestId(env.DB, id);
    if (!bsRequest) return new Response("לא נמצא.", { status: 404 });
    const [documents, reviewItems, report] = await Promise.all([
      listBeforeSignDocuments(env.DB, bsRequest.id),
      listReviewItems(env.DB, bsRequest.id),
      getReport(env.DB, bsRequest.id),
    ]);
    let reportUrl: string | null = null;
    if (report?.status === "PUBLISHED") {
      const token = await getPortalTokenForRequest(env.DB, id);
      if (token) reportUrl = new URL(`/before-you-sign/report/${token}`, request.url).toString();
    }
    return new Response(
      renderBeforeSignRequestDetail({ serviceRequest, request: bsRequest, documents, reviewItems, report, reportUrl }),
      { headers: HTML_HEADERS },
    );
  }

  // candidate_screening similarly has its own dedicated workspace (video
  // review, comparative assessment, admin-approval-gated publish) - redirect
  // to it rather than rendering the generic file-revision view, which has
  // nothing to show for this service type.
  if (serviceRequest.service_type === "candidate_screening") {
    const screeningRequest = await getScreeningRequestByServiceRequestId(env.DB, id);
    if (screeningRequest) {
      return Response.redirect(new URL(`/admin/screening/${screeningRequest.id}`, request.url).toString(), 302);
    }
  }

  if (serviceRequest.service_type === "contract_generation") {
    const contractRequest = await getContractGenerationByServiceRequestId(env.DB, id);
    if (contractRequest) {
      return Response.redirect(new URL(`/admin/contract-generation/${contractRequest.id}`, request.url).toString(), 302);
    }
  }

  if (serviceRequest.service_type === "right_timing") {
    const rightTimingRequest = await getRightTimingByServiceRequestId(env.DB, id);
    if (rightTimingRequest) {
      return Response.redirect(new URL(`/admin/right-timing/${rightTimingRequest.id}`, request.url).toString(), 302);
    }
  }

  const files = await listCvFiles(env.DB, id);
  const followUps = await listFollowUps(env.DB, id);
  const events = await listEventsForRequest(env.DB, id);
  const APPROVE_GATED_TYPES: Record<string, string> = {
    goready: "approve-goready",
    employer_claim: "approve-goready",
    driver_shield: "approve-driver-shield",
    small_claim_filing: "approve-small-claim-filing",
    statement_of_defense: "approve-statement-of-defense",
    worsened_terms: "approve-legal-demand",
    deposit_recovery: "approve-legal-demand",
    deal_cancellation: "approve-legal-demand",
  };
  let approveHtml = "";
  if (serviceRequest.service_type in APPROVE_GATED_TYPES) {
    const approveRoute = APPROVE_GATED_TYPES[serviceRequest.service_type];
    if (serviceRequest.status === "PAID") {
      approveHtml = `<div class="card"><form method="POST" action="/admin/requests/${id}/${approveRoute}"><button type="submit" class="btn-primary">אשר ושלח ללקוח</button></form></div>`;
    } else if (serviceRequest.status === "COMPLETED") {
      approveHtml = `<div class="card"><p class="muted">אושר ונשלח ללקוח.</p></div>`;
    } else {
      approveHtml = `<div class="card"><p class="muted">ממתין לתשלום מהלקוח — לא ניתן לאשר לפני כן.</p></div>`;
    }
  }
  // Evidence for the demand-letter services: listed as numbered exhibits, with
  // recordings playable in place rather than only downloadable.
  let legalEvidenceHtml = "";
  if (env.DB && (serviceRequest.service_type === "worsened_terms" || serviceRequest.service_type === "deposit_recovery" || serviceRequest.service_type === "deal_cancellation")) {
    try {
      const legalCase = await getLegalCaseByServiceRequestId(env.DB, id);
      if (legalCase) {
        const evidence = await listLegalEvidence(env.DB, legalCase.id);
        const rows = evidence
          .map((ev) => {
            const href = `/admin/evidence/${encodeURI(ev.storage_key)}`;
            const player = ev.mime_type.startsWith("audio/")
              ? `<audio controls preload="none" src="${escapeHtml(href)}" style="max-width:260px"></audio>`
              : ev.mime_type.startsWith("image/")
                ? `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer"><img src="${escapeHtml(href)}" alt="" style="max-height:80px;border-radius:6px"></a>`
                : `<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer">פתיחה</a>`;
            return `<tr><td>נספח ${ev.exhibit_number}</td><td>${escapeHtml(ev.original_filename)}</td><td>${escapeHtml(ev.note_he ?? "")}</td><td>${player}</td></tr>`;
          })
          .join("");
        legalEvidenceHtml = `<div class="card">
          <h2>תיק ${escapeHtml(legalCase.case_number)} — ראיות</h2>
          <p class="muted">נגד ${escapeHtml(legalCase.addressee_name)}${legalCase.amount_ils ? ` · ${legalCase.amount_ils} ₪` : ""} · ${legalCase.response_days} ימים למענה${legalCase.letter_sent_at ? ` · המכתב נשלח ללקוח ב-${escapeHtml(legalCase.letter_sent_at.slice(0, 16).replace("T", " "))}` : ""}</p>
          ${rows ? `<table><thead><tr><th>סימון</th><th>קובץ</th><th>הערת הלקוח</th><th>צפייה / האזנה</th></tr></thead><tbody>${rows}</tbody></table>` : `<p class="muted">לא הועלו ראיות.</p>`}
          <p class="muted" style="margin-top:0.6rem">תיאור הלקוח:<br>${escapeHtml(legalCase.client_account).replace(/\n/g, "<br>")}</p>
        </div>`;
      }
    } catch (e) {
      console.warn("[admin] legal evidence failed", e);
    }
  }
  let matchPairsHtml = "";
  if (serviceRequest.service_type === "match_candidate" || serviceRequest.service_type === "match_employer") {
    const pairs = await listMatchPairsForServiceRequest(env.DB, id);
    if (pairs.length) {
      matchPairsHtml = `<div class="card"><h2>הצלבות MATCH</h2><table><thead><tr><th>ציון</th><th>דרגה</th><th>אזור מועמד</th><th>אזור משרה</th><th>תפקיד</th></tr></thead><tbody>${pairs
        .map(
          (p) =>
            `<tr><td>${p.score}</td><td>${escapeHtml(p.grade)}</td><td>${escapeHtml(p.agent_region ?? "")}</td><td>${escapeHtml(p.job_region ?? "")}</td><td>${escapeHtml(p.role_title ?? "")}</td></tr>`,
        )
        .join("")}</tbody></table><p class="muted">פרטי קשר לא משותפים אוטומטית — רק עודד מחבר.</p></div>`;
    }
  }
  return new Response(
    renderAdminRequestDetail({ serviceRequest, files, followUps, events, extraHtml: approveHtml + legalEvidenceHtml + matchPairsHtml }),
    { headers: HTML_HEADERS },
  );
}

async function handleAdminMarkDelivered(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const serviceRequest = await getServiceRequest(env.DB, id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });
  await markServiceRequestDelivered(env.DB, id);
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "mark_delivered" },
  });
  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

/**
 * Re-sends the client their existing secure portal link, for the ordinary case
 * where the first delivery email was lost, deleted or went to spam. It does not
 * generate a new document or a new version: the portal token is reused if one
 * exists, so any link the client already has keeps working.
 */
async function handleAdminResendDocument(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const serviceRequest = await getServiceRequest(env.DB, id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });

  const files = await listCvFiles(env.DB, id);
  const followUps = await listFollowUps(env.DB, id);
  const hasDeliverable = files.some((f) => f.uploaded_by === "admin");
  if (!hasDeliverable) {
    return new Response(
      renderAdminRequestDetail({
        serviceRequest,
        files,
        followUps,
        errorMessage: "אין עוד מסמך מוכן לשליחה — יש להעלות גרסה לפני שליחה חוזרת.",
      }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  let portalToken = await getPortalTokenForRequest(env.DB, id);
  if (!portalToken) {
    portalToken = generateSecureToken();
    await insertSecureLink(env.DB, id, portalToken);
  }
  const portalUrl = new URL(`/cv-polish/portal/${portalToken}`, request.url).toString();
  const emailSubject = "שליחה חוזרת: המסמך שלך מ'על האספלט' מוכן לצפייה";
  const emailResult = await sendEmail(env, {
    to: serviceRequest.contact_email,
    subject: emailSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <h2>שלום ${escapeHtml(serviceRequest.contact_name)},</h2>
      <p>שולחים שוב את הקישור למסמך שלך, למקרה שהמייל הקודם לא הגיע.</p>
      <p><a href="${portalUrl}" style="display:inline-block; background:#f97316; color:white; padding:10px 20px; text-decoration:none; border-radius:8px; font-weight:bold;">לצפייה ולהורדת המסמך</a></p>
    </div>`,
  });
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "admin",
    metadata: emailResult.ok
      ? { to: serviceRequest.contact_email, subject: emailSubject, resendId: emailResult.id, action: "resend_document" }
      : { to: serviceRequest.contact_email, subject: emailSubject, error: emailResult.error, action: "resend_document" },
  });

  if (!emailResult.ok) {
    return new Response(
      renderAdminRequestDetail({
        serviceRequest,
        files,
        followUps,
        errorMessage: "שליחת המסמך נכשלה. אפשר לנסות שוב.",
      }),
      { status: 502, headers: HTML_HEADERS },
    );
  }
  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

/** Manual/admin-triggered send only - no scheduler exists yet (see the separately-proposed Cron Trigger design). */
async function handleAdminSendFollowUp(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const serviceRequest = await getServiceRequest(env.DB, id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });

  const existing = await listFollowUps(env.DB, id);
  if (!serviceRequest.delivered_at || existing.length >= MAX_FOLLOW_UPS) {
    const files = await listCvFiles(env.DB, id);
    return new Response(
      renderAdminRequestDetail({ serviceRequest, files, followUps: existing, errorMessage: "לא ניתן לשלוח מעקב כרגע." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  const token = generateSecureToken();
  const isInterviewPrep = serviceRequest.service_type === "interview_prep";
  const followUpUrl = new URL(`/follow-up/${token}`, request.url).toString();
  const subject = isInterviewPrep ? "על האספלט - איך היה הראיון?" : "על האספלט - איך מתקדם אצלך?";

  // Send BEFORE persisting the follow_ups row (reversed from the original
  // order) so a failed send never leaves a row falsely claiming a follow-up
  // slot was used - createFollowUp() only runs once we know the email
  // actually went out. See the Phase 1A audit's idempotency findings for why
  // this ordering matters (MAX_FOLLOW_UPS is a hard cap on real attempts).
  const emailResult = await sendEmail(env, {
    to: serviceRequest.contact_email,
    subject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <p>שלום ${escapeHtml(serviceRequest.contact_name)},</p>
      <p>${isInterviewPrep ? "רציתי לבדוק איך היה הראיון." : "רציתי לבדוק איך מתקדם אצלך עם קורות החיים."}</p>
      <p><a href="${followUpUrl}">לחצו כאן לעדכן אותי</a></p>
    </div>`,
  });

  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "admin",
    metadata: emailResult.ok
      ? { to: serviceRequest.contact_email, subject, resendId: emailResult.id }
      : { to: serviceRequest.contact_email, subject, error: emailResult.error },
  });

  if (!emailResult.ok) {
    const files = await listCvFiles(env.DB, id);
    return new Response(
      renderAdminRequestDetail({
        serviceRequest,
        files,
        followUps: existing,
        errorMessage: "שליחת המעקב נכשלה - לא נוצרה רשומת מעקב. אפשר לנסות שוב.",
      }),
      { status: 502, headers: HTML_HEADERS },
    );
  }

  await createFollowUp(env.DB, { serviceRequestId: id, token, scheduledFor: new Date().toISOString() });
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "send_follow_up" },
  });

  const updatedFollowUps = await listFollowUps(env.DB, id);
  const files = await listCvFiles(env.DB, id);
  return new Response(
    renderAdminRequestDetail({ serviceRequest, files, followUps: updatedFollowUps, successMessage: "המעקב נשלח." }),
    { headers: HTML_HEADERS },
  );
}

async function handleFollowUpPage(token: string, env: Env): Promise<Response> {
  const followUp = await resolveFollowUpToken(env.DB, token);
  if (!followUp) return new Response("קישור לא תקין.", { status: 404 });
  const serviceRequest = await getServiceRequest(env.DB, followUp.service_request_id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });
  return new Response(renderFollowUpResponsePage({ serviceRequest, followUp }), { headers: HTML_HEADERS });
}

async function handleFollowUpRespond(token: string, request: Request, env: Env): Promise<Response> {
  const followUp = await resolveFollowUpToken(env.DB, token);
  if (!followUp) return new Response("קישור לא תקין.", { status: 404 });
  const serviceRequest = await getServiceRequest(env.DB, followUp.service_request_id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });

  if (followUp.status === "RESPONDED") {
    return new Response(renderFollowUpResponsePage({ serviceRequest, followUp }), { headers: HTML_HEADERS });
  }

  const form = await request.formData();
  const response = form.get("response");
  const note = sanitizeHeaderField(form.get("note"), 1000);
  const options = FOLLOW_UP_RESPONSE_OPTIONS[serviceRequest.service_type] ?? [];
  const matchedOption = typeof response === "string" ? options.find((o) => o.value === response) : undefined;

  if (!matchedOption) {
    return new Response(
      renderFollowUpResponsePage({ serviceRequest, followUp, errorMessage: "נא לבחור אחת מהאפשרויות." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  await recordFollowUpResponse(env.DB, {
    id: followUp.id,
    response: matchedOption.value,
    note,
    requiresAttention: matchedOption.requiresAttention,
  });
  // The response itself is a state change worth logging regardless of
  // whether it needs Oded's attention - previously only the requiresAttention
  // branch below produced any event_log trace, so a routine response (e.g.
  // "sent_cv") left zero record. Reuses STATUS_CHANGED (on the follow_ups
  // entity, not service_requests - the event type isn't scoped to one table)
  // rather than inventing a new event type.
  await logEvent(env.DB, {
    requestId: serviceRequest.id,
    serviceType: serviceRequest.service_type,
    eventType: "STATUS_CHANGED",
    actorType: "client",
    metadata: { entity: "follow_up", from: followUp.status, to: "RESPONDED", response: matchedOption.value },
  });

  // Notify Oded only for responses that actually need a human decision - the
  // system flags this for him, it never auto-generates a reply itself. The
  // customer's response is already durably saved above regardless of this
  // email's outcome - it's an internal notification, not the client-facing
  // response, so a failure here is logged, not surfaced to the customer
  // (their "thank you" page below is unchanged either way).
  if (matchedOption.requiresAttention) {
    const adminUrl = new URL(`/admin/requests/${serviceRequest.id}`, request.url).toString();
    const subject = `דורש תשומת לב - ${serviceRequest.contact_name}`;
    const emailResult = await notifyOpsRecipients(env, {
      subject,
      html: `<div dir="rtl" style="font-family: sans-serif;">
        <h2>תגובת מעקב דורשת תשומת לב</h2>
        <p><strong>לקוח:</strong> ${escapeHtml(serviceRequest.contact_name)}</p>
        <p><strong>שירות:</strong> ${escapeHtml(serviceRequest.service_type)}</p>
        <p><strong>תגובה:</strong> ${escapeHtml(matchedOption.label)}</p>
        ${note ? `<p><strong>הערה נוספת:</strong><br>${escapeHtml(note)}</p>` : ""}
        <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
      </div>`,
    });
    await logEvent(env.DB, {
      requestId: serviceRequest.id,
      serviceType: serviceRequest.service_type,
      eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
      actorType: "system",
      metadata: emailResult.ok
        ? { to: TO_EMAIL, subject, resendId: emailResult.id }
        : { to: TO_EMAIL, subject, error: emailResult.error },
    });
    if (emailResult.ok) await applyServiceGmailLabel(env, serviceRequest.service_type, subject);
  }

  const updatedFollowUp = await resolveFollowUpToken(env.DB, token);
  return new Response(renderFollowUpResponsePage({ serviceRequest, followUp: updatedFollowUp! }), { headers: HTML_HEADERS });
}

async function handleAdminUploadRevision(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const serviceRequest = await getServiceRequest(env.DB, id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });
  // Included revisions (MAX_REVISIONS) apply to both field-sales polish and
  // executive CVs. renderAdminRequestDetail already shows the upload form for
  // both; this POST must match so Oded can close the loop.
  if (!isCvRevisionService(serviceRequest.service_type)) {
    return new Response("פעולה זו זמינה רק עבור שירותי קורות חיים.", { status: 400 });
  }

  const files = await listCvFiles(env.DB, id);
  const latestVersion = files.length > 0 ? Math.max(...files.map((f) => f.version_number)) : -1;
  const maxVersion = 1 + MAX_REVISIONS; // version 0 = original (doesn't count toward the cap); 1..3 = first improved + 2 revisions
  if (latestVersion >= maxVersion) {
    return new Response(
      renderAdminRequestDetail({ serviceRequest, files, errorMessage: "הגעתם למספר הגרסאות המרבי." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  const form = await request.formData();
  const file = form.get("cvFile");
  if (!(file instanceof File) || file.size === 0) {
    return new Response(
      renderAdminRequestDetail({ serviceRequest, files, errorMessage: "לא נבחר קובץ." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }
  if (!CV_POLISH_ACCEPTED_TYPES.includes(file.type) || file.size > CV_POLISH_MAX_FILE_BYTES) {
    return new Response(
      renderAdminRequestDetail({ serviceRequest, files, errorMessage: "קובץ לא תקין (סוג או גודל)." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }
  // Same magic-byte backstop as the client submission path - file.type is
  // client-declared and spoofable.
  const revisionFileBuffer = await file.arrayBuffer();
  const revisionUploadCheck = inspectUpload({
    filename: file.name,
    declaredType: file.type,
    bytes: new Uint8Array(revisionFileBuffer),
    maxBytes: CV_POLISH_MAX_FILE_BYTES,
  });
  if (revisionUploadCheck.decision === "REJECT") {
    return new Response(
      renderAdminRequestDetail({ serviceRequest, files, errorMessage: "הקובץ שהועלה אינו תקין או לא תואם לסוג המוצהר." }),
      { status: 400, headers: HTML_HEADERS },
    );
  }

  const nextVersion = latestVersion + 1;
  const storageKey = generateStorageKey(file.name);
  await putCvFile(env.CV_FILES, storageKey, revisionFileBuffer, file.type);
  await insertCvFile(env.DB, {
    service_request_id: id,
    version_number: nextVersion,
    uploaded_by: "admin",
    storage_key: storageKey,
    original_filename: file.name,
    mime_type: file.type,
    file_size: file.size,
  });
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: "FILE_UPLOADED",
    actorType: "admin",
    metadata: { versionNumber: nextVersion, mimeType: file.type, fileSize: file.size },
  });
  await updateServiceRequestStatus(env.DB, id, "WAITING_FOR_CLIENT");
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: "STATUS_CHANGED",
    actorType: "admin",
    metadata: { from: serviceRequest.status, to: "WAITING_FOR_CLIENT", reason: "revision_uploaded" },
  });

  let portalToken = await getPortalTokenForRequest(env.DB, id);
  if (!portalToken) {
    portalToken = generateSecureToken();
    await insertSecureLink(env.DB, id, portalToken);
  }
  const portalUrl = new URL(`/cv-polish/portal/${portalToken}`, request.url).toString();

  const emailSubject = "גרסה חדשה של קורות החיים שלך מוכנה";
  const emailResult = await sendEmail(env, {
    to: serviceRequest.contact_email,
    subject: emailSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <h2>שלום ${escapeHtml(serviceRequest.contact_name)},</h2>
      <p>גרסה משודרגת של קורות החיים שלך הופקה במערכת (עיבוד אוטומטי ובינה מלאכותית) ומוכנה לצפייה ולשימוש.</p>

      <div style="background:#f8fafc; border:1px solid #e2e8f0; border-radius:12px; padding:16px; margin:16px 0;">
        <h3 style="color:#0f172a; margin-top:0;">השוואת "לפני" ו"אחרי" (מודל STAR לענף המכירות)</h3>
        <p style="color:#64748b; font-size:13px; margin-bottom:8px;"><strong>לפני:</strong> ניסוח גנרי ראשוני</p>
        <p style="color:#64748b; font-size:13px; margin-bottom:8px;"><strong>אחרי:</strong> [פועל פעולה אקטיבי] + [היקף טריטוריה/לקוחות] + [מדד כמותי / % צמיחה במכירות]</p>
      </div>

      <p><a href="${portalUrl}" style="display:inline-block; background:#f97316; color:white; padding:10px 20px; text-decoration:none; border-radius:8px; font-weight:bold;">לצפייה ולהורדת הקובץ המאושר</a></p>
    </div>`,
  });
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "admin",
    metadata: emailResult.ok
      ? { to: serviceRequest.contact_email, subject: emailSubject, resendId: emailResult.id }
      : { to: serviceRequest.contact_email, subject: emailSubject, error: emailResult.error },
  });

  // The upload itself already succeeded and is never rolled back for a
  // notification failure (the file and status change are real, valuable
  // state) - but the admin-facing message must not claim the client was
  // notified if the email actually failed (this is Admin's own screen, not
  // any client-facing CV Polish page - no client UX changes here).
  const updatedFiles = await listCvFiles(env.DB, id);
  const updatedRequest = await getServiceRequest(env.DB, id);
  return new Response(
    renderAdminRequestDetail(
      emailResult.ok
        ? { serviceRequest: updatedRequest!, files: updatedFiles, successMessage: "הגרסה הועלתה ונשלחה ללקוח." }
        : {
          serviceRequest: updatedRequest!,
          files: updatedFiles,
          errorMessage: "הגרסה הועלתה, אך הייתה תקלה בשליחת ההתראה ללקוח - כדאי ליצור קשר ישירות.",
        },
    ),
    { headers: HTML_HEADERS },
  );
}

const VALID_STATUSES = ["NEW", "IN_REVIEW", "IN_PROGRESS", "WAITING_MANAGER_APPROVAL", "PAID", "WAITING_FOR_CLIENT", "COMPLETED", "CLOSED"];

async function handleAdminStatusChange(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const form = await request.formData();
  const status = form.get("status");
  if (typeof status === "string" && VALID_STATUSES.includes(status)) {
    const before = await getServiceRequest(env.DB, id);
    await updateServiceRequestStatus(env.DB, id, status);
    if (before && before.status !== status) {
      await logEvent(env.DB, {
        requestId: id,
        serviceType: before.service_type,
        eventType: "STATUS_CHANGED",
        actorType: "admin",
        metadata: { from: before.status, to: status, reason: "manual" },
      });
    }
  }
  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

async function handleAdminFileView(fileId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const file = await env.DB
    .prepare(`SELECT storage_key, mime_type, original_filename FROM cv_files WHERE id = ?`)
    .bind(fileId)
    .first<{ storage_key: string; mime_type: string; original_filename: string }>();
  if (!file) return new Response("לא נמצא.", { status: 404 });
  const object = await getCvFile(env.CV_FILES, file.storage_key);
  if (!object) return new Response("הקובץ לא נמצא באחסון.", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": file.mime_type,
      "Content-Disposition": `inline; filename="${file.original_filename.replace(/"/g, "")}"`,
    },
  });
}

/**
 * Marketing-event ingestion (Phase 3A.2) - receives a batch flushed from the
 * client-side buffer built in Phase 3A.1 (see marketing-attribution.ts).
 * Analytics-only: no PII is ever accepted (validateMarketingEvent() only
 * ever reads the 12 allow-listed fields off each event, silently ignoring
 * anything else on the object), no admin auth is required (this must work
 * for anonymous visitors, same security model as the CV Polish/Interview
 * Prep submit endpoints), and errors never leak implementation detail to
 * the browser - only a generic JSON shape is ever returned.
 */
// GoReady ("לך מוכן") - evidence-file intake for the human case-review
// service. Previously the page's "processing" UI was pure client-side
// theater (a setTimeout sequence of fake log lines, ending in a hardcoded
// fake example case) - the files a visitor selected were never actually
// sent anywhere. This is the real submission path: files are stored in R2
// exactly like CV Polish attachments (same generic cv_files/service_requests
// tables, keyed by service_request_id - "cv_files" despite the name is not
// CV-specific, see insertCvFile's schema), the request shows up in the
// shared admin dashboard, and a human (Oded) reviews the material and
// delivers the report - matching what the page's copy already promises
// ("SLA 24h", "ניתוח אנושי" / human analysis, manager approval before
// delivery), never claiming automated OCR/AI analysis that doesn't exist.
const GOREADY_MAX_FILE_BYTES = 25 * 1024 * 1024; // 25MB - audio recordings run larger than a CV/contract
const GOREADY_MAX_FILES = 12;
const GOREADY_ACCEPTED_TYPES = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/heic",
  "image/heif",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "audio/mp4",
  "audio/x-m4a",
  "audio/m4a",
  "audio/webm",
  "audio/ogg",
  "application/ogg",
  "text/plain",
];

const DOCX_MIME_TYPES = [
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/msword",
];

/** Gemini's inlineData only understands PDF/image/audio/video/plain-text - a
 * raw .docx/.doc binary is a mime type it rejects outright, which used to
 * fail the *entire* multi-file Gemini call (one bad part aborts the whole
 * request) and silently fall every submission back to the filename-only
 * rule engine. The client extracts .docx text before upload (see
 * goready.astro) and sends it in the `docxExtractedText` field; this turns
 * that JSON into a lookup and, for a Word file, swaps the unreadable binary
 * for a plain-text part Gemini can actually analyze. A .doc/.docx with no
 * extracted text (extraction failed client-side) is dropped from the
 * Gemini pass entirely rather than sent as a binary that would abort it -
 * the original file still reaches the human reviewer via R2/email either way.
 */
function parseDocxExtractedTextField(form: FormData): Record<string, string> {
  const raw = form.get("docxExtractedText");
  if (typeof raw !== "string" || !raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function buildGoReadyAnalysisFile(
  file: File,
  buffer: ArrayBuffer,
  docxExtracted: Record<string, string>,
): GoReadyAnalysisFile | null {
  if (!DOCX_MIME_TYPES.includes(file.type)) {
    return { buffer, mimeType: file.type, filename: file.name };
  }
  const extracted = docxExtracted[file.name];
  if (!extracted) return null;
  return { buffer: new TextEncoder().encode(extracted).buffer, mimeType: "text/plain", filename: file.name };
}

function goreadyListedMime(file: File, accepted: readonly string[] = GOREADY_ACCEPTED_TYPES): boolean {
  const declared = (file.type || "").split(";")[0].trim();
  if (declared && accepted.includes(declared)) return true;
  const normalized = normalizeDeclaredMime(file.type) || mimeFromFilename(file.name);
  return Boolean(normalized && (accepted.includes(normalized) || accepted.includes(declared)));
}

function goreadyStoredMime(file: File, detected?: string): string {
  return detected || normalizeDeclaredMime(file.type) || file.type || mimeFromFilename(file.name) || "application/octet-stream";
}

function goreadyGeminiPart(
  file: File,
  buffer: ArrayBuffer,
  storedMime: string,
): GoReadyAnalysisFile | null {
  if (isAudioMime(storedMime, file.name) || storedMime.startsWith("video/")) return null;
  if (storedMime === "image/heic" || /\.hei[cf]$/i.test(file.name)) return null;
  return { buffer, mimeType: storedMime || file.type, filename: file.name };
}

async function ingestGoReadyUploads(
  env: Env,
  files: File[],
  serviceRequestId: string,
  docxExtracted: Record<string, string> = {},
): Promise<{ versionNumber: number; filesForAnalysis: GoReadyAnalysisFile[]; audioFilenames: string[] }> {
  let versionNumber = 0;
  const filesForAnalysis: GoReadyAnalysisFile[] = [];
  const audioFilenames: string[] = [];
  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const declaredType = file.type || mimeFromFilename(file.name) || "";
    const uploadCheck = inspectUpload({
      filename: file.name,
      declaredType,
      bytes: new Uint8Array(buffer),
      maxBytes: GOREADY_MAX_FILE_BYTES,
    });
    if (uploadCheck.decision === "REJECT") continue;
    const storedMime = goreadyStoredMime(file, uploadCheck.detectedType);
    const storageKey = generateStorageKey(uploadCheck.normalizedFilename || file.name);
    await putCvFile(env.CV_FILES, storageKey, buffer, storedMime);
    await insertCvFile(env.DB, {
      service_request_id: serviceRequestId,
      version_number: versionNumber,
      uploaded_by: "client",
      storage_key: storageKey,
      original_filename: file.name,
      mime_type: storedMime,
      file_size: file.size,
    });
    versionNumber++;
    if (isAudioMime(storedMime, file.name)) audioFilenames.push(file.name);
    const typed = storedMime && storedMime !== file.type ? new File([buffer], file.name, { type: storedMime }) : file;
    const analysisFile =
      goreadyGeminiPart(typed, buffer, storedMime) && !DOCX_MIME_TYPES.includes(storedMime)
        ? goreadyGeminiPart(typed, buffer, storedMime)
        : buildGoReadyAnalysisFile(typed, buffer, docxExtracted);
    if (analysisFile && !isAudioMime(storedMime, file.name) && !storedMime.startsWith("video/")) {
      filesForAnalysis.push(analysisFile);
    }
  }
  return { versionNumber, filesForAnalysis, audioFilenames };
}

function audioListeningNoteHe(names: string[]): string {
  if (names.length === 0) return "";
  return `התקבלו ${names.length} קבצי שמע (${names.join(", ")}). אין תמלול אוטומטי — Whisper / Workers AI לא מחוברים. הקבצים שמורים במערכת להאזנה ידנית של עודד.`;
}

async function handleSubmitGoReady(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const name = sanitizeHeaderField(form.get("name"), 100);
  const email = sanitizeHeaderField(form.get("email"), 150);
  const phone = sanitizeHeaderField(form.get("phone"), 30);
  const freeText = typeof form.get("freeText") === "string" ? (form.get("freeText") as string).replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const legalDomain = sanitizeHeaderField(form.get("legalDomain"), 80);
  const legalDomainCustom = sanitizeHeaderField(form.get("legalDomainCustom"), 80);
  const legalScope = legalDomain === "custom" ? legalDomainCustom : legalDomain;
  const mediaField = readOptionalMediaUrl(form.get("mediaUrl"));
  if (mediaField instanceof Response) return mediaField;
  const mediaUrl = mediaField.url;
  // Links and a pasted transcript count as material too: public pages are read, the rest is listed for a manual check.
  const links = parseLinks([...form.getAll("links").map(String), String(form.get("linksText") ?? ""), mediaUrl]);
  const transcriptText = typeof form.get("transcriptText") === "string" ? (form.get("transcriptText") as string).replace(/\u0000/g, "").slice(0, 30000) : "";
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const docxExtracted = parseDocxExtractedTextField(form);

  if (!name || !phone || !email) {
    return Response.json({ error: "חסרים פרטי קשר." }, { status: 400 });
  }
  if (files.length === 0 && links.length === 0 && transcriptText.trim().length < 200) {
    return Response.json({ error: "צרפו לפחות קובץ אחד, קישור, או הדביקו תמלול (לפחות כמה שורות)." }, { status: 400 });
  }
  if (files.length > GOREADY_MAX_FILES) {
    return Response.json({ error: `ניתן להעלות עד ${GOREADY_MAX_FILES} קבצים בבקשה אחת.` }, { status: 400 });
  }
  for (const file of files) {
    if (!goreadyListedMime(file)) {
      return Response.json({ error: `סוג קובץ לא נתמך: ${file.name}` }, { status: 400 });
    }
    if (file.size > GOREADY_MAX_FILE_BYTES) {
      return Response.json({ error: `קובץ גדול מדי: ${file.name}` }, { status: 400 });
    }
  }

  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "goready",
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      freeText,
      legalDomain: legalScope,
      mediaUrl: mediaUrl || undefined,
      links: links.length ? links : undefined,
      transcriptText: transcriptText || undefined,
      tosAcceptedAt: new Date().toISOString(),
      rawInput: { freeText, legalScope, links, transcriptText },
    },
  });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "AWAITING_PAYMENT");
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "goready",
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });

  const { versionNumber, filesForAnalysis, audioFilenames } = await ingestGoReadyUploads(env, files, serviceRequestId, docxExtracted);
  if (versionNumber === 0 && files.length > 0) {
    return Response.json({ error: "אף קובץ לא עבר בדיקת תקינות. נסו PDF, תמונה (JPG/PNG/WEBP) או שמע (MP3/WAV/M4A/WEBM/OGG)." }, { status: 400 });
  }
  const audioNote = audioListeningNoteHe(audioFilenames);

  const portalToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, portalToken);

  // The AI analysis runs only after payment (runDeferredAiJobs, every minute):
  // no waiting on the page and no AI spend on unpaid submissions.
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify({
      freeText, legalDomain: legalScope, mediaUrl: mediaUrl || undefined, links: links.length ? links : undefined, transcriptText: transcriptText || undefined, audioNote: audioNote || undefined,
      aiJob: { kind: "goready", requirePaid: true, docxExtracted, origin: new URL(request.url).origin, portalToken, customerId, versionNumber },
    }), new Date().toISOString(), serviceRequestId)
    .run();

  return Response.json({
    ok: true,
    message: "החומרים נקלטו. אחרי התשלום המסמכים ינותחו במערכות AI מתקדמות, ייבדקו ויישלחו אליך למייל.",
    requestId: serviceRequestId,
  }, { headers: { "Content-Type": "application/json" } });
}

/**
 * Shared submit logic for the two small-claims services (filing / statement
 * of defense) - same upload/DOCX-extraction/payment-gate pattern as
 * handleSubmitGoReady, parameterized by role so the two thin wrapper
 * handlers below stay tiny.
 */
async function handleSubmitSmallClaims(request: Request, env: Env, role: "plaintiff" | "defendant"): Promise<Response> {
  const serviceType = role === "plaintiff" ? "small_claim_filing" : "statement_of_defense";
  const knowledgeService = role === "plaintiff" ? "small-claim-filing" : "statement-of-defense";
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  if (form.get("selfHelpAck") !== "1") return Response.json({ error: "יש לאשר שזהו כלי לעזרה עצמית ושהמסמך אינו ייעוץ משפטי." }, { status: 400 });
  const selfHelpAckAt = new Date().toISOString();

  const name = sanitizeHeaderField(form.get("name"), 100);
  const email = sanitizeHeaderField(form.get("email"), 150);
  const phone = sanitizeHeaderField(form.get("phone"), 30);
  const freeText = typeof form.get("freeText") === "string" ? (form.get("freeText") as string).replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const myCity = sanitizeHeaderField(form.get("myCity"), 80);
  const opposingPartyName = sanitizeHeaderField(form.get("opposingPartyName"), 150);
  const opposingPartyCity = sanitizeHeaderField(form.get("opposingPartyCity"), 80);
  const claimAmountRaw = Number(sanitizeHeaderField(form.get("claimAmount"), 20));
  const claimAmount = Number.isFinite(claimAmountRaw) && claimAmountRaw > 0 ? claimAmountRaw : undefined;
  if (role === "plaintiff") {
    const amountErr = smallClaimsAmountError(claimAmount ?? null);
    if (amountErr) {
      return Response.json({ error: amountErr }, { status: 400 });
    }
  }
  const serviceDate = role === "defendant" ? sanitizeHeaderField(form.get("serviceDate"), 20) : "";
  const venue = sanitizeHeaderField(form.get("venue"), 50) || (role === "defendant" ? "small-claims" : undefined);
  const caseNumber = sanitizeHeaderField(form.get("caseNumber"), 50);
  const opposingAttorney = sanitizeHeaderField(form.get("opposingAttorney"), 100);
  const mediaField = readOptionalMediaUrl(form.get("mediaUrl"));
  if (mediaField instanceof Response) return mediaField;
  const mediaUrl = mediaField.url;
  const links = parseLinks([...form.getAll("links").map(String), String(form.get("linksText") ?? ""), mediaUrl]);
  const transcriptText = typeof form.get("transcriptText") === "string" ? (form.get("transcriptText") as string).replace(/\u0000/g, "").slice(0, 30000) : "";
  const courtLocationRaw = sanitizeHeaderField(form.get("courtLocation"), 80);
  const courtLocationEntry = getCourtLocation("small_claims", courtLocationRaw);
  // X4 stage 8: the venue basis is accepted only once the venue rule is verified and the value is one of the three keys.
  const courtVenueBasis = parseVenueBasis(form.get("courtVenueBasis"));
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const docxExtracted = parseDocxExtractedTextField(form);
  // ID numbers, addresses and the event date from step 1: printed in the document, never sent to the AI.
  const claimDetails = role === "plaintiff" ? readClaimDetails(form) : undefined;
  if (claimDetails?.plaintiffId) {
    claimDetails.plaintiffId = claimDetails.plaintiffId.replace(/[\s-]/g, "");
    if (!isValidIsraeliId(claimDetails.plaintiffId)) {
      return Response.json({ error: "מספר תעודת הזהות של התובע/ת לא תקין. בדקו שהקלדתם את כל 9 הספרות." }, { status: 400 });
    }
  }
  const fileCategoriesRaw = form.get("fileCategories");
  let fileCategories: Array<{ name: string; category: string; label: string }> | undefined = undefined;
  if (typeof fileCategoriesRaw === "string") {
    try {
      fileCategories = JSON.parse(fileCategoriesRaw);
    } catch {
      fileCategories = undefined;
    }
  }

  if (!name || !phone || !email) {
    return Response.json({ error: "חסרים פרטי קשר." }, { status: 400 });
  }
  if (files.length === 0 && links.length === 0 && transcriptText.trim().length < 50 && freeText.trim().length < 30) {
    return Response.json({ error: "יש להעלות לפחות קובץ אחד, קישור, תמלול או לפרט את סיפור המקרה." }, { status: 400 });
  }
  if (files.length > GOREADY_MAX_FILES) {
    return Response.json({ error: `ניתן להעלות עד ${GOREADY_MAX_FILES} קבצים בבקשה אחת.` }, { status: 400 });
  }
  for (const file of files) {
    if (!goreadyListedMime(file)) {
      return Response.json({ error: `סוג קובץ לא נתמך: ${file.name}` }, { status: 400 });
    }
    if (file.size > GOREADY_MAX_FILE_BYTES) {
      return Response.json({ error: `קובץ גדול מדי: ${file.name}` }, { status: 400 });
    }
  }

  const fullStory = [
    freeText,
    transcriptText ? `\n\n[תמלול / טקסט שיחה מצורף]:\n${transcriptText}` : "",
    links.length ? `\n\n[קישורים מצורפים]:\n${links.join("\n")}` : "",
  ].filter(Boolean).join("\n");

  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType,
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      freeText: fullStory,
      rawFreeText: freeText,
      transcriptText: transcriptText || undefined,
      links: links.length ? links : undefined,
      myCity,
      opposingPartyName,
      opposingPartyCity,
      claimDetails,
      claimAmount: claimAmount != null ? String(claimAmount) : "",
      serviceDate,
      venue,
      caseNumber: caseNumber || undefined,
      opposingAttorney: opposingAttorney || undefined,
      mediaUrl: mediaUrl || undefined,
      courtLocation: courtLocationEntry?.id,
      courtLocationLabel: courtLocationEntry?.label,
      courtVenueBasis,
      // The document language the customer chose (he / ar / bi): the delivered document follows it.
      documentLanguage: parseDocumentLanguage(form.get("documentLanguage")),
      selfHelpAckAt,
      tosAcceptedAt: selfHelpAckAt,
      rawInput: {
        freeText,
        transcriptText: transcriptText || undefined,
        links: links.length ? links : undefined,
        myCity,
        opposingPartyName,
        opposingPartyCity,
        claimAmount: claimAmount != null ? String(claimAmount) : "",
        serviceDate,
        venue,
        caseNumber: caseNumber || undefined,
        opposingAttorney: opposingAttorney || undefined,
        courtLocation: courtLocationRaw,
        courtVenueBasis,
      },
    },
  });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "AWAITING_PAYMENT");
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType,
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });

  let versionNumber = 0;
  const rejectedFiles: string[] = [];
  const filesForAnalysis: GoReadyAnalysisFile[] = [];
  for (const file of files) {
    const buffer = await file.arrayBuffer();
    const uploadCheck = inspectUpload({
      filename: file.name,
      declaredType: file.type,
      bytes: new Uint8Array(buffer),
      maxBytes: GOREADY_MAX_FILE_BYTES,
    });
    if (uploadCheck.decision === "REJECT") {
      rejectedFiles.push(sanitizeHeaderField(file.name, 120));
      continue;
    }
    const storageKey = generateStorageKey(file.name);
    await putCvFile(env.CV_FILES, storageKey, buffer, file.type);
    await insertCvFile(env.DB, {
      service_request_id: serviceRequestId,
      version_number: versionNumber,
      uploaded_by: "client",
      storage_key: storageKey,
      original_filename: file.name,
      mime_type: file.type,
      file_size: file.size,
    });
    versionNumber++;
    const analysisFile = buildGoReadyAnalysisFile(file, buffer, docxExtracted);
    if (analysisFile) filesForAnalysis.push(analysisFile);
  }

  const portalToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, portalToken);

  const facts: SmallClaimsCaseFacts = {
    myCity, opposingPartyName, opposingPartyCity, claimAmount, serviceDate: serviceDate || undefined, fileCategories,
    partyDetailsGiven: !!(claimDetails?.plaintiffId && claimDetails.plaintiffAddress && claimDetails.defendantAddress) || undefined,
  };
  // Drafting runs only after payment (runDeferredAiJobs).
  // Merged into the payload stored at creation (documentLanguage, selfHelpAckAt, tosAcceptedAt, rawInput ...), never replacing it.
  await persistJobPayload(env, serviceRequestId, {
    freeText: fullStory,
    rawFreeText: freeText,
    transcriptText: transcriptText || undefined,
    links: links.length ? links : undefined,
    myCity, opposingPartyName, opposingPartyCity,
    claimAmount: claimAmount != null ? String(claimAmount) : "",
    serviceDate, mediaUrl: mediaUrl || undefined,
    courtLocation: courtLocationEntry?.id, courtLocationLabel: courtLocationEntry?.label, courtVenueBasis,
    // Kept outside aiJob (dropped after drafting): the exhibits book titles each file by it.
    fileCategories: fileCategories?.length ? fileCategories : undefined,
    aiJob: { kind: "small_claims", requirePaid: true, role, facts, docxExtracted, origin: new URL(request.url).origin, customerId },
  }, false);

  return Response.json({
    ok: true,
    requestId: serviceRequestId,
    message: (role === "plaintiff"
      ? "החומרים נקלטו. אחרי התשלום תנוסח טיוטת כתב התביעה, תיבדק ותישלח אליך למייל."
      : "החומרים נקלטו. אחרי התשלום תנוסח טיוטת כתב ההגנה, תיבדק ותישלח אליך למייל.") + rejectedFilesNote(rejectedFiles),
    ...(rejectedFiles.length ? { rejectedFiles } : {}),
  });
}

// ---------------------------------------------------------------------------
// Demand-letter services: הרעת תנאים / השבת פיקדון / ביטול עסקה.
//
// One handler for all three, parameterised by kind, following the same
// upload -> D1 -> ops-notify -> await-payment shape as the small-claims pair.
//
// Two deliberate differences from that pair:
//   - The letter is built deterministically from the client's own facts (no
//     model call), so the same inputs always produce the same letter and
//     nothing is invented. Statute wording, when the index holds the relevant
//     law, is quoted verbatim from israeli-law-source rather than paraphrased.
//   - Evidence goes to the EVIDENCE_FILES bucket rather than CV_FILES, and is
//     numbered as נספחים in the order the client uploaded it.
//
// Delivery stays behind admin approval, like every other legal service here:
// nothing emails a client a letter they will send to a third party until Oded
// has read it.
// ---------------------------------------------------------------------------

const LEGAL_DEMAND_MAX_FILES = 12;
const LEGAL_DEMAND_MAX_FILE_BYTES = 25 * 1024 * 1024;
const LEGAL_DEMAND_DEFAULT_RESPONSE_DAYS = 14;

async function handleSubmitLegalDemand(request: Request, env: Env, kind: LegalDemandKind): Promise<Response> {
  const service = LEGAL_DEMAND_SERVICES[kind];
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const name = sanitizeHeaderField(form.get("name"), 100);
  const email = sanitizeHeaderField(form.get("email"), 150);
  const phone = sanitizeHeaderField(form.get("phone"), 30);
  const senderCity = sanitizeHeaderField(form.get("senderCity"), 80);
  const addresseeName = sanitizeHeaderField(form.get("addresseeName"), 150);
  const addresseeAddress = sanitizeHeaderField(form.get("addresseeAddress"), 200);
  const eventDate = sanitizeHeaderField(form.get("eventDate"), 40);
  const clientAccount =
    typeof form.get("clientAccount") === "string"
      ? (form.get("clientAccount") as string).replace(/[\r\n]+/g, "\n").slice(0, 4000)
      : "";
  const amountRaw = Number(sanitizeHeaderField(form.get("amountIls"), 20));
  const amountIls = Number.isFinite(amountRaw) && amountRaw > 0 ? Math.round(amountRaw) : undefined;
  const responseDaysRaw = Number(sanitizeHeaderField(form.get("responseDays"), 5));
  const responseDays =
    Number.isFinite(responseDaysRaw) && responseDaysRaw >= 3 && responseDaysRaw <= 60
      ? Math.round(responseDaysRaw)
      : LEGAL_DEMAND_DEFAULT_RESPONSE_DAYS;

  if (!name || !phone || !email) return Response.json({ error: "חסרים פרטי קשר." }, { status: 400 });
  if (!addresseeName) return Response.json({ error: "יש לציין למי מופנה המכתב." }, { status: 400 });
  if (clientAccount.trim().length < 30) {
    return Response.json({ error: "יש לתאר מה קרה — לפחות כמה שורות, במילים שלכם." }, { status: 400 });
  }

  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > LEGAL_DEMAND_MAX_FILES) {
    return Response.json({ error: "ניתן להעלות עד 12 קבצים." }, { status: 400 });
  }
  for (const file of files) {
    if (file.size > LEGAL_DEMAND_MAX_FILE_BYTES) {
      return Response.json({ error: `קובץ גדול מדי: ${file.name}` }, { status: 400 });
    }
    if (!GOREADY_ACCEPTED_TYPES.includes(file.type)) {
      return Response.json({ error: `סוג קובץ לא נתמך: ${file.name}` }, { status: 400 });
    }
  }
  const notes = form.getAll("fileNotes").map((n) => (typeof n === "string" ? n.slice(0, 160) : ""));

  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: service.serviceType,
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      senderCity,
      addresseeName,
      addresseeAddress,
      eventDate,
      amountIls: amountIls != null ? String(amountIls) : "",
      responseDays: String(responseDays),
      clientAccount,
      tosAcceptedAt: new Date().toISOString(),
      rawInput: { clientAccount, addresseeName, addresseeAddress, senderCity, eventDate, amountIls: amountIls != null ? String(amountIls) : "" },
    },
  });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "AWAITING_PAYMENT");
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: service.serviceType,
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });

  const caseNumber = generateLegalCaseNumber();
  const legalCaseId = await createLegalCase(env.DB, {
    serviceRequestId,
    kind,
    caseNumber,
    senderName: name,
    senderCity: senderCity || null,
    addresseeName,
    addresseeAddress: addresseeAddress || null,
    amountIls: amountIls ?? null,
    eventDate: eventDate || null,
    clientAccount,
    responseDays,
  });

  // Evidence first, so exhibit numbers exist before the letter references them.
  const exhibits: LegalDemandExhibit[] = [];
  const rejectedDemandFiles: string[] = [];
  let exhibitNumber = 1;
  for (const [index, file] of files.entries()) {
    const buffer = await file.arrayBuffer();
    const check = inspectUpload({
      filename: file.name,
      declaredType: file.type,
      bytes: new Uint8Array(buffer),
      maxBytes: LEGAL_DEMAND_MAX_FILE_BYTES,
    });
    if (check.decision === "REJECT") {
      rejectedDemandFiles.push(sanitizeHeaderField(file.name, 120));
      continue;
    }
    const storageKey = generateEvidenceStorageKey(file.name);
    if (env.EVIDENCE_FILES) {
      await env.EVIDENCE_FILES.put(storageKey, buffer, { httpMetadata: { contentType: file.type } });
    }
    const noteHe = notes[index]?.trim() || null;
    await insertLegalEvidence(env.DB, {
      legalCaseId,
      exhibitNumber,
      storageKey,
      originalFilename: file.name,
      mimeType: file.type,
      fileSize: file.size,
      noteHe,
    });
    exhibits.push({
      number: exhibitNumber,
      originalFilename: file.name,
      mimeType: file.type,
      noteHe: noteHe ?? undefined,
    });
    exhibitNumber++;
  }

  const letter = buildLegalDemandLetter(
    kind,
    {
      senderName: name,
      senderCity: senderCity || undefined,
      addresseeName,
      addresseeAddress: addresseeAddress || undefined,
      amountIls,
      eventDate: eventDate || undefined,
      clientAccount,
      responseDays,
    },
    exhibits,
  );

  // Verbatim statute text when the index holds the relevant law. Absent laws
  // are simply skipped - a letter with no citation is fine, a letter with an
  // invented one is not.
  const statutes = await getStatutesForService(env.DB, service.serviceType, {
    maxLaws: 2,
    charsPerLaw: 900,
  }).catch(() => []);
  const baseHtml = renderLegalDemandLetterHtml({ service, letter, caseNumber });
  const statutesBlock = statutes.length
    ? `<div class="sheet" style="margin-top:18px">
        <h2 style="margin-top:0">לשון החוק (לעיון, לא ייעוץ משפטי)</h2>
        ${statutes
      .map(
        (st) =>
          `<p style="font-weight:800;margin-bottom:4px">${escapeHtml(st.title)}</p>
               <p style="white-space:pre-wrap;font-size:13px">${escapeHtml(st.excerpt)}</p>
               <p style="font-size:12px"><a href="${escapeHtml(st.url)}" target="_blank" rel="noopener noreferrer">מקור</a></p>`,
      )
      .join("")}
      </div>`
    : "";
  const letterHtml = statutesBlock ? baseHtml.replace("</body>", `${statutesBlock}\n</body>`) : baseHtml;

  const letterKey = generateLetterStorageKey();
  if (env.EVIDENCE_FILES) {
    await env.EVIDENCE_FILES.put(letterKey, letterHtml, {
      httpMetadata: { contentType: "text/html; charset=utf-8" },
    });
    await setLegalCaseLetterKey(env.DB, legalCaseId, letterKey);
  }

  const portalToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, portalToken);

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const subject = `בקשה חדשה — ${service.labelHe} — ${name}`;
  await notifyOpsRecipients(env, {
    replyTo: email,
    subject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <h2>${escapeHtml(subject)}</h2>
      <p><strong>תיק:</strong> ${escapeHtml(caseNumber)}</p>
      <p><strong>שם:</strong> ${escapeHtml(name)} · ${escapeHtml(phone)} · ${escapeHtml(email)}</p>
      <p><strong>נגד:</strong> ${escapeHtml(addresseeName)} ${addresseeAddress ? `(${escapeHtml(addresseeAddress)})` : ""}</p>
      ${amountIls ? `<p><strong>סכום נדרש:</strong> ${amountIls} ₪</p>` : ""}
      ${eventDate ? `<p><strong>מועד האירוע:</strong> ${escapeHtml(eventDate)}</p>` : ""}
      <p><strong>נספחים:</strong> ${exhibits.length}</p>
      <p><strong>תיאור הלקוח:</strong><br>${escapeHtml(clientAccount).replace(/\n/g, "<br>")}</p>
      <p>${statutes.length
        ? `צורפה לשון חוק מאומתת: ${statutes.map((st) => escapeHtml(st.title)).join(" · ")}`
        : "לא נמצאה לשון חוק באינדקס לשירות הזה — המכתב יצא בלי ציטוט חוק."
      }</p>
      <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
    </div>`,
  });
  await applyServiceGmailLabel(env, service.serviceType, subject);

  return Response.json({
    ok: true,
    requestId: serviceRequestId,
    caseNumber,
    message: "החומרים התקבלו. לאחר התשלום והבדיקה המקצועית, מכתב הדרישה יישלח למייל שלכם מוכן לשליחה." + rejectedFilesNote(rejectedDemandFiles),
    ...(rejectedDemandFiles.length ? { rejectedFiles: rejectedDemandFiles } : {}),
  });
}

/** The letter itself, behind the client's secure link and only once paid. */
async function handleLegalDemandLetterPage(token: string, env: Env): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const req = await getServiceRequest(env.DB, serviceRequestId);
  if (!req) return new Response("הפנייה המבוקשת לא נמצאה.", { status: 404 });
  // Opens only at COMPLETED: that is set when Oded approves and sends it. PAID means paid but not yet checked.
  if (req.status !== "COMPLETED") {
    return new Response(
      `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>ממתין</title></head>
       <body style="font-family:Heebo,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;text-align:center">
         <h2>המכתב עוד לא שוחרר</h2>
         <p>המכתב נפתח לצפייה לאחר התשלום והבדיקה המקצועית.</p>
       </body></html>`,
      { status: 402, headers: HTML_HEADERS },
    );
  }
  const legalCase = await getLegalCaseByServiceRequestId(env.DB, serviceRequestId);
  if (!legalCase?.letter_storage_key || !env.EVIDENCE_FILES) {
    return new Response("המכתב לא נמצא.", { status: 404 });
  }
  const obj = await env.EVIDENCE_FILES.get(legalCase.letter_storage_key);
  if (!obj) return new Response("המכתב לא נמצא.", { status: 404 });
  return new Response(obj.body, { headers: HTML_HEADERS });
}

/** Admin-only evidence streaming, so recordings can be listened to in place. */
async function handleAdminEvidenceFile(storageKey: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB || !env.EVIDENCE_FILES) return new Response("לא זמין.", { status: 503 });
  const row = await getLegalEvidenceByStorageKey(env.DB, storageKey);
  if (!row) return new Response("לא נמצא.", { status: 404 });
  const obj = await env.EVIDENCE_FILES.get(row.storage_key);
  if (!obj) return new Response("הקובץ לא נמצא.", { status: 404 });
  return new Response(obj.body, {
    headers: {
      "Content-Type": row.mime_type || "application/octet-stream",
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(row.original_filename)}`,
      "Cache-Control": "private, no-store",
    },
  });
}

/** Approve and send: releases the letter link to the client. */
async function handleAdminLegalDemandApprove(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  const serviceRequest = await getServiceRequest(env.DB, id);
  if (!serviceRequest) return new Response("לא נמצא.", { status: 404 });
  if (!["PAID", "WAITING_FOR_CLIENT", "COMPLETED"].includes(serviceRequest.status)) {
    return new Response("אי אפשר לשגר לפני שהתשלום אומת.", { status: 400 });
  }
  const legalCase = await getLegalCaseByServiceRequestId(env.DB, id);
  if (!legalCase) return new Response("לא נמצא מסמך לבקשה הזו.", { status: 404 });

  let portalToken = await getPortalTokenForRequest(env.DB, id);
  if (!portalToken) {
    portalToken = generateSecureToken();
    await insertSecureLink(env.DB, id, portalToken);
  }
  const letterUrl = new URL(`/legal-demand/letter/${portalToken}`, request.url).toString();
  const kind = isLegalDemandKind(legalCase.kind) ? legalCase.kind : "worsened_terms";
  const service = LEGAL_DEMAND_SERVICES[kind];
  const orderNo = await ensureOrderNo(env.DB, id);
  const subject = `${service.labelHe} — מכתב הדרישה שלך מוכן${orderNo ? ` (הזמנה ${orderNo})` : ""} | על האספלט`;
  const revision = await issueRevisionLink(env, request, id, "delivery");
  const emailResult = await sendEmail(env, {
    to: serviceRequest.contact_email,
    subject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <h2>שלום ${escapeHtml(serviceRequest.contact_name)},</h2>
      <p>מכתב הדרישה בהזמנה ${escapeHtml(orderNo ?? legalCase.case_number)} מוכן.</p>
      <p><a href="${letterUrl}" style="display:inline-block;background:#1F5FBF;color:#ffffff;padding:10px 20px;text-decoration:none;border-radius:8px;font-weight:bold">לצפייה והורדה (PDF / Word)</a></p>
      <p>את המכתב שולחים אתם לצד השני. אנחנו לא שולחים אותו במקומכם, וזה לא ייעוץ משפטי.</p>
      ${revision?.html ?? ""}
    </div>`,
  });
  await logEvent(env.DB, {
    requestId: id,
    serviceType: serviceRequest.service_type,
    eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "admin",
    metadata: { action: "approve_legal_demand", to: serviceRequest.contact_email },
  });
  if (!emailResult.ok) return new Response("שליחת המכתב נכשלה. אפשר לנסות שוב.", { status: 502 });
  await markLegalCaseLetterSent(env.DB, legalCase.id);
  await updateServiceRequestStatus(env.DB, id, "COMPLETED");
  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

async function handleSubmitSmallClaimFiling(request: Request, env: Env): Promise<Response> {
  return handleSubmitSmallClaims(request, env, "plaintiff");
}

async function handleSubmitStatementOfDefense(request: Request, env: Env): Promise<Response> {
  return handleSubmitSmallClaims(request, env, "defendant");
}

/** Report page for both small-claims services - reuses the GoReady report renderer & "pending review" gate. */
/** Evidence files larger than this (in total) are listed as "filed separately". */
const EXHIBITS_MAX_TOTAL_BYTES = 40 * 1024 * 1024;

async function handleExhibitsBundle(token: string, role: "plaintiff" | "defendant", request: Request, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const sr = await getServiceRequest(env.DB, serviceRequestId);
  const expectedType = role === "plaintiff" ? "small_claim_filing" : "statement_of_defense";
  if (!sr || sr.service_type !== expectedType) return new Response("הפנייה המבוקשת לא נמצאה.", { status: 404 });
  if (sr.status !== "COMPLETED") return new Response("ספר הנספחים יהיה זמין כשהטיוטה תאושר.", { status: 202 });

  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(sr.payload_json || "{}");
  } catch { }
  const files = (await listCvFiles(env.DB, serviceRequestId)).filter(
    (f) => f.uploaded_by === "client" && !f.mime_type.startsWith("text/html"),
  );
  type FileCat = { name?: string; label?: string; category?: string };
  const cats: FileCat[] = Array.isArray(payload.fileCategories)
    ? (payload.fileCategories as FileCat[])
    : ((payload.aiJob as { facts?: { fileCategories?: FileCat[] } } | undefined)?.facts?.fileCategories ?? []);
  const exhibitLabels = new Map<string, string>();
  for (const c of cats) {
    const label = typeof c?.label === "string" ? c.label.trim() : "";
    // fileCategories falls back to the MIME type when the customer chose nothing; that is not a title.
    if (c?.name && label && !label.includes("/")) exhibitLabels.set(c.name, label);
  }
  let budget = EXHIBITS_MAX_TOTAL_BYTES;
  const exhibits: ExhibitInput[] = [];
  for (const f of files) {
    let bytes: Uint8Array | null = null;
    if (env.CV_FILES && f.file_size <= budget) {
      const obj = await getCvFile(env.CV_FILES, f.storage_key).catch(() => null);
      if (obj) {
        bytes = new Uint8Array(await obj.arrayBuffer());
        budget -= bytes.byteLength;
      }
    }
    // The customer's own category for the file ("קבלה", "התכתבות") beats a camera filename like IMG_2034.
    const label = exhibitLabels.get(f.original_filename);
    exhibits.push({ title: label ? `${label} (${exhibitTitleFromFilename(f.original_filename)})` : exhibitTitleFromFilename(f.original_filename), filename: f.original_filename, mimeType: f.mime_type, bytes });
  }

  const fontUrl = (name: string) => new URL(`/fonts/${name}`, request.url).toString();
  const [regularRes, boldRes] = await Promise.all([
    env.ASSETS.fetch(fontUrl("LiberationSans-Regular.ttf")),
    env.ASSETS.fetch(fontUrl("LiberationSans-Bold.ttf")),
  ]);
  if (!regularRes.ok || !boldRes.ok) return new Response("יצירת ספר הנספחים אינה זמינה כרגע.", { status: 503 });

  const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");
  const self = sr.contact_name || "—";
  const other = str(payload.opposingPartyName) || str(payload.defendantName) || str(payload.plaintiffName) || "—";
  const pdf = await buildExhibitsBundle(
    {
      role,
      claimantName: self,
      respondentName: other,
      generatedAtHe: new Date().toLocaleDateString("he-IL", { timeZone: "Asia/Jerusalem" }),
    },
    exhibits,
    { regular: new Uint8Array(await regularRes.arrayBuffer()), bold: new Uint8Array(await boldRes.arrayBuffer()) },
  );
  return new Response(pdf as unknown as BodyInit, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="exhibits-${role === "plaintiff" ? "claim" : "defense"}.pdf"`,
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

async function handleSmallClaimsReportPage(token: string, env: Env, role: "plaintiff" | "defendant"): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const req = await getServiceRequest(env.DB, serviceRequestId);
  if (!req) return new Response("הפנייה המבוקשת לא נמצאה.", { status: 404 });

  if (req.status !== "COMPLETED") {
    return new Response(
      `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>הטיוטה בבדיקה</title></head><body style="font-family:sans-serif;max-width:640px;margin:60px auto;text-align:center;color:#1e293b">
        <h1>הטיוטה אצלנו</h1>
        <p>הטיוטה עדיין בהכנה במערכת. תקבל/י מייל ברגע שהיא מוכנה.</p>
      </body></html>`,
      { headers: HTML_HEADERS, status: 202 },
    );
  }

  let payload: any = {};
  try {
    payload = JSON.parse(req.payload_json || "{}");
  } catch {
    payload = {};
  }
  if (payload.authored?.kind === "self-authored") {
    const knowledgeService = role === "plaintiff" ? "small-claim-filing" : "statement-of-defense";
    const body = renderSelfAuthoredBody(payload.authored as SelfAuthoredDraft, {
      customerName: req.contact_name,
      // Official form layout, only from what the customer typed (self-authored model).
      form: {
        ...(payload.claimDetails ?? {}),
        plaintiffName: req.contact_name,
        plaintiffCity: payload.myCity,
        plaintiffPhone: req.contact_phone,
        plaintiffEmail: req.contact_email,
        defendantName: payload.opposingPartyName,
        defendantCity: payload.opposingPartyCity,
        claimAmount: payload.claimAmount ? Number(payload.claimAmount) : undefined,
      },
      generalInfoHtml: knowledgeAppendixHtml(knowledgeService, payload.groundingUsed ?? []),
      legalNoticeHtml: formatLegalDisclaimerHtml(escapeHtml),
    });
    const docTitle = role === "plaintiff" ? "כתב תביעה קטנה — מסודר מדברי הלקוח" : "כתב הגנה — מסודר מדברי הלקוח";
    return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${docTitle}</title><style>${SELF_AUTHORED_CSS}</style></head><body style="background:#f8fafc;margin:0">${body}</body></html>`, { headers: HTML_HEADERS });
  }
  const files = await listCvFiles(env.DB, serviceRequestId);
  const analysis: GoReadyAnalysisResult = payload.analysis || generateRuleBasedSmallClaimsDraft(
    role,
    files.map((f) => ({ filename: f.original_filename, mimeType: f.mime_type })),
    payload.freeText || "",
    { myCity: payload.myCity, opposingPartyName: payload.opposingPartyName, opposingPartyCity: payload.opposingPartyCity },
  );

  const reportHtml = renderGoReadyReportPage({
    serviceRequestId: req.id,
    contactName: req.contact_name,
    contactEmail: req.contact_email,
    contactPhone: req.contact_phone,
    createdAt: req.created_at,
    freeText: payload.freeText || "",
    analysis,
    files: files.map((f) => ({ filename: f.original_filename, mimeType: f.mime_type, size: f.file_size })),
    claimAmount: payload.claimAmount ? Number(payload.claimAmount) : undefined,
    documentKind: role === "plaintiff" ? "small-claim-filing" : "statement-of-defense",
    analysisSource: payload.analysisSource || analysis.analysisSource,
  });
  return new Response(reportHtml, { headers: HTML_HEADERS });
}

/** Only action that emails a small-claims client their draft - blocked until payment clears. */
async function handleAdminSmallClaimsApprove(id: string, request: Request, env: Env, role: "plaintiff" | "defendant"): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const expectedType = role === "plaintiff" ? "small_claim_filing" : "statement_of_defense";
  const sr = await getServiceRequest(env.DB, id);
  if (!sr || sr.service_type !== expectedType) return new Response("לא נמצא.", { status: 404 });
  if (sr.status !== "PAID") return new Response("לא ניתן לאשר לפני תשלום.", { status: 400 });

  let token = await getPortalTokenForRequest(env.DB, id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, id, token);
  }
  const pathPrefix = role === "plaintiff" ? "small-claim-filing" : "statement-of-defense";
  const reportUrl = new URL(`/${pathPrefix}/report/${token}`, request.url).toString();
  const docLabel = role === "plaintiff" ? "כתב התביעה הקטנה" : "כתב ההגנה";

  if (sr.contact_email) {
    const deliveryMail = buildDocumentDeliveryEmail({
      customerName: sr.contact_name,
      serviceName: docLabel,
      documentUrl: reportUrl,
      selectedChannel: "small_claim",
      revision: await issueRevisionLink(env, request, id, "delivery"),
    });
    const sent = await sendEmail(env, {
      to: sr.contact_email,
      subject: deliveryMail.subject,
      html: deliveryMail.html,
    });
    if (!sent.ok) return new Response("שליחת המייל ללקוח נכשלה, וההזמנה נשארה פתוחה. אפשר ללחוץ שוב על אישור.", { status: 502 });
  }

  await env.DB.prepare("UPDATE service_requests SET status = 'COMPLETED', updated_at = ?1, delivered_at = COALESCE(delivered_at, ?1) WHERE id = ?2")
    .bind(new Date().toISOString(), id)
    .run();
  await logEvent(env.DB, { requestId: id, serviceType: expectedType, eventType: "ADMIN_ACTION", actorType: "admin", metadata: { action: `approve_${expectedType}` } });

  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

const EMPLOYER_CLAIM_ACCEPTED_TYPES = [
  ...GOREADY_ACCEPTED_TYPES,
  "video/mp4",
  "video/webm",
  "video/quicktime",
];

async function handleSubmitEmployerClaim(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const name = sanitizeHeaderField(form.get("name"), 100);
  const email = sanitizeHeaderField(form.get("email"), 150);
  const phone = sanitizeHeaderField(form.get("phone"), 30);
  const courtVenueRaw = sanitizeHeaderField(form.get("courtVenue"), 40);
  const courtVenue = isCourtVenueId(courtVenueRaw) ? courtVenueRaw : "";
  const courtLocationRaw = sanitizeHeaderField(form.get("courtLocation"), 80);
  const courtLocationEntry = courtVenue ? getCourtLocation(courtVenue, courtLocationRaw) : undefined;
  const freeText = typeof form.get("freeText") === "string" ? (form.get("freeText") as string).replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const hearing = parseHearingIntake(form);
  const hearingSummary = formatHearingForAnalysis(hearing);
  const mediaField = readOptionalMediaUrl(form.get("mediaUrl"));
  if (mediaField instanceof Response) return mediaField;
  const mediaUrl = mediaField.url;
  const files = form.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  const docxExtracted = parseDocxExtractedTextField(form);

  if (!name || !phone || !email) {
    return Response.json({ error: "חסרים פרטי קשר." }, { status: 400 });
  }
  if (!courtVenue) {
    return Response.json({ error: "יש לבחור ערכאה: בית הדין לעבודה, תביעות קטנות או השלום." }, { status: 400 });
  }
  if (!courtLocationEntry) {
    return Response.json({ error: "יש לבחור מקום הגשה מתוך רשימת הערכאה שנבחרה." }, { status: 400 });
  }
  const courtAddressee = formatCourtAddressee(courtVenue, courtLocationEntry);
  let claimAmount: number | undefined;
  if (courtVenue === "small_claims") {
    const amountRaw = sanitizeHeaderField(form.get("claimAmount"), 20);
    const parsedAmount = parseSmallClaimsAmount(amountRaw);
    const amountErr = smallClaimsAmountError(parsedAmount);
    if (amountErr) {
      return Response.json({ error: amountErr }, { status: 400 });
    }
    claimAmount = parsedAmount as number;
  }
  if (files.length === 0) {
    return Response.json({ error: "יש להעלות לפחות קובץ אחד." }, { status: 400 });
  }
  if (files.length > GOREADY_MAX_FILES) {
    return Response.json({ error: `ניתן להעלות עד ${GOREADY_MAX_FILES} קבצים בבקשה אחת.` }, { status: 400 });
  }
  for (const file of files) {
    if (!goreadyListedMime(file, EMPLOYER_CLAIM_ACCEPTED_TYPES) && !file.type.startsWith("video/") && !/\.(mp4|mov|webm)$/i.test(file.name)) {
      return Response.json({ error: `סוג קובץ לא נתמך: ${file.name}` }, { status: 400 });
    }
    if (file.size > GOREADY_MAX_FILE_BYTES) {
      return Response.json({ error: `קובץ גדול מדי: ${file.name}` }, { status: 400 });
    }
  }

  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "employer_claim",
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      documentLanguage: parseDocumentLanguage(form.get("documentLanguage")),
      freeText,
      courtVenue,
      courtVenueLabel: COURT_VENUE_LABELS[courtVenue],
      courtLocation: courtLocationEntry.id,
      courtLocationLabel: courtLocationEntry.label,
      courtOfficialName: courtLocationEntry.officialName,
      courtAddressee,
      claimAmount,
      hearing,
      hearingSummary,
      mediaUrl: mediaUrl || undefined,
    },
  });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "WAITING_MANAGER_APPROVAL");
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "employer_claim",
    eventType: "REQUEST_CREATED",
    actorType: "client",
  });

  const { versionNumber, filesForAnalysis, audioFilenames } = await ingestGoReadyUploads(env, files, serviceRequestId, docxExtracted);
  if (versionNumber === 0) {
    return Response.json({ error: "אף קובץ לא עבר בדיקת תקינות." }, { status: 400 });
  }
  const audioNote = audioListeningNoteHe(audioFilenames);

  const portalToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, portalToken);

  // Analysis runs only after payment (runDeferredAiJobs); the file arrives by email.
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify({
      freeText, courtVenue, courtVenueLabel: COURT_VENUE_LABELS[courtVenue],
      courtLocation: courtLocationEntry.id, courtLocationLabel: courtLocationEntry.label,
      courtOfficialName: courtLocationEntry.officialName, courtAddressee, claimAmount, hearing, hearingSummary,
      mediaUrl: mediaUrl || undefined, audioNote: audioNote || undefined,
      aiJob: { kind: "employer_claim", requirePaid: true, docxExtracted, origin: new URL(request.url).origin, portalToken, versionNumber },
    }), new Date().toISOString(), serviceRequestId)
    .run();

  return Response.json({
    ok: true,
    requestId: serviceRequestId,
    message: "הפרטים נקלטו. אחרי התשלום נכתוב את כתב התביעה, והוא יישלח אליך למייל תוך כמה דקות.",
  });
}

// ---------------------------------------------------------------------------
// Deferred AI jobs. Submission only stores the files and a payload.aiJob; the
// heavy analysis runs here (every minute), after payment where there is one,
// so customers never wait on the page and unpaid submissions cost no AI.
// ---------------------------------------------------------------------------

interface DeferredAiJob {
  kind: "goready" | "small_claims" | "employer_claim" | "right_timing" | "driver_shield" | "cv_polish" | "cv_custom" | "before_sign" | "article" | "doc_revision";
  requirePaid: boolean;
  /** doc_revision: the new text is already stored, only the send is left (a retry must not regenerate). */
  generated?: boolean;
  docxExtracted?: Record<string, string>;
  origin: string;
  portalToken?: string;
  customerId?: string;
  versionNumber?: number;
  role?: "plaintiff" | "defendant";
  facts?: SmallClaimsCaseFacts;
  letterToken?: string;
  storageKey?: string;
  fileType?: string;
  fineAmountHint?: number;
  demeritPointsHint?: number;
  extractedText?: string;
  startedAt?: string;
  attempts?: number;
}

/** Re-reads the CURRENT payload and merges the job result into it (see mergeJobPayload). done=true removes aiJob. */
async function persistJobPayload(env: Env, serviceRequestId: string, updates: Record<string, any>, done: boolean, remove?: string[]): Promise<Record<string, any>> {
  const row = await env.DB.prepare("SELECT payload_json FROM service_requests WHERE id = ?").bind(serviceRequestId).first<{ payload_json: string | null }>();
  const merged = mergeJobPayload(parsePayloadJson(row?.payload_json), updates, { done, remove });
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(merged), new Date().toISOString(), serviceRequestId)
    .run();
  return merged;
}

/** Rebuilds the AI inputs from the stored uploads (R2), the same way the submit path did. */
async function loadDeferredAnalysisFiles(
  env: Env,
  serviceRequestId: string,
  docxExtracted: Record<string, string>,
  mode: "goready" | "basic",
): Promise<{ filesForAnalysis: GoReadyAnalysisFile[]; files: Array<{ name: string; type: string }> }> {
  const rows = (await listCvFiles(env.DB, serviceRequestId)).filter((r) => r.uploaded_by === "client");
  const filesForAnalysis: GoReadyAnalysisFile[] = [];
  const files: Array<{ name: string; type: string }> = [];
  for (const row of rows) {
    const obj = await getCvFile(env.CV_FILES, row.storage_key);
    if (!obj) continue;
    const buffer = await obj.arrayBuffer();
    const mime = row.mime_type || "";
    const file = new File([buffer], row.original_filename, { type: mime });
    files.push({ name: row.original_filename, type: mime });
    if (mode === "basic") {
      const f = buildGoReadyAnalysisFile(file, buffer, docxExtracted);
      if (f) filesForAnalysis.push(f);
      continue;
    }
    if (isAudioMime(mime, row.original_filename) || mime.startsWith("video/")) continue;
    const part = goreadyGeminiPart(file, buffer, mime);
    const f = part && !DOCX_MIME_TYPES.includes(mime) ? part : buildGoReadyAnalysisFile(file, buffer, docxExtracted);
    if (f) filesForAnalysis.push(f);
  }
  return { filesForAnalysis, files };
}

async function finishGoReadyJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<Record<string, any>> {
  const serviceRequestId = sr.id;
  const origin = job.origin;
  const name = sr.contact_name ?? "";
  const email = sr.contact_email ?? "";
  const phone = sr.contact_phone ?? "";
  const customerId = job.customerId;
  const freeText: string = p.freeText ?? "";
  const legalScope: string = p.legalDomain ?? "";
  const mediaUrl: string = p.mediaUrl ?? "";
  const audioNote: string = p.audioNote ?? "";
  const portalToken = job.portalToken ?? "";
  const versionNumber = job.versionNumber ?? 0;
  const { filesForAnalysis, files } = await loadDeferredAnalysisFiles(env, serviceRequestId, job.docxExtracted ?? {}, "goready");
  // Links the customer attached: public pages are read as text, the rest is listed for a manual check.
  const linkUrls: string[] = Array.isArray(p.links) ? p.links : [];
  const transcriptText: string = p.transcriptText ?? "";
  const linkResults: LinkResult[] = await Promise.all(linkUrls.slice(0, 5).map((u) => readLink(u)));
  const extraMaterial = extraMaterialBlock(transcriptText, linkResults);
  const analysisText = extraMaterial ? `${freeText}\n\n${extraMaterial}`.slice(0, 45000) : freeText;
  // Automated legal evidence analysis:
  // Tries Gemini Multimodal first (if API key is present); if absent or failing,
  // immediately falls back to the deterministic legal rule engine so every
  // client submission produces an instant, court-ready legal dossier.
  let analysis: GoReadyAnalysisResult | null = null;
  let aiAlerted = false;
  if (aiConfigured(env)) {
    try {
      // Statutes by the case's legal domain (labor stays the default).
      const statuteKey = /ירוש|עיזבון|צוואה/.test(legalScope || "") ? "goready_inheritance"
        : /נזיק|תאונ|רשלנ/.test(legalScope || "") ? "goready_torts"
          : /אזרח|חוזה|שכירות|צרכ/.test(legalScope || "") ? "goready_civil"
            : "goready";
      const statutes = await getStatutesForService(env.DB, statuteKey, { charsPerLaw: 1500 }).catch(() => []);
      const caseLaw = await caseLawFor(env.DB, statuteKey, `${legalScope || ""} ${freeText}`);
      analysis = await analyzeGoReadySubmission(env, filesForAnalysis, analysisText, legalScope, formatStatutesForPrompt(statutes) + caseLaw.block);
      if (analysis) analysis.groundingUsed = groundingLines(statutes, caseLaw.rows);
      if (analysis) {
        await logEvent(env.DB, {
          requestId: serviceRequestId, customerId, serviceType: "goready",
          eventType: "AI_ANALYSIS_COMPLETED", actorType: "system",
        });
      }
    } catch (e) {
      console.warn("[GoReady] AI analysis failed, falling back to rule engine", e);
      aiAlerted = true;
      await noteGeminiFailure(env, e, `מגיעים מוכנים (${serviceRequestId}) — נפילה לתבנית דטרמיניסטית`, (args) => notifyOpsRecipients(env, args));
      await logEvent(env.DB, {
        requestId: serviceRequestId, customerId, serviceType: "goready",
        eventType: "AI_FALLBACK_USED", actorType: "system", metadata: { error: String(e).slice(0, 300) },
      });
    }
  }

  if (!analysis) {
    analysis = generateRuleBasedGoReadyAnalysis(
      files.map((f) => ({ filename: f.name, mimeType: f.type })),
      analysisText,
      legalScope,
    );
    if (!aiAlerted) {
      await logEvent(env.DB, {
        requestId: serviceRequestId, customerId, serviceType: "goready",
        eventType: "AI_FALLBACK_USED", actorType: "system", metadata: { reason: aiConfigured(env) ? "empty_ai_analysis" : "missing_anthropic_key" },
      }).catch(() => undefined);
      await noteGeminiFailure(
        env,
        new Error(aiConfigured(env) ? "goready empty AI analysis" : "ANTHROPIC_API_KEY missing"),
        `מגיעים מוכנים (${serviceRequestId}) — נפילה לתבנית דטרמיניסטית`,
        (args) => notifyOpsRecipients(env, args),
      ).catch(() => undefined);
    }
  }

  const goReadyFallbackUsed = (analysis.analysisSource || "rule-based") !== "claude";

  // What was scanned, shown at the top of the status report: files, links (read or left for a manual check), the pasted transcript, the legal sources.
  const sourcesScanned = {
    files: files.map((f) => f.name),
    links: linkResults.map((l) => ({ url: l.url, status: l.status, reason: l.reason, chars: l.chars })),
    transcript: transcriptText.trim().length > 0,
    legal: analysis.groundingUsed ?? [],
  };

  // Persist full analysis & timestamp directly into D1 service_requests payload
  const updatedPayload = {
    freeText,
    legalDomain: legalScope,
    mediaUrl: mediaUrl || undefined,
    links: linkUrls.length ? linkUrls : undefined,
    transcriptText: transcriptText || undefined,
    sourcesScanned,
    analysis,
    analysisSource: analysis.analysisSource || "rule-based",
    aiFallbackUsed: goReadyFallbackUsed,
    ...(goReadyFallbackUsed ? { aiFallbackAt: new Date().toISOString() } : {}),
    audioNote: audioNote || undefined,
    reportGeneratedAt: new Date().toISOString(),
  };
  // Status intentionally NOT touched here - stays AWAITING_PAYMENT (or PAID,
  // if payment already landed) until the admin reviews this analysis and
  // clicks "approve and send" (handleAdminGoReadyApprove below). Nothing
  // past this point may email the client the analysis itself.
  await persistJobPayload(env, serviceRequestId, updatedPayload, true);

  const reportUrl = new URL(`/goready/report/${portalToken}`, origin).toString();
  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, origin).toString();

  const aiAnalysisHtml = `
    <hr />
    <div style="background:#fffbea; border:1px solid #f5d78e; border-radius:8px; padding:12px;">
      <p style="margin:0 0 8px; font-weight:bold; color:#92620a;">🤖 ריכוז ראיות ותחשיב שהופקו אוטומטית</p>
      <p><strong>תקציר:</strong> ${escapeHtml(analysis.summary)}</p>
      ${analysis.timeline?.length ? `<p><strong>ציר זמן:</strong></p><ul>${analysis.timeline.map(t => `<li>${escapeHtml(t.date)}: ${escapeHtml(t.event)}</li>`).join("")}</ul>` : ""}
      ${analysis.contradictions?.length ? `<p><strong>סתירות אפשריות:</strong></p><ul>${analysis.contradictions.map(c => `<li>${escapeHtml(c.description)} (${escapeHtml(c.evidenceRefs)})</li>`).join("")}</ul>` : ""}
      ${analysis.financialClaims?.length ? `<p><strong>תחשיב כספי של רכיבי התביעה:</strong></p><ul>${analysis.financialClaims.map(f => `<li><strong>${escapeHtml(f.claimType)}:</strong> ${escapeHtml(f.calculatedAmount)} (עילה: ${escapeHtml(f.legalGround)}, בסיס: ${escapeHtml(f.basis)})</li>`).join("")}</ul>` : ""}
      <p style="margin-top:12px;"><a href="${reportUrl}" style="background:#d97706; color:#fff; padding:8px 16px; text-decoration:none; border-radius:6px; font-weight:bold; display:inline-block;">צפייה בריכוז הראיות המלא (PDF)</a></p>
    </div>`;

  // 1. Notify Admin (Oded)
  const goReadyAdminSubject = `ריכוז ראיות מוכן - מגיעים מוכנים: ${name}`;
  const emailResult = await notifyOpsRecipients(env, {
    replyTo: email,
    subject: goReadyAdminSubject,
    html: `
      <div dir="rtl" style="font-family: sans-serif;">
        <h2>ריכוז ראיות חדש הופק אוטומטית - מגיעים מוכנים</h2>
        <p><strong>שם:</strong> ${escapeHtml(name)}</p>
        <p><strong>טלפון:</strong> ${escapeHtml(phone)}</p>
        <p><strong>אימייל:</strong> ${escapeHtml(email)}</p>
        <p><strong>מספר קבצים שהועלו:</strong> ${versionNumber}</p>
        ${audioNote ? `<p style="background:#f1f5f9;padding:10px;border-radius:8px;"><strong>שמע בפנייה (אין תמלול):</strong> ${escapeHtml(audioNote)}</p>` : ""}
        <p><strong>הערות חופשיות מהלקוח:</strong><br>${escapeHtml(freeText) || "-"}</p>
        ${mediaUrlEmailRow(mediaUrl)}
        <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a> | <a href="${reportUrl}">צפייה בדוח המשפטי המוכן (PDF)</a></p>
        ${aiAnalysisHtml}
      </div>`,
  });
  if (emailResult.ok) await applyServiceGmailLabel(env, "goready", goReadyAdminSubject);
  await notifyOpsRecipients(env, { subject: goReadyAdminSubject, html: `<div dir="rtl">פניית מגיעים מוכנים חדשה: ${escapeHtml(name)} — <a href="${adminUrl}">ניהול</a></div>`, replyTo: email });

  // The report is NOT emailed to the client here. GoReady's own page
  // promises "עודד מאשר לפני שאתם מקבלים חוות דעת" - the client only gets
  // the analysis after (a) payment clears and (b) the admin explicitly
  // reviews and clicks "approve and send" (handleAdminGoReadyApprove),
  // which is the only place that emails this report to a client.
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "goready",
    eventType: "AI_ANALYSIS_READY_FOR_REVIEW",
    actorType: "system",
  });
  return updatedPayload;
}

async function finishSmallClaimsJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<Record<string, any>> {
  const serviceRequestId = sr.id;
  const origin = job.origin;
  const role = job.role ?? "plaintiff";
  const serviceType = role === "plaintiff" ? "small_claim_filing" : "statement_of_defense";
  const knowledgeService = role === "plaintiff" ? "small-claim-filing" : "statement-of-defense";
  const name = sr.contact_name ?? "";
  const email = sr.contact_email ?? "";
  const phone = sr.contact_phone ?? "";
  const customerId = job.customerId;
  const freeText: string = p.freeText ?? "";
  const myCity: string = p.myCity ?? "";
  const opposingPartyName: string = p.opposingPartyName ?? "";
  const opposingPartyCity: string = p.opposingPartyCity ?? "";
  const claimAmount: number | undefined = p.claimAmount ? Number(p.claimAmount) : undefined;
  const serviceDate: string = p.serviceDate ?? "";
  const mediaUrl: string = p.mediaUrl ?? "";
  const courtLocationEntry = p.courtLocation ? { id: p.courtLocation as string, label: (p.courtLocationLabel ?? "") as string } : undefined;
  const courtVenueBasis = parseVenueBasis(p.courtVenueBasis);
  const facts: SmallClaimsCaseFacts = job.facts ?? { myCity, opposingPartyName, opposingPartyCity, claimAmount };
  const { filesForAnalysis, files } = await loadDeferredAnalysisFiles(env, serviceRequestId, job.docxExtracted ?? {}, "basic");
  // "The customer writes, the system organizes" (section 20 of the Bar Association Law):
  // the AI only edits and orders the customer's own words; no legal arguments are added.
  const factsWithFiles: SmallClaimsCaseFacts = { ...facts, fileCategories: facts.fileCategories ?? files.map((f) => ({ name: f.name, category: "file", label: f.type })) };
  const authored: SelfAuthoredDraft = aiConfigured(env)
    ? await generateSelfAuthoredDraft(env, role, filesForAnalysis, freeText, factsWithFiles)
    : ruleBasedSelfAuthoredDraft(role, freeText, factsWithFiles);
  const smallClaimsFallbackUsed = authored.source !== "claude";
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType,
    eventType: smallClaimsFallbackUsed ? "AI_FALLBACK_USED" : "AI_ANALYSIS_COMPLETED",
    actorType: "system",
    metadata: { analysisSource: authored.source },
  });
  if (smallClaimsFallbackUsed) {
    await noteGeminiFailure(
      env,
      new Error(`${serviceType} fell back to ${authored.source}`),
      `${role === "plaintiff" ? "תביעה קטנה" : "כתב הגנה"} (${serviceRequestId}) — נפילה לתבנית דטרמיניסטית`,
      (args) => notifyOpsRecipients(env, args),
    ).catch(() => undefined);
  }
  // General information only (public sources list), never fed to the drafting step.
  const statutes = await getStatutesForService(env.DB, serviceType, { charsPerLaw: 300 }).catch(() => []);
  const groundingUsed = groundingLines(statutes, []);

  const updatedPayload = {
    freeText, myCity, opposingPartyName, opposingPartyCity,
    claimAmount: claimAmount != null ? String(claimAmount) : "",
    serviceDate,
    mediaUrl: mediaUrl || undefined,
    courtLocation: courtLocationEntry?.id,
    courtLocationLabel: courtLocationEntry?.label,
    courtVenueBasis,
    authored,
    groundingUsed,
    analysisSource: authored.source,
    aiFallbackUsed: smallClaimsFallbackUsed,
    ...(smallClaimsFallbackUsed ? { aiFallbackAt: new Date().toISOString() } : {}),
    reportGeneratedAt: new Date().toISOString(),
  };
  // Status intentionally NOT touched here - stays AWAITING_PAYMENT (or PAID)
  // until the admin reviews and clicks "approve and send" below. Nothing
  // past this point may email the client the draft itself.
  await persistJobPayload(env, serviceRequestId, updatedPayload, true);

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, origin).toString();
  const subject = role === "plaintiff"
    ? `בקשה חדשה להגשת תביעה קטנה - ${name}`
    : `בקשה חדשה לכתב הגנה בתביעה קטנה - ${name}`;
  await notifyOpsRecipients(env, {
    replyTo: email,
    subject,
    html: `<div dir="rtl" style="font-family: sans-serif;">
      <h2>${escapeHtml(subject)}</h2>
      <p><strong>שם:</strong> ${escapeHtml(name)}</p>
      <p><strong>טלפון:</strong> ${escapeHtml(phone)}</p>
      <p><strong>אימייל:</strong> ${escapeHtml(email)}</p>
      <p><strong>עיר המבקש/ת:</strong> ${escapeHtml(myCity) || "-"}</p>
      <p><strong>צד שכנגד:</strong> ${escapeHtml(opposingPartyName) || "-"} (${escapeHtml(opposingPartyCity) || "-"})</p>
      ${claimAmount != null ? `<p><strong>סכום נטען:</strong> ${claimAmount} ₪</p>` : ""}
      ${courtLocationEntry ? `<p><strong>שלוחה משוערת:</strong> ${escapeHtml(courtLocationEntry.label)}</p>` : ""}
      ${venueBasisLine(courtVenueBasis) ? `<p>${escapeHtml(venueBasisLine(courtVenueBasis)!)}</p>` : ""}
      ${serviceDate ? `<p><strong>מועד המצאת כתב התביעה:</strong> ${escapeHtml(serviceDate)}</p>` : ""}
      ${mediaUrlEmailRow(mediaUrl)}
      <p><strong>הערות:</strong><br>${escapeHtml(freeText) || "-"}</p>
      <p><strong>הסעיפים (מסודרים מדברי הלקוח):</strong></p>
      <ol>${authored.paragraphs.slice(0, 6).map((x) => `<li>${escapeHtml(x.text)}</li>`).join("")}</ol>
      ${authored.removed.length ? `<p><strong>הוסרו ${authored.removed.length} סעיפים</strong> עם ניסוח משפטי שהלקוח לא כתב.</p>` : ""}
      <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
    </div>`,
  });
  await applyServiceGmailLabel(env, serviceType, subject);
  await logEvent(env.DB, { requestId: serviceRequestId, customerId, serviceType, eventType: "AI_ANALYSIS_READY_FOR_REVIEW", actorType: "system" });
  return updatedPayload;
}

/** "Before you sign": quotes from the contract per topic next to what the customer wrote was agreed. */
async function finishBeforeSignJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<Record<string, any>> {
  const bs = await getBeforeSignRequestByServiceRequestId(env.DB, sr.id);
  if (!bs) throw new Error("before-sign request missing");
  const docs = await listBeforeSignDocuments(env.DB, bs.id);
  const contractText = docs.map((d) => d.extracted_text ?? "").filter(Boolean).join("\n\n");
  const said: Record<string, string> = {
    "שכר בסיס": [bs.salary_base ? `${bs.salary_base} ${bs.salary_currency ?? ""}`.trim() : "", p.salaryModel ? `מבנה שכר: ${p.salaryModel}` : ""].filter(Boolean).join(" · "),
    "עמלות ובונוסים": bs.commission_summary ?? "",
    "רכב": [bs.vehicle_terms ?? "", p.vehicleClause ?? ""].filter(Boolean).join(" · "),
    "שעות עבודה": bs.benefits_summary ?? "",
    "סיום העסקה והודעה מוקדמת": p.noticePeriod ?? "",
    "אי-תחרות": p.nonCompete ?? "",
    "קיזוז או החזר עמלות": p.commissionClawback ?? "",
    "עוד דברים שכתבתם": bs.additional_context ?? "",
  };
  const compare: ContractComparison = await compareContract(env, contractText, said);
  const { aiJob: _drop, ...rest } = p;
  const next = { ...rest, compare, compareAt: new Date().toISOString() };
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?").bind(JSON.stringify(next), new Date().toISOString(), sr.id).run();
  await getOrCreateReport(env.DB, bs.id, DISCLAIMER_VERSION);
  const gaps = compare.rows.filter((r) => r.status === "different");
  const adminUrl = new URL(`/admin/requests/${sr.id}`, job.origin).toString();
  await notifyOpsRecipients(env, {
    subject: `לפני שחותמים — ההשוואה מוכנה לשליחה — ${sr.contact_name ?? ""}`,
    html: `<div dir="rtl" style="font-family:sans-serif"><p>ההשוואה האוטומטית מוכנה (${compare.source === "claude" ? "Claude" : "בלי טקסט חוזה — כל הנושאים 'לא נבדקו'"}). ${gaps.length} נושאים עם פער.</p>
      <ul>${gaps.map((g) => `<li><strong>${escapeHtml(g.topic)}:</strong> ${escapeHtml(g.gap ?? "")}</li>`).join("")}</ul>
      <p>אין לכתוב חוות דעת. לשליחה: כפתור "פרסום הדוח" באזור הניהול.</p><p><a href="${adminUrl}">פתיחת הבקשה</a></p></div>`,
  }).catch(() => null);
  return next;
}

async function finishEmployerClaimJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<Record<string, any>> {
  const serviceRequestId = sr.id;
  const origin = job.origin;
  const name = sr.contact_name ?? "";
  const email = sr.contact_email ?? "";
  const phone = sr.contact_phone ?? "";
  const freeText: string = p.freeText ?? "";
  const courtVenue = p.courtVenue as CourtVenueId;
  const courtLocationEntry = { id: p.courtLocation as string, label: (p.courtLocationLabel ?? "") as string, officialName: (p.courtOfficialName ?? "") as string };
  const courtAddressee: string = p.courtAddressee ?? "";
  const claimAmount: number | undefined = p.claimAmount ?? undefined;
  const hearing = p.hearing;
  const hearingSummary: string = p.hearingSummary ?? "";
  const mediaUrl: string = p.mediaUrl ?? "";
  const audioNote: string = p.audioNote ?? "";
  const portalToken = job.portalToken ?? "";
  const versionNumber = job.versionNumber ?? 0;
  const { filesForAnalysis, files } = await loadDeferredAnalysisFiles(env, serviceRequestId, job.docxExtracted ?? {}, "goready");
  const domainNote = `${courtAddressee}. תחום: יחסי עובד-מעביד.${claimAmount ? ` סכום נטען: ${claimAmount} ₪.` : ""} ${freeText}${hearingSummary ? `\n\n${hearingSummary}` : ""}`;
  let analysis: GoReadyAnalysisResult | null = null;
  let employerAiErr: unknown = null;
  if (aiConfigured(env)) {
    try {
      const statutes = await getStatutesForService(env.DB, "employer_claim", { charsPerLaw: 1500 }).catch(() => []);
      const caseLaw = await caseLawFor(env.DB, "employer_claim", domainNote);
      analysis = await analyzeGoReadySubmission(env, filesForAnalysis, domainNote, "עבודה", formatStatutesForPrompt(statutes) + caseLaw.block);
      if (analysis) analysis.groundingUsed = groundingLines(statutes, caseLaw.rows);
    } catch (e) {
      employerAiErr = e;
      console.warn("[employer-claim] AI analysis failed", e);
    }
  }
  if (!analysis) {
    analysis = generateRuleBasedGoReadyAnalysis(
      files.map((f) => ({ filename: f.name, mimeType: f.type })),
      domainNote,
      "עבודה",
    );
  }
  const employerFallbackUsed = (analysis.analysisSource || "rule-based") !== "claude";
  if (employerFallbackUsed) {
    await logEvent(env.DB, {
      requestId: serviceRequestId,
      customerId: job.customerId,
      serviceType: "employer_claim",
      eventType: "AI_FALLBACK_USED",
      actorType: "system",
      metadata: { error: employerAiErr ? String(employerAiErr).slice(0, 300) : "missing_or_empty_ai" },
    }).catch(() => undefined);
    await noteGeminiFailure(
      env,
      employerAiErr ?? new Error("employer_claim fell back to rule-based"),
      `תביעה מול מעסיק (${serviceRequestId}) — נפילה לתבנית דטרמיניסטית`,
      (args) => notifyOpsRecipients(env, args),
    ).catch(() => undefined);
  }

  const updatedPayload = {
    freeText,
    courtVenue,
    courtVenueLabel: COURT_VENUE_LABELS[courtVenue],
    courtLocation: courtLocationEntry.id,
    courtLocationLabel: courtLocationEntry.label,
    courtOfficialName: courtLocationEntry.officialName,
    courtAddressee,
    claimAmount,
    hearing,
    hearingSummary,
    mediaUrl: mediaUrl || undefined,
    analysis,
    analysisSource: analysis.analysisSource || "rule-based",
    aiFallbackUsed: employerFallbackUsed,
    ...(employerFallbackUsed ? { aiFallbackAt: new Date().toISOString() } : {}),
    audioNote: audioNote || undefined,
    reportGeneratedAt: new Date().toISOString(),
  };
  // Stays PAID until Oded approves (handleAdminGoReadyApprove handles employer_claim too).
  await persistJobPayload(env, serviceRequestId, updatedPayload, true);

  const reportUrl = new URL(`/goready/report/${portalToken}`, origin).toString();
  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, origin).toString();
  const subject = `זכויות לסוכן שטח — תיק חדש — ${name} (${COURT_VENUE_LABELS[courtVenue]}, ${courtLocationEntry.label})`;
  const html = `
    <div dir="rtl" style="font-family:sans-serif;">
      <h2>תיק חדש: זכויות לסוכן שטח</h2>
      <p><strong>שם:</strong> ${escapeHtml(name)}</p>
      <p><strong>טלפון:</strong> ${escapeHtml(phone)}</p>
      <p><strong>אימייל:</strong> ${escapeHtml(email)}</p>
      <p><strong>ערכאה:</strong> ${escapeHtml(COURT_VENUE_LABELS[courtVenue])}</p>
      <p><strong>מקום:</strong> ${escapeHtml(courtLocationEntry.label)}</p>
      <p><strong>כותרת מכתב:</strong> ${escapeHtml(courtAddressee)}</p>
      ${claimAmount != null ? `<p><strong>סכום נטען:</strong> ${claimAmount} ₪</p>` : ""}
      ${hearingHasContent(hearing) ? `<pre style="white-space:pre-wrap;font-size:13px;background:#f8fafc;padding:12px;border-radius:8px;">${escapeHtml(hearingSummary)}</pre>` : ""}
      <p><strong>קבצים:</strong> ${versionNumber}</p>
      ${audioNote ? `<p><strong>שמע (אין תמלול):</strong> ${escapeHtml(audioNote)}</p>` : ""}
      ${mediaUrlEmailRow(mediaUrl)}
      <p><a href="${adminUrl}">ניהול</a> | <a href="${reportUrl}">כתב תביעה</a></p>
    </div>`;
  const quickApprove = linkSigningKey(env)
    ? new URL(await signQuickApprovePath(linkSigningKey(env), serviceRequestId), origin).toString()
    : adminUrl;
  await notifyOpsRecipients(env, {
    subject: `${subject} — ממתין לאישורך`,
    html: html.replace("</div>", `<p style="margin:18px 0"><a href="${quickApprove}" style="background:#1a2a4a;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">קריאה ואישור שליחה ללקוח</a></p></div>`),
    replyTo: email,
  });
  return updatedPayload;
}

/** Another request is writing this report right now: look again next minute, without using up an attempt. */
class ReportBusyError extends Error {}

/** Right timing after payment: generate and auto-deliver to the customer immediately. */
async function finishRightTimingJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<void> {
  const row = await getRightTimingByServiceRequestId(env.DB, sr.id);
  if (!row) throw new Error("right timing row missing");
  const { out } = await autoDeliverRightTiming(env, job.origin || PUBLIC_SITE_ORIGIN, row);
  if (out.reportStatus === "processing") throw new ReportBusyError("right-timing report is being written by another run");
  // Keep the job alive until the report is ready: a temporary fallback / unverified astrology text is retried
  // (the runner stops after DEFERRED_JOB_MAX_ATTEMPTS and alerts Oded).
  if (out.reportStatus !== "ready") throw new Error(`right-timing report not ready (${out.reportStatus ?? "unknown"})`);
  const { aiJob: _drop, ...rest } = p;
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify(rest), new Date().toISOString(), sr.id).run();
  const adminUrl = `${job.origin.replace(/\/$/, "")}/admin/right-timing/${row.id}`;
  const ok = Boolean(out.aiDiagnosis);
  await notifyOpsRecipients(env, {
    subject: `בצומת החלטות — ${ok ? "נמסר אוטומטית ללקוח" : "דורש השלמה ידנית"} — ${row.customer_full_name}`,
    html: `<div dir="rtl" style="font-family:sans-serif"><p>${ok ? "הדוח הופק ונמסר אוטומטית ללקוח." : "הניתוח האוטומטי לא הצליח. יש לבדוק."}</p><p><a href="${adminUrl}">פתיחת הדוח</a></p></div>`,
  });
}

const CV_CUSTOM_STUCK_MS = 30 * 60 * 1000;

/**
 * A cv_custom approve that died mid-production (Worker killed, browser rendering hung) leaves the order
 * IN_PROGRESS with no way back. After 30 minutes it returns to WAITING_FOR_CLIENT so the customer can approve again.
 * Orders with a queued aiJob (a revision in progress is PAID, not IN_PROGRESS) are not touched.
 */
async function resetStuckCvCustomOrders(env: Env): Promise<number> {
  const cutoff = new Date(Date.now() - CV_CUSTOM_STUCK_MS).toISOString();
  const res = await env.DB.prepare(
    "UPDATE service_requests SET status = 'WAITING_FOR_CLIENT', payload_json = json_remove(payload_json, '$.approveStartedAt'), updated_at = ? WHERE service_type LIKE 'cv_custom%' AND status = 'IN_PROGRESS' AND json_extract(payload_json, '$.approveStartedAt') IS NOT NULL AND json_extract(payload_json, '$.approveStartedAt') < ? AND json_extract(payload_json, '$.aiJob.kind') IS NULL",
  ).bind(new Date().toISOString(), cutoff).run();
  return Number(res.meta?.changes ?? 0);
}

/** A cron run is cut by Cloudflare after 15 minutes, so an older claim is a dead run and never a second live one. */
const DEFERRED_JOB_STALE_MS = 15 * 60 * 1000;
const DEFERRED_JOB_MAX_ATTEMPTS = 3;
/** A run slower than this still delivers, but Oded gets an alert (QA 18.12.2026). The strongest model needs several minutes for a full CV or report. */
const DEFERRED_JOB_SLOW_MS = 8 * 60 * 1000;
/** Paid non-CV document whose automatic production failed for good. TODO: ניסוח ממתין לאישור עודד. */
const PAID_JOB_FINAL_FAILURE_EMAIL_TEXT =
  "הכנת המסמך שהזמנת נתקלה בתקלה טכנית ולא הושלמה אוטומטית. קיבלנו התראה ואנחנו מטפלים בזה ידנית. נעדכן אותך במייל, ואפשר לראות את המצב בכל רגע בעמוד ההזמנה.";

/** Every minute: run pending AI jobs (paid ones, or ones without a payment gate). */
async function runDeferredAiJobs(env: Env): Promise<void> {
  if (!env.DB) return;
  await resetStuckCvCustomOrders(env).catch((e) => console.warn("[cv_custom] stuck sweep failed", e));
  const { results } = await env.DB.prepare(
    // Unpaid gated jobs are filtered here, not in the loop: otherwise 20 old unpaid previews
    // (articles are written before payment) would fill the window and starve paid jobs.
    `SELECT * FROM service_requests WHERE json_extract(payload_json, '$.aiJob.kind') IS NOT NULL
       AND (COALESCE(json_extract(payload_json, '$.aiJob.requirePaid'), 0) = 0 OR status IN ('PAID', 'IN_PROGRESS', 'COMPLETED', 'WAITING_FOR_CLIENT'))
     ORDER BY created_at ASC LIMIT 20`,
  ).all<ServiceRequestRow>();
  let ran = 0;
  for (const sr of results ?? []) {
    if (ran >= 2) break;
    let p: Record<string, any>;
    try {
      p = JSON.parse(sr.payload_json || "{}");
    } catch {
      continue;
    }
    const job = p.aiJob as DeferredAiJob | undefined;
    if (!job) continue;
    const paid = ["PAID", "IN_PROGRESS", "COMPLETED", "WAITING_FOR_CLIENT"].includes(sr.status);
    if (job.requirePaid && !paid) continue;
    if (job.startedAt && Date.now() - Date.parse(job.startedAt) < DEFERRED_JOB_STALE_MS) continue;
    // QA 18.12.2026: a run that dies without throwing (Worker killed, timeout) never reached the catch
    // below, so it was re-claimed every 10 minutes forever, with no alert and no word to the customer.
    if ((job.attempts ?? 0) >= DEFERRED_JOB_MAX_ATTEMPTS) {
      ran++;
      await failDeferredAiJob(env, sr, p, job, job.attempts ?? DEFERRED_JOB_MAX_ATTEMPTS, `timeout: no result after ${job.attempts} runs`);
      continue;
    }
    const attempts = (job.attempts ?? 0) + 1;
    const prevStartedAt = job.startedAt ?? "";
    const claimed = { ...p, aiJob: { ...job, startedAt: new Date().toISOString(), attempts } };
    const claimRes = await env.DB.prepare(
      "UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ? AND json_extract(payload_json, '$.aiJob.kind') = ? AND COALESCE(json_extract(payload_json, '$.aiJob.startedAt'), '') = ?",
    )
      .bind(JSON.stringify(claimed), new Date().toISOString(), sr.id, job.kind, prevStartedAt)
      .run();
    if (claimRes.meta && Number(claimRes.meta.changes ?? 1) === 0) continue;
    ran++;
    const runStarted = Date.now();
    try {
      const done =
        job.kind === "goready" ? await finishGoReadyJob(env, sr, p, job)
          : job.kind === "small_claims" ? await finishSmallClaimsJob(env, sr, p, job)
            : job.kind === "right_timing" ? await finishRightTimingJob(env, sr, p, job)
              : job.kind === "driver_shield" ? await finishDriverShieldJob(env, sr, p, job)
                : job.kind === "cv_polish" ? await finishCvPolishJob(env, sr, p, job)
                  : job.kind === "cv_custom" ? await finishCvCustomJob(env, sr, p, job)
                    : job.kind === "before_sign" ? await finishBeforeSignJob(env, sr, p, job)
                      : job.kind === "article" ? await finishArticleJob(env, sr, p, job)
                        : job.kind === "doc_revision" ? await finishDocRevisionJob(env, sr, p, job)
                          : await finishEmployerClaimJob(env, sr, p, job);
      // The finisher wrote the full payload without aiJob; nothing else to clear.
      void done;
      // Per-order record of how long production took; a slow run alerts Oded (QA 18.12.2026).
      const ms = Date.now() - runStarted;
      await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(payload_json, '$.aiJobLastRun', json(?)) WHERE id = ?")
        .bind(JSON.stringify({ kind: job.kind, ms, attempts, at: new Date().toISOString() }), sr.id).run().catch(() => undefined);
      if (ms > DEFERRED_JOB_SLOW_MS) {
        await notifyOpsRecipients(env, {
          subject: `הפקה איטית — ${job.kind} — ${Math.round(ms / 1000)} שניות`,
          html: `<div dir="rtl">הבקשה ${escapeHtml(sr.id)} הופקה, אבל לקח ${Math.round(ms / 1000)} שניות (ניסיון ${attempts}).</div>`,
        }).catch(() => undefined);
      }
    } catch (e) {
      if (e instanceof ReportBusyError) {
        // Without this the order waited DEFERRED_JOB_STALE_MS for nothing (first real purchase, 28.12.2026).
        await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(json_remove(payload_json, '$.aiJob.startedAt'), '$.aiJob.attempts', ?) WHERE id = ? AND json_extract(payload_json, '$.aiJob.startedAt') = ?")
          .bind(attempts - 1, sr.id, claimed.aiJob.startedAt).run().catch((err) => console.warn("[deferred-ai] release failed", sr.id, err));
        continue;
      }
      console.error(`[deferred-ai] ${job.kind} ${sr.id} failed (attempt ${attempts})`, e);
      if (attempts >= DEFERRED_JOB_MAX_ATTEMPTS) await failDeferredAiJob(env, sr, p, job, attempts, String(e));
      else {
        // The run ended, so the claim need not age out: the customer waits 2 minutes for the second try, and 10 for the
        // last one (time for an outage to pass). The claim time is moved back so that it goes stale at that moment.
        const retryInMs = (attempts === 1 ? 2 : 10) * 60 * 1000;
        await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(payload_json, '$.aiJob.startedAt', ?) WHERE id = ? AND json_extract(payload_json, '$.aiJob.startedAt') = ?")
          .bind(new Date(Date.now() - DEFERRED_JOB_STALE_MS + retryInMs).toISOString(), sr.id, claimed.aiJob.startedAt).run()
          .catch((err) => console.warn("[deferred-ai] retry time failed", sr.id, err));
      }
    }
  }
}

/** Final failure of an AI job: stop retrying, tell a paying customer once, alert Oded. */
async function failDeferredAiJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob, attempts: number, errText: string): Promise<void> {
  // Re-read: the job may have stored a newer text before it failed; do not overwrite it with the stale snapshot.
  let base: Record<string, any> = p;
  try { base = JSON.parse((await getServiceRequest(env.DB, sr.id))?.payload_json || "{}"); } catch { }
  const isCvKind = job.kind === "cv_polish" || job.kind === "cv_custom";
  const failedAt = new Date().toISOString();
  const { aiJob: _drop, ...rest } = base;
  await env.DB.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
    .bind(JSON.stringify({
      ...rest,
      aiJobFailed: errText.slice(0, 300),
      // The view page of a custom CV shows CV_CUSTOM_FAILURE_VIEW_TEXT while this flag is set.
      ...(job.kind === "cv_custom" ? { generationFailed: true, generationFailedAt: failedAt } : {}),
    }), failedAt, sr.id).run();
  // The customer is told once (a failed job must not stay silent). QA 18.12.2026: paid legal
  // documents too — before, only CV customers got this email.
  if ((isCvKind || job.requirePaid) && sr.contact_email && !base.customerFailureNoticeAt) {
    const mailRes = await sendEmail(env, {
      to: sr.contact_email,
      subject: isCvKind ? "עדכון לגבי קורות החיים שלך | על האספלט" : "עדכון לגבי ההזמנה שלך | על האספלט",
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px"><p>שלום ${escapeHtml(sr.contact_name ?? "")},</p><p>${escapeHtml(isCvKind ? CV_POLISH_FINAL_FAILURE_EMAIL_TEXT : PAID_JOB_FINAL_FAILURE_EMAIL_TEXT)}</p></div>`,
    }).catch(() => ({ ok: false }) as { ok: boolean });
    if (mailRes.ok) {
      await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(payload_json, '$.customerFailureNoticeAt', ?) WHERE id = ?")
        .bind(failedAt, sr.id).run().catch(() => undefined);
    }
  }
  // A failed free revision: the stored text can be sent with Oded's one-tap link (aiJob is gone now).
  const approve = job.kind === "doc_revision" && linkSigningKey(env)
    ? new URL(await signQuickApprovePath(linkSigningKey(env), sr.id), job.origin || PUBLIC_SITE_ORIGIN).toString()
    : "";
  await notifyOpsRecipients(env, {
    subject: `עיבוד AI נכשל ${attempts} פעמים — ${job.kind} — ${sr.contact_name ?? sr.id}`,
    html: `<div dir="rtl">הבקשה ${escapeHtml(sr.id)} לא עובדה אוטומטית. יש לטפל ידנית באזור הניהול.<br>${escapeHtml(errText.slice(0, 300))}${approve ? `<br><a href="${escapeHtml(approve)}">שליחה ללקוח של הטקסט השמור (קליק אחד)</a>` : ""}</div>`,
  });
}

/** Driver shield after payment: read the ticket, draft the appeal, send it to Oded for approval. */
async function finishDriverShieldJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<void> {
  const serviceRequestId = sr.id;
  const name = sr.contact_name ?? "";
  const phone = sr.contact_phone ?? "";
  const email = sr.contact_email ?? "";
  const customerId = job.customerId;
  const notes: string = p.notes ?? "";
  const fileName: string = p.fileName ?? "";
  const ticketTypeHint: string = p.ticketTypeHint ?? "";
  const ticketTypeOther: string = p.ticketTypeOther ?? "";
  const appealTrack: "police" | "municipal" = p.appealTrack === "municipal" ? "municipal" : "police";
  const authorityHint: string = p.authorityHint ?? "";
  // Optional: rows from before the police / municipal split do not have these.
  let requestType: string = p.requestType ?? "";
  const policeNoticeKind: string = p.policeNoticeKind ?? "";
  // X4 stage 8: only set on the driver_transfer route (validated at submit).
  const actualDriverName: string = p.actualDriverName ?? "";
  const actualDriverId: string = p.actualDriverId ?? "";
  const actualDriverAddress: string = p.actualDriverAddress ?? "";
  const paidViaApp = p.paidViaApp === "1";
  const validPermit = p.validPermit === "1";
  const vehiclePlate: string = p.vehiclePlate ?? "";
  const employerName: string = p.employerName ?? "";
  const incidentContext: string = p.incidentContext ?? "";
  const driverLicenseYears: string = p.driverLicenseYears ?? "";
  const ticketNumberHint: string = p.ticketNumberHint ?? "";
  const mediaUrl: string = p.mediaUrl ?? "";
  const fineAmountHint = Number(job.fineAmountHint);
  const demeritPointsHint = Number(job.demeritPointsHint);
  const letterToken = job.letterToken ?? "";
  const evidenceFiles: Array<{ category: string; fileName: string; storageKey: string; size: number }> =
    p.evidenceFilesJson ? JSON.parse(p.evidenceFilesJson) : [];
  const EVIDENCE_LABELS: Record<string, string> = { photos: "תמונות וראיות מהשטח", video: "וידאו / מצלמת דרך", documents: "מסמכים ואישורים תומכים" };
  const body: Record<string, unknown> = { commercialDeliveryProof: p.commercialDeliveryProof === "1", ticketDateTimeHint: p.ticketDateTimeHint };
  const request = new Request(job.origin);
  const obj = job.storageKey ? await getCvFile(env.CV_FILES, job.storageKey) : null;
  if (!obj) throw new Error("driver shield ticket file missing in R2");
  const fileBytes = await obj.arrayBuffer();
  const fileType = job.fileType || "application/pdf";

  const analysis = await processDriverShieldTicket(fileBytes, fileType || "application/pdf", env);
  // The uploaded document is the ground truth for which authority this goes
  // to when OCR classified it confidently; when the read failed, the
  // driver's own track pick decides (OCR's fallback is always "police",
  // which used to turn unread municipal tickets into police letters).
  const trackResolution = resolveTicketTrack({
    chosen: appealTrack,
    ocrType: analysis.ticket_type,
    ocrConfident: analysis.ticket_type_confident === true,
  });
  const resolvedTicketType = trackResolution.track;
  // The transfer route is police only: if the document turned out municipal, no transfer lines.
  if (resolvedTicketType !== "police" && requestType === "driver_transfer") requestType = "cancel";
  analysis.ticket_type = resolvedTicketType;
  // Municipal tickets carry no licence points.
  if (resolvedTicketType === "municipal") analysis.points_assigned = 0;
  // A failed read defaults the authority to the police; on the municipal track that is never right.
  const ocrDefaultAuthority = resolvedTicketType === "municipal" && analysis.issuing_authority === "משטרת ישראל" && !analysis.ticket_type_confident;
  if (authorityHint && (ocrDefaultAuthority || !analysis.issuing_authority || analysis.issuing_authority === "unknown" || analysis.issuing_authority === "עירייה")) {
    analysis.issuing_authority = authorityHint;
  }
  if (ticketNumberHint && !analysis.ticket_number) {
    analysis.ticket_number = ticketNumberHint;
  }
  if (!analysis.ticket_number) analysis.ticket_number = "[מספר הדוח — להשלים]";
  if (Number.isFinite(fineAmountHint) && fineAmountHint > 0 && !(analysis.penalty_amount > 0)) {
    analysis.penalty_amount = fineAmountHint;
  }
  if (resolvedTicketType === "police" && Number.isFinite(demeritPointsHint) && demeritPointsHint > 0 && analysis.points_assigned === 0) {
    analysis.points_assigned = demeritPointsHint;
  }

  const pointsMatch = matchTrafficPoints(analysis.points_assigned);
  const commercialDeliveryProof = body.commercialDeliveryProof === true;
  const appealDraft = draftDriverAppealLetter({
    name,
    analysis,
    ticketTypeHint,
    authorityHint,
    incidentContext: ticketTypeOther ? `עבירה לפי הדוח: ${ticketTypeOther}${incidentContext ? `. ${incidentContext}` : ""}` : incidentContext,
    licenseYears: driverLicenseYears,
    commercialDeliveryProof,
    pointsNote: pointsMatch.note,
    requestType,
    actualDriverName,
    actualDriverId,
    actualDriverAddress,
    policeNoticeKind,
    paidViaApp,
    validPermit,
    vehiclePlate,
  });

  await insertDriverShieldTicket(env.DB, {
    serviceRequestId,
    ticketNumber: analysis.ticket_number,
    ticketType: analysis.ticket_type,
    issuingAuthority: analysis.issuing_authority,
    incidentDate: analysis.incident_date,
    incidentTime: analysis.incident_time,
    incidentLocation: analysis.incident_location,
    offenseType: analysis.offense_type,
    penaltyAmount: analysis.penalty_amount,
    pointsAssigned: analysis.points_assigned,
    measuringDevice: analysis.measuring_device,
    measuredSpeed: analysis.measured_speed,
    allowedSpeed: analysis.allowed_speed,
    officerName: analysis.officer_name,
    officerId: analysis.officer_id,
    ticketDescription: analysis.ticket_description,
    proceduralFlaws: analysis.procedural_flaws,
  });

  const { channels: appealChannels, authority: officialAuthority } = await resolveAppealChannelsLive({
    ticketType: resolvedTicketType,
    authorityHint: authorityHint || analysis.issuing_authority,
  });
  const channelsHtml = formatAppealChannelsHtml(appealChannels);
  const muniLive = await fetchMunicipalAuthorities();
  const driverStatutes = await getStatutesForService(env.DB, "driver_shield", { charsPerLaw: 1400 }).catch(() => []);
  const knowledgeHits = [
    ...driverStatutes.map((st) => `לשון החוק — ${st.title}, ${st.excerpt} (מקור: ${st.url})`),
    pointsMatch.note,
    officialAuthority
      ? `הרשות המנפיקה אומתה מול רשימת הרשויות המקומיות של משרד הפנים: ${officialAuthority.longName} (${officialAuthority.type}, מחוז ${officialAuthority.district})`
      : muniLive.ok
        ? `סריקת data.gov.il לרשויות מקומיות: ${muniLive.count} חבילות בקטלוג (לא רשימת מיילי רשויות)`
        : "קטלוג data.gov.il לרשויות לא נענה בזמן הסריקה — נעשה שימוש בפורטלים השמורים",
  ];
  const letterPageHtml = buildDriverShieldLetterHtml({
    name,
    letter: appealDraft,
    channels: appealChannels,
    pointsNote: pointsMatch.note,
    extraHits: knowledgeHits,
    ticketType: resolvedTicketType,
    requestType,
  });
  const letterUrl = new URL(`/driver-shield/letter/${letterToken}`, request.url).toString();
  await persistJobPayload(env, serviceRequestId, {
      notes, fileName, ticketTypeHint, ticketTypeOther: ticketTypeOther || undefined, authorityHint, incidentContext, driverLicenseYears,
      evidenceFilesJson: evidenceFiles.length ? JSON.stringify(evidenceFiles) : undefined,
      ticketNumberHint,
      ticketDateTimeHint: sanitizeHeaderField(body.ticketDateTimeHint, 40),
      commercialDeliveryProof: body.commercialDeliveryProof === true ? "1" : "0",
      appealTrack: resolvedTicketType,
      chosenTrack: appealTrack,
      requestType: requestType || undefined,
      actualDriverName: actualDriverName || undefined,
      actualDriverId: actualDriverId || undefined,
      actualDriverAddress: actualDriverAddress || undefined,
      policeNoticeKind: policeNoticeKind || undefined,
      paidViaApp: paidViaApp ? "1" : undefined,
      validPermit: validPermit ? "1" : undefined,
      vehiclePlate: vehiclePlate || undefined,
      employerName: employerName || undefined,
      appealDraft,
      letterToken,
      mediaUrl: mediaUrl || undefined,
  }, true);

  const adminSubject = `מגן נהג — שולם, טיוטה מוכנה לאישור - ${name} (${analysis.issuing_authority})`;
  const emailHtml = `
    <div dir="rtl" style="font-family: sans-serif;">
      <h2>דו"ח תנועה חדש נקלט במערכת "מגן נהג"</h2>
      <p><strong>שם הנהג:</strong> ${escapeHtml(name)}</p>
      <p><strong>טלפון:</strong> ${escapeHtml(phone)}</p>
      <p><strong>אימייל:</strong> ${escapeHtml(email)}</p>
      <p><strong>מסלול:</strong> ${escapeHtml(TRACK_LABELS[resolvedTicketType])}${trackResolution.mismatch ? ` <strong style="color:#b91c1c">⚠️ הנהג בחר ${escapeHtml(TRACK_LABELS[appealTrack])}, אבל הדוח זוהה כ${escapeHtml(TRACK_LABELS[resolvedTicketType])} — לבדוק לפני אישור.</strong>` : ""}</p>
      <p><strong>סוג הבקשה:</strong> ${escapeHtml(requestTypeLabel(resolvedTicketType, requestType))}</p>
      ${vehiclePlate ? `<p><strong>מספר רכב:</strong> ${escapeHtml(vehiclePlate)}</p>` : ""}
      ${employerName ? `<p><strong>מעסיק / ליסינג:</strong> ${escapeHtml(employerName)}</p>` : ""}
      <p><strong>מספר דו"ח:</strong> ${escapeHtml(analysis.ticket_number)}</p>
      <p><strong>עבירה:</strong> ${escapeHtml(analysis.offense_type)} (קנס: ${analysis.penalty_amount} ₪, נקודות: ${analysis.points_assigned})</p>
      ${ticketTypeOther ? `<p><strong>עבירה כפי שהנהג הקליד:</strong> ${escapeHtml(ticketTypeOther)}</p>` : ""}
      <p><strong>ראיות נוספות שהועלו:</strong> ${evidenceFiles.length
      ? `<ul>${evidenceFiles.map((f) => `<li>${escapeHtml(EVIDENCE_LABELS[f.category] ?? f.category)}: ${escapeHtml(f.fileName)} (${Math.round(f.size / 1024)}KB, R2: ${escapeHtml(f.storageKey)})</li>`).join("")}</ul>`
      : "אין"
    }</p>
      <p><strong>רף ניקוד (דוח זה בלבד):</strong> ${escapeHtml(pointsMatch.note)}</p>
      <p><strong>מיקום ומועד:</strong> ${escapeHtml(analysis.incident_location)} בתאריך ${analysis.incident_date} ${analysis.incident_time}</p>
      <hr />
      <h3>⚖️ כשלים פרוצדורליים שזוהו בקריאת הדוח:</h3>
      <ul>
        ${analysis.procedural_flaws.map(f => `<li>${escapeHtml(f)}</li>`).join("")}
      </ul>
      <p><strong>הערות הנהג:</strong><br>${escapeHtml(notes) || "-"}</p>
      ${mediaUrlEmailRow(mediaUrl)}
      <p><strong>הקשר שטח:</strong> ${escapeHtml(incidentContext) || "-"}</p>
      <h3>טיוטת מכתב (לא ייעוץ משפטי)</h3>
      <pre style="white-space:pre-wrap;font-family:sans-serif;">${escapeHtml(appealDraft)}</pre>
      <h3>לאן להגיש (פורטלים רשמיים)</h3>
      ${channelsHtml}
      <p><a href="${letterUrl}">עמוד המכתב המלא ללקוח</a></p>
      ${knowledgeAppendixHtml("driver-shield", knowledgeHits)}
    </div>
  `;

  await notifyOpsRecipients(env, { replyTo: email, subject: adminSubject, html: emailHtml });
  // The draft letter is NOT emailed to the client here, and not returned in
  // this response either - driver-shield's own page promises "התוצר ללקוח
  // אחרי אישור מנהל". It only reaches the client after payment clears and
  // the admin clicks "approve and send" (handleAdminDriverShieldApprove),
  // the only place that emails this letter to a client.

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "driver_shield",
    eventType: "AI_ANALYSIS_READY_FOR_REVIEW",
    actorType: "client",
    metadata: { pointsBand: pointsMatch.band, commercialDeliveryProof, track: resolvedTicketType, trackMismatch: trackResolution.mismatch },
  });

}

const driverShieldOcrPreviewLog = new Map<string, number[]>();

/**
 * X3 stage 5: quick read of the ticket photo to pre-fill three empty fields. Images only, at most
 * 450 KB of base64, 6 per minute per IP. The image is never stored or logged. No AI key, or
 * DOC_AI_FIXTURE set, returns a fixed sample. Any failure answers { ok: false } and the form goes on as before.
 */
async function handleDriverShieldOcrPreview(request: Request, env: Env): Promise<Response> {
  // Until Oded approves stage 5 there is no pre-payment model call: the route does not exist (local QA sets DOC_AI_FIXTURE).
  if (!DRIVER_SHIELD_STAGE5_LIVE && !env.DOC_AI_FIXTURE) return new Response("Not found", { status: 404 });
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const now = Date.now();
  if (driverShieldOcrPreviewLog.size > 1000) {
    for (const [key, times] of driverShieldOcrPreviewLog) {
      if (!times.some((t) => now - t < 60_000)) driverShieldOcrPreviewLog.delete(key);
    }
  }
  if (isRateLimited(ip)) return Response.json({ ok: false, error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  const recent = (driverShieldOcrPreviewLog.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 6) return Response.json({ ok: false, error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  driverShieldOcrPreviewLog.set(ip, [...recent, now]);

  // Cap the bytes actually read (not only content-length) before parsing: 450 KB of base64 plus the JSON wrapper.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (declared > 600 * 1024) return Response.json({ ok: false, error: "הקובץ גדול מדי." }, { status: 413 });
  const rawBody = await request.text();
  if (rawBody.length > 600 * 1024) return Response.json({ ok: false, error: "הקובץ גדול מדי." }, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(rawBody);
  } catch {
    return Response.json({ ok: false, error: "בקשה לא תקינה." }, { status: 400 });
  }
  const checked = checkPreviewBody(body);
  if (!checked.ok) return Response.json({ ok: false, error: checked.error }, { status: checked.status });

  if (!aiConfigured(env) || env.DOC_AI_FIXTURE) {
    return Response.json({ ok: true, ...SAMPLE_TICKET_PREVIEW });
  }
  try {
    const result = await generateText(env, "ticket_ocr", {
      prompt: TICKET_PREVIEW_PROMPT,
      json: true,
      maxTokens: 200,
      attachments: [{ mimeType: checked.mimeType, data: checked.data, filename: "ticket" }],
    });
    return Response.json({ ok: true, ...parseTicketPreview(result.text) });
  } catch {
    // No detail is logged on purpose: the request carries a photo of a ticket.
    return Response.json({ ok: false });
  }
}

const evidenceTranscriptLog = new Map<string, number[]>();

/**
 * X3 stage 6: evidence transcript, step 1. Pasted text (up to 30000 chars) or an audio file (audio/*, up to 8 MB)
 * becomes numbered lines. Nothing is stored. 404 while the service is hidden; no Workers AI binding, or
 * DOC_AI_FIXTURE, answers a fixed sample for audio. 6 per minute per IP on top of the shared limit.
 */
async function handleEvidenceTranscriptPrepare(request: Request, env: Env): Promise<Response> {
  if (!EVIDENCE_TRANSCRIPT_LIVE && env.DOC_AI_FIXTURE !== "1") return new Response("Not found", { status: 404 });
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const now = Date.now();
  if (evidenceTranscriptLog.size > 1000) {
    for (const [key, times] of evidenceTranscriptLog) if (!times.some((t) => now - t < 60_000)) evidenceTranscriptLog.delete(key);
  }
  const tooMany = () => Response.json({ ok: false, error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (isRateLimited(ip)) return tooMany();
  const recent = (evidenceTranscriptLog.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 6) return tooMany();
  evidenceTranscriptLog.set(ip, [...recent, now]);

  // formData() buffers the whole body, so a missing length (chunked upload) is refused before reading.
  const declared = Number(request.headers.get("content-length") ?? 0);
  if (!declared) return Response.json({ ok: false, error: "בקשה לא תקינה." }, { status: 411 });
  if (declared > EVIDENCE_TRANSCRIPT_MAX_AUDIO_BYTES + 64 * 1024) return Response.json({ ok: false, error: "הקובץ גדול מדי." }, { status: 413 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ ok: false, error: "בקשה לא תקינה." }, { status: 400 });
  }
  const audio = form.get("audio");
  if (audio instanceof File && audio.size > 0) {
    if (!audio.type.startsWith("audio/")) return Response.json({ ok: false, error: "אפשר להעלות קובץ שמע בלבד." }, { status: 400 });
    if (audio.size > EVIDENCE_TRANSCRIPT_MAX_AUDIO_BYTES) return Response.json({ ok: false, error: "הקובץ גדול מדי (עד 8MB)." }, { status: 413 });
    if (env.DOC_AI_FIXTURE || !env.AI) return Response.json({ ok: true, sample: true, segments: SAMPLE_TRANSCRIPT_SEGMENTS });
    const text = await transcribeWithWhisper(env.AI, await audio.arrayBuffer(), "he");
    const segments = segmentsFromWhisper(text);
    if (!segments.length) return Response.json({ ok: false, error: "לא זוהה דיבור בהקלטה." }, { status: 422 });
    return Response.json({ ok: true, segments });
  }
  const text = typeof form.get("text") === "string" ? String(form.get("text")) : "";
  if (text.length > EVIDENCE_TRANSCRIPT_MAX_TEXT_CHARS) return Response.json({ ok: false, error: "הטקסט ארוך מדי." }, { status: 413 });
  const segments = segmentsFromText(text);
  if (!segments.length) return Response.json({ ok: false, error: "יש להדביק טקסט או לצרף הקלטה." }, { status: 400 });
  return Response.json({ ok: true, segments });
}

/** Evidence transcript, paid request: stored after the customer ticked the Self-Help box; the payment box then activates it. */
async function handleSubmitEvidenceTranscript(request: Request, env: Env): Promise<Response> {
  if (!EVIDENCE_TRANSCRIPT_LIVE && env.DOC_AI_FIXTURE !== "1") return new Response("Not found", { status: 404 });
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const contactErr = docContactError(contactName, contactEmail, contactPhone);
  if (contactErr) return Response.json({ error: contactErr }, { status: 400 });
  if (body.selfHelpAck !== true) return Response.json({ error: "יש לאשר שזהו כלי לעזרה עצמית ושהמסמך אינו ייעוץ משפטי." }, { status: 400 });
  const segments = (Array.isArray(body.segments) ? body.segments : []).slice(0, 2000).map((x) => {
    const o = (x ?? {}) as Record<string, unknown>;
    return { time: sanitizeHeaderField(o.time, 12) || undefined, speaker: sanitizeHeaderField(o.speaker, 20) || undefined, text: String(o.text ?? "").slice(0, 400) };
  }).filter((x) => x.text.trim()).map((x, i) => ({ n: i + 1, ...x }));
  if (!segments.length) return Response.json({ error: "אין שורות בתמליל." }, { status: 400 });
  const highlighted = (Array.isArray(body.highlighted) ? body.highlighted : []).filter((n): n is number => Number.isInteger(n) && n >= 1 && n <= segments.length);
  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "evidence_transcript",
    contactName,
    contactEmail,
    contactPhone,
    payload: {
      title: sanitizeHeaderField(body.title, 150),
      caseRef: sanitizeHeaderField(body.caseRef, 100),
      transcriberName: sanitizeHeaderField(body.transcriberName, 100),
      segments,
      highlighted,
      selfHelpAckAt: new Date().toISOString(),
      tosAcceptedAt: new Date().toISOString(),
      rawInput: {
        title: sanitizeHeaderField(body.title, 150),
        caseRef: sanitizeHeaderField(body.caseRef, 100),
        transcriberName: sanitizeHeaderField(body.transcriberName, 100),
        segmentsCount: segments.length,
      },
    },
  });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "AWAITING_PAYMENT");
  await logEvent(env.DB, { requestId: serviceRequestId, customerId, serviceType: "evidence_transcript", eventType: "REQUEST_CREATED", actorType: "client", metadata: { lines: segments.length } });
  return Response.json({ ok: true, requestId: serviceRequestId, orderNo: await ensureOrderNo(env.DB, serviceRequestId) });
}

const articleStudioLog = new Map<string, number[]>();

/** Admin article studio (X3 stage 6): both steps call the model, nothing is stored or published. 10 per minute per IP. */
async function handleAdminArticleStudioStep(step: "outline" | "write", request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  const now = Date.now();
  const recent = (articleStudioLog.get(ip) ?? []).filter((t) => now - t < 60_000);
  if (recent.length >= 10) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד דקה." }, { status: 429 });
  articleStudioLog.set(ip, [...recent, now]);
  if (!docAiAvailable(env)) return Response.json({ error: "מודל הכתיבה לא מוגדר." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  try {
    if (step === "outline") {
      const { input, missing } = sanitizeStudioInput(body);
      if (missing.length) return Response.json({ error: `חסרים שדות חובה: ${missing.join(", ")}` }, { status: 400 });
      const p = outlinePrompt(input);
      const reply = await docGenerate(env, "article_writing", { system: p.system, prompt: p.prompt, json: true, maxTokens: 8000 }, () => outlineFixture(input));
      return Response.json({ ok: true, outline: parseOutline(reply) });
    }
    const outline = sanitizeOutline(body.outline);
    if (!outline) return Response.json({ error: "התוכנית חסרה כותרת או פרקים." }, { status: 400 });
    const p = articleFromOutlinePrompt(outline);
    const reply = await docGenerate(env, "article_writing", { system: p.system, prompt: p.prompt, json: true, maxTokens: 8000 }, () => articleFixtureFromOutline(outline));
    const article = parseStudioArticle(reply);
    return Response.json({ ok: true, article, imagePrompt: imagePromptFrom(article) });
  } catch (e) {
    console.error("[article-studio] failed", e);
    return Response.json({ error: "הכתיבה לא הצליחה הפעם. נסו שוב." }, { status: 502 });
  }
}

async function handleAdminArticleStudioPage(request: Request, env: Env): Promise<Response> {
  const denied = await requireEditorOrAdmin(request, env);
  if (denied) return denied;
  const body = `<div class="card"><h2 style="margin-top:0">סטודיו מאמרים — שמירה, תצוגה מקדימה ופרסום</h2>
<p class="muted">ניתן לייצר מאמר בסיוע AI או לכתוב ישירות, לשמור טיוטה ב-D1, לצפות בתצוגה מקדימה (נייד/מחשב), לפרסם בלחיצה ל-/blog/ ול-sitemap, או להחזיר לטיוטה.</p>
<div style="display:grid;gap:10px">
  <input type="hidden" id="as-id">
  <label>כותרת המאמר *<br><input id="as-title" style="width:100%"></label>
  <label>Slug (כתובת קבועה ב-/blog/) *<br><input id="as-slug" dir="ltr" placeholder="field-sales-tip-2026" style="width:100%"></label>
  <label>תקציר<br><textarea id="as-excerpt" rows="2" style="width:100%"></textarea></label>
  <label>גוף המאמר (## לכותרת משנה)<br><textarea id="as-body" rows="10" style="width:100%"></textarea></label>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
    <label>תמונה (נתיב)<br><input id="as-image" dir="ltr" value="/images/blog/nano/field-visit-blog.webp" style="width:100%"></label>
    <label>קטגוריה<br><select id="as-category" style="width:100%"><option value="מכירות שטח">מכירות שטח</option><option value="דיני עבודה וחוזים">דיני עבודה וחוזים</option><option value="אריחי פורצלן">אריחי פורצלן</option></select></label>
  </div>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
    <label>כותרת SEO<br><input id="as-seo-title" style="width:100%"></label>
    <label>קישור פנימי לשירות<br><input id="as-service-link" dir="ltr" value="/services/" style="width:100%"></label>
  </div>
  <label>תיאור SEO (עד 155 תווים)<br><input id="as-seo-desc" maxlength="160" style="width:100%"></label>
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:6px">
    <button type="button" id="as-save">שמירת טיוטה</button>
    <button type="button" id="as-preview-desk">תצוגה מקדימה (מחשב)</button>
    <button type="button" id="as-preview-mob">תצוגה מקדימה (נייד 390px)</button>
    <button type="button" id="as-new">מאמר חדש</button>
  </div>
</div>
<p id="as-status" role="status" class="muted" style="margin-top:8px"></p>
</div>
<div class="card" id="as-preview-box" hidden><h3 style="margin-top:0">תצוגה מקדימה</h3><div id="as-preview-frame" style="border:1px solid #d7ddc8;border-radius:12px;padding:18px;background:#fff;margin:0 auto"></div></div>
<div class="card"><h3 style="margin-top:0">טיוטות ומאמרים שמורים</h3><div id="as-list">טוען...</div></div>
<details class="card"><summary style="cursor:pointer;font-weight:700">עוזר כתיבה AI (תוכנית + מאמר)</summary>
<div style="margin-top:10px">
<label>נושא<br><input id="as-topic" style="width:100%"></label>
<p><label>תחום<br><input id="as-niche" style="width:100%"></label></p>
<p><label>קהל יעד<br><input id="as-audience" style="width:100%"></label></p>
<button type="button" id="as-go1">שלב 1: תוכנית</button>
<div id="as-step2" hidden style="margin-top:10px"><textarea id="as-outline" rows="10" style="width:100%;direction:ltr;font-family:monospace"></textarea><p><button type="button" id="as-go2">שלב 2: כתיבה והעברה לעורך למעלה</button></p></div>
</div></details>
<script>
(function(){
  var $=function(i){return document.getElementById(i)};
  function st(t){$("as-status").textContent=t||""}
  function api(url,method,data){return fetch(url,{method:method||"GET",headers:data?{"Content-Type":"application/json"}:{},body:data?JSON.stringify(data):undefined}).then(function(r){return r.json().then(function(j){if(!r.ok||j.error)throw new Error(j.error||"שגיאה");return j})})}
  function loadList(){
    api("/admin/article-studio/articles").then(function(j){
      var list=$("as-list"); list.textContent="";
      if(!j.articles||!j.articles.length){list.textContent="אין עדיין טיוטות שמורות.";return}
      j.articles.forEach(function(a){
        var row=document.createElement("div"); row.style.cssText="border-bottom:1px solid #e5e7eb;padding:10px 0;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center";
        var info=document.createElement("div"); var badge=a.status==="published"?"מפורסם":"טיוטה";
        info.innerHTML="<strong>"+a.title+"</strong> <span class='muted'>("+badge+" · /blog/"+a.slug+"/)</span>";
        var btns=document.createElement("div");btns.style.cssText="display:flex;gap:6px;flex-wrap:wrap";
        var bEdit=document.createElement("button");bEdit.type="button";bEdit.textContent="עריכה";
        bEdit.onclick=function(){$("as-id").value=a.id;$("as-title").value=a.title;$("as-slug").value=a.slug;$("as-excerpt").value=a.excerpt;$("as-body").value=a.body;$("as-image").value=a.image;$("as-category").value=a.category;$("as-seo-title").value=a.seo_title;$("as-seo-desc").value=a.seo_description;$("as-service-link").value=a.service_link;st("נטען לעריכה")};
        btns.appendChild(bEdit);
        if(a.status!=="published"){
          var bPub=document.createElement("button");bPub.type="button";bPub.textContent="פרסום";
          bPub.onclick=function(){st("מפרסם...");api("/admin/article-studio/articles/publish","POST",{id:a.id}).then(function(){st("פורסם! /blog/"+a.slug+"/");loadList()}).catch(function(e){st(e.message)})};
          btns.appendChild(bPub);
        } else {
          var aLink=document.createElement("a");aLink.href="/blog/"+a.slug+"/";aLink.target="_blank";aLink.textContent="צפייה חי";aLink.style.cssText="padding:6px 10px;font-weight:700"; btns.appendChild(aLink);
          var bUnpub=document.createElement("button");bUnpub.type="button";bUnpub.textContent="החזרה לטיוטה";
          bUnpub.onclick=function(){st("מחזיר לטיוטה...");api("/admin/article-studio/articles/unpublish","POST",{id:a.id}).then(function(){st("הוחזר לטיוטה");loadList()}).catch(function(e){st(e.message)})};
          btns.appendChild(bUnpub);
        }
        var bDel=document.createElement("button");bDel.type="button";bDel.textContent="מחיקה";
        bDel.onclick=function(){if(!confirm("למחוק?"))return;api("/admin/article-studio/articles/delete","POST",{id:a.id}).then(function(){st("נמחק");loadList()}).catch(function(e){st(e.message)})};
        btns.appendChild(bDel);
        row.appendChild(info);row.appendChild(btns);list.appendChild(row);
      });
    }).catch(function(e){$("as-list").textContent=e.message});
  }
  $("as-save").onclick=function(){st("שומר טיוטה...");api("/admin/article-studio/articles","POST",{id:$("as-id").value||undefined,title:$("as-title").value,slug:$("as-slug").value,excerpt:$("as-excerpt").value,body:$("as-body").value,image:$("as-image").value,category:$("as-category").value,seoTitle:$("as-seo-title").value,seoDescription:$("as-seo-desc").value,serviceLink:$("as-service-link").value}).then(function(j){$("as-id").value=j.article.id;$("as-slug").value=j.article.slug;st("הטיוטה נשמרה");loadList()}).catch(function(e){st(e.message)})};
  $("as-new").onclick=function(){["as-id","as-title","as-slug","as-excerpt","as-body","as-seo-title","as-seo-desc"].forEach(function(id){$(id).value=""});st("טופס חדש")};
  function showPreview(w){var box=$("as-preview-box"),fr=$("as-preview-frame");box.hidden=false;fr.style.maxWidth=w;fr.innerHTML="<p style='color:#3F4A28;font-weight:800;margin:0'>"+$("as-category").value+"</p><h1 style='margin:6px 0'>"+$("as-title").value+"</h1><p style='color:#4b5563'>"+$("as-excerpt").value+"</p>"+($("as-image").value?"<img src='"+$("as-image").value+"' style='width:100%;border-radius:10px;margin:10px 0'>":"")+"<div style='white-space:pre-wrap'>"+$("as-body").value+"</div>"}
  $("as-preview-desk").onclick=function(){showPreview("780px")};
  $("as-preview-mob").onclick=function(){showPreview("390px")};
  $("as-go1").onclick=function(){st("כותב תוכנית...");api("/admin/article-studio/outline","POST",{topic:$("as-topic").value,niche:$("as-niche").value,audience:$("as-audience").value}).then(function(j){$("as-outline").value=JSON.stringify(j.outline,null,2);$("as-step2").hidden=false;st("")}).catch(function(e){st(e.message)})};
  $("as-go2").onclick=function(){var o;try{o=JSON.parse($("as-outline").value)}catch(e){st("התוכנית אינה JSON תקין");return}st("כותב מאמר...");api("/admin/article-studio/write","POST",{outline:o}).then(function(j){var a=j.article;$("as-title").value=a.title;$("as-excerpt").value=a.intro;$("as-body").value=a.sections.map(function(s){return "## "+s.heading+"\n\n"+s.body}).join("\n\n");$("as-seo-title").value=a.title;$("as-seo-desc").value=a.metaDescription;st("המאמר הועבר לעורך למעלה — לחצו שמירת טיוטה")}).catch(function(e){st(e.message)})};
  loadList();
})();
</script>`;
  return new Response(renderQuickApproveShellBase("סטודיו מאמרים", body, "אספלט"), { headers: HTML_HEADERS });
}


const EDITOR_COOKIE = "asfalt_editor_session";
async function editorCookieToken(secret: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("asfalt-editor-v1:" + secret));
  return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
}
async function isEditorAuthorized(request: Request, env: Env): Promise<boolean> {
  const secret = (env.EDITOR_SECRET ?? "").trim();
  if (!secret) return false;
  const cookie = request.headers.get("Cookie") ?? "";
  const m = cookie.match(/(?:^|;\s*)asfalt_editor_session=([^;]+)/);
  if (!m) return false;
  const expected = await editorCookieToken(secret);
  return m[1].trim() === expected;
}
async function requireEditorOrAdmin(request: Request, env: Env): Promise<Response | null> {
  if (await isEditorAuthorized(request, env)) return null;
  if (env.ADMIN_SECRET && (preAuthorizedAdminRequests.has(request) || await isAdminAuthorized(env.DB, request))) return null;
  return Response.redirect(new URL("/editor/login", request.url).toString(), 302);
}
async function handleEditorLogin(request: Request, env: Env): Promise<Response> {
  if (request.method === "POST") {
    const form = await request.formData();
    const pass = String(form.get("password") ?? "").trim();
    const secret = (env.EDITOR_SECRET ?? "").trim();
    if (secret && pass && pass === secret) {
      const tok = await editorCookieToken(secret);
      return new Response(null, {
        status: 302,
        headers: {
          Location: "/admin/article-studio",
          "Set-Cookie": `${EDITOR_COOKIE}=${tok}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=86400`,
        },
      });
    }
    return new Response(renderQuickApproveShellBase("כניסת עורך", '<div class="card"><p style="color:#991b1b;font-weight:700">סיסמת העורך שגויה או ש-EDITOR_SECRET לא הוגדר.</p><p><a href="/editor/login">נסו שוב</a> · <a href="/admin/login">כניסת מנהל</a></p></div>', "עורך"), { status: 401, headers: HTML_HEADERS });
  }
  const html = `<div class="card"><h2 style="margin-top:0">כניסת עורך — סטודיו מאמרים</h2><p class="muted">חשבון עורך נפרד (גישה לסטודיו המאמרים בלבד, ללא גישה לתשלומים או הגדרות מערכת).</p><form method="POST" action="/editor/login"><label>קוד עורך<br><input type="password" name="password" required style="width:100%;max-width:320px"></label><p><button type="submit">כניסה לסטודיו</button></p></form><p class="muted"><a href="/admin/login">כניסת מנהל ראשי</a></p></div>`;
  return new Response(renderQuickApproveShellBase("כניסת עורך", html, "עורך"), { headers: HTML_HEADERS });
}

async function handleSubmitDriverShield(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  // X3 stage 5: the customer's own tick that this is a self-help tool, before anything is stored.
  if (body.selfHelpAck !== true) return Response.json({ error: "יש לאשר שזהו כלי לעזרה עצמית ושהמסמך אינו ייעוץ משפטי." }, { status: 400 });
  const selfHelpAckAt = new Date().toISOString();

  const name = sanitizeHeaderField(body.name, 100);
  const phone = sanitizeHeaderField(body.phone, 30);
  const email = sanitizeHeaderField(body.email, 150);
  const notes = typeof body.notes === "string" ? body.notes.replace(/[\r\n]+/g, "\n").slice(0, 2000) : "";
  // Police and municipal are separate tracks: fields from the other track are dropped here.
  const trackFields = normalizeDriverShieldSubmission(body);
  // X4 stage 8: the transfer route needs the actual driver's name, ID (check digit) and address.
  let transferFields = { actualDriverName: "", actualDriverId: "", actualDriverAddress: "" };
  if (trackFields.requestType === "driver_transfer") {
    const checked = validateDriverTransferFields(trackFields);
    if (!checked.ok) return Response.json({ error: checked.error }, { status: 400 });
    transferFields = checked.fields;
  }
  const appealTrack = trackFields.track;
  const ticketTypeHint = trackFields.ticketTypeHint;
  // "עבירה אחרת": the offense as the driver typed it from the ticket.
  const ticketTypeOther = ticketTypeHint === "other" ? sanitizeHeaderField(body.ticketTypeOther, 120) : "";
  const authorityHint = trackFields.authorityHint;
  const incidentContext = trackFields.incidentContext;
  const driverLicenseYears = trackFields.driverLicenseYears;
  const vehiclePlate = sanitizeHeaderField(body.vehiclePlate, 12).replace(/\D/g, "");
  const employerName = sanitizeHeaderField(body.employerName, 100);
  const fineAmountHint = Number(body.fineAmountHint);
  const demeritPointsHint = trackFields.demeritPointsHint ?? NaN;
  const ticketNumberHint = sanitizeHeaderField(body.ticketNumberHint, 40);
  const mediaField = readOptionalMediaUrl(body.mediaUrl);
  if (mediaField instanceof Response) return mediaField;
  const mediaUrl = mediaField.url;
  const fileName = sanitizeHeaderField(body.fileName, 200);
  const fileType = typeof body.fileType === "string" ? body.fileType : "";
  const fileBase64 = typeof body.fileBase64 === "string" ? body.fileBase64 : "";

  if (!name || !phone || !email || !fileName || !fileBase64) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }

  // The main ticket file is checked by content (signature, type, 8MB) before anything is stored.
  if (fileBase64.length > Math.ceil((8 * 1024 * 1024 * 4) / 3) + 8) {
    return Response.json({ error: REJECTED_FILE_MESSAGE }, { status: 413 });
  }
  const fileBytes = base64ToArrayBuffer(fileBase64);
  const ticketCheck = inspectUpload({ filename: fileName, declaredType: fileType, bytes: new Uint8Array(fileBytes), maxBytes: 8 * 1024 * 1024 });
  if (ticketCheck.decision === "REJECT") {
    return Response.json({ error: REJECTED_FILE_MESSAGE, rejectedFiles: [sanitizeHeaderField(fileName, 120)] }, { status: 400 });
  }

  // Evidence cards 2-4 (photos, dashcam video, supporting documents): at most
  // 8 files / 20MB, each checked by content, stored in the evidence bucket.
  const rawExtra = Array.isArray(body.extraFiles) ? (body.extraFiles as Array<Record<string, unknown>>).slice(0, 8) : [];
  const evidenceFiles: Array<{ category: string; fileName: string; storageKey: string; size: number }> = [];
  const rejectedEvidence: string[] = [];
  let evidenceBytes = 0;
  for (const item of rawExtra) {
    const category = ["photos", "video", "documents"].includes(String(item.category)) ? String(item.category) : "documents";
    const extraName = sanitizeHeaderField(item.fileName, 200);
    const extraType = typeof item.fileType === "string" ? item.fileType : "";
    const extraB64 = typeof item.fileBase64 === "string" ? item.fileBase64 : "";
    if (!extraName || !extraB64) continue;
    const bytes = new Uint8Array(base64ToArrayBuffer(extraB64));
    evidenceBytes += bytes.byteLength;
    if (evidenceBytes > 20 * 1024 * 1024) break;
    const check = inspectUpload({ filename: extraName, declaredType: extraType, bytes, maxBytes: 15 * 1024 * 1024 });
    if (check.decision === "REJECT") {
      rejectedEvidence.push(extraName);
      continue;
    }
    const key = `driver_shield/evidence/${crypto.randomUUID()}-${category}${extraName.includes(".") ? extraName.slice(extraName.lastIndexOf(".")) : ""}`;
    if (env.EVIDENCE_FILES) {
      await env.EVIDENCE_FILES.put(key, bytes, { httpMetadata: { contentType: extraType || "application/octet-stream" } });
      evidenceFiles.push({ category, fileName: extraName, storageKey: key, size: bytes.byteLength });
    }
  }
  const EVIDENCE_LABELS: Record<string, string> = { photos: "תמונות וראיות מהשטח", video: "וידאו / מצלמת דרך", documents: "מסמכים ואישורים תומכים" };
  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "driver_shield",
    contactName: name,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      documentLanguage: parseDocumentLanguage(body.documentLanguage),
      notes, fileName, ticketTypeHint, ticketTypeOther: ticketTypeOther || undefined, authorityHint, incidentContext, driverLicenseYears,
      evidenceFilesJson: evidenceFiles.length ? JSON.stringify(evidenceFiles) : undefined,
      ticketNumberHint,
      ticketDateTimeHint: sanitizeHeaderField(body.ticketDateTimeHint, 40),
      commercialDeliveryProof: trackFields.commercialDeliveryProof ? "1" : "0",
      appealTrack,
      // Added with the police / municipal split - absent on older rows.
      requestType: trackFields.requestType || undefined,
      actualDriverName: transferFields.actualDriverName || undefined,
      actualDriverId: transferFields.actualDriverId || undefined,
      actualDriverAddress: transferFields.actualDriverAddress || undefined,
      policeNoticeKind: trackFields.policeNoticeKind || undefined,
      paidViaApp: trackFields.paidViaApp ? "1" : undefined,
      validPermit: trackFields.validPermit ? "1" : undefined,
      vehiclePlate: vehiclePlate || undefined,
      employerName: employerName || undefined,
      mediaUrl: mediaUrl || undefined,
      selfHelpAckAt,
      tosAcceptedAt: selfHelpAckAt,
      rawInput: {
        notes,
        fileName,
        ticketTypeHint,
        ticketTypeOther: ticketTypeOther || undefined,
        authorityHint,
        incidentContext,
        driverLicenseYears,
        ticketNumberHint,
        vehiclePlate: vehiclePlate || undefined,
        employerName: employerName || undefined,
      },
    },
  });
  await updateServiceRequestStatus(env.DB, serviceRequestId, "AWAITING_PAYMENT");
  const letterToken = generateSecureToken();
  await insertSecureLink(env.DB, serviceRequestId, letterToken);

  const ext = fileName.includes(".") ? fileName.slice(fileName.lastIndexOf(".")) : "";
  const storageKey = `driver_shield/${crypto.randomUUID()}${ext}`;
  if (env.CV_FILES) {
    await putCvFile(env.CV_FILES, storageKey, fileBytes, fileType || "application/pdf");
  }

  // Reading the ticket (AI) runs only after payment (runDeferredAiJobs).
  await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(payload_json, '$.aiJob', json(?)), updated_at = ? WHERE id = ?")
    .bind(JSON.stringify({
      kind: "driver_shield", requirePaid: true, origin: new URL(request.url).origin, customerId,
      letterToken, storageKey, fileType: fileType || "application/pdf",
      fineAmountHint: Number.isFinite(fineAmountHint) ? fineAmountHint : undefined,
      demeritPointsHint: Number.isFinite(demeritPointsHint) ? demeritPointsHint : undefined,
    }), new Date().toISOString(), serviceRequestId)
    .run();

  return Response.json({
    ok: true,
    requestId: serviceRequestId,
    message: "הדוח נקלט. לאחר התשלום והבדיקה המקצועית, תקבל את הדוח למייל." + rejectedFilesNote(rejectedEvidence),
    ...(rejectedEvidence.length ? { rejectedFiles: rejectedEvidence } : {}),
  });
}

async function handleDriverShieldLetterPage(token: string, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const serviceRequest = await getServiceRequest(env.DB, serviceRequestId);
  if (!serviceRequest || serviceRequest.service_type !== "driver_shield") {
    return new Response("לא נמצא.", { status: 404 });
  }
  // driver-shield's own page promises "התוצר ללקוח אחרי אישור מנהל" - hold
  // the letter back until handleAdminDriverShieldApprove flips status to
  // COMPLETED (only after payment).
  if (serviceRequest.status !== "COMPLETED") {
    return new Response(
      `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>הדוח בבדיקה</title></head><body style="font-family:sans-serif;max-width:640px;margin:60px auto;text-align:center;color:#1e293b">
        <h1>הדוח אצלנו</h1>
        <p>הטיוטה עדיין בהכנה במערכת. תקבל/י מייל ברגע שהמכתב מוכן.</p>
      </body></html>`,
      { headers: HTML_HEADERS, status: 202 },
    );
  }
  let payload: Record<string, string> = {};
  try {
    payload = JSON.parse(serviceRequest.payload_json || "{}") as Record<string, string>;
  } catch {
    payload = {};
  }
  const letter = payload.appealDraft || "הטיוטה לא נשמרה.";
  const ticketType: "police" | "municipal" = payload.appealTrack === "municipal" ? "municipal" : "police";
  const { channels } = await resolveAppealChannelsLive({
    ticketType,
    authorityHint: payload.authorityHint,
  });
  const html = buildDriverShieldLetterHtml({
    name: serviceRequest.contact_name,
    letter,
    channels,
    extraHits: [],
    ticketType,
    requestType: payload.requestType,
  });
  return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מכתב מגן נהג</title></head><body>${html}</body></html>`, { headers: HTML_HEADERS });
}

async function handleSendAppeal(request: Request, env: Env): Promise<Response> {
  try {
    const data = await request.json() as any;
    const {
      department, city, doh_number, full_name, user_id,
      user_email, user_phone, address, reasons, doh_date
    } = data;

    const db = env.DB;
    if (!db) {
      return new Response(JSON.stringify({ error: 'חיבור למסד הנתונים D1 אינו זמין' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    const dept = (DEPARTMENTS as Record<string, any>)[department];
    if (!dept) {
      return new Response(JSON.stringify({ error: 'סוג דוח לא חוקי' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 1. איתור המייל והעירייה
    let targetEmail: string | undefined;
    try {
      const municipalRecord = await db.prepare(`
        SELECT email FROM municipal_emails
        WHERE city = ? AND department = ? AND is_verified = 1
        LIMIT 1
      `).bind(city, department).first<{ email: string }>();
      targetEmail = municipalRecord?.email;
    } catch {
      // Fallback if table not ready
    }

    // No guessed addresses: a wrong address can cost the driver the deadline.
    // Without a verified address the driver files in the authority's own portal
    // or by registered mail.

    // 2. הפקת מספר סימוכין ייחודי למעקב
    const sessionId = generateAppealSessionId();

    // 3. בניית תוכן המכתב המשפטי
    const legalInfo = LEGAL_DATABASE[LEGAL_KEY_ALIASES[department] || department];
    const cleanCity = String(city || "").trim();
    const cityDisplay = /^(עיריית|מועצה|רשות)/.test(cleanCity)
      ? cleanCity
      : cleanCity
        ? `עיריית/רשות מקומית ${cleanCity}`
        : "[להשלים: שם הרשות המקומית]";
    const cleanDohNumber = String(doh_number || "").trim() || "[להשלים: מספר דוח]";
    const cleanFullName = String(full_name || "").trim() || "[להשלים: שם מלא]";
    const rawDohDate = String(doh_date || "").trim();
    const dohMatch = /^(\d{4})-(\d{2})-(\d{2})/.exec(rawDohDate);
    const formattedDohDate = dohMatch
      ? `${dohMatch[3]}.${dohMatch[2]}.${dohMatch[1]}`
      : rawDohDate || new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date()).replace(/\//g, ".");

    const emailSubject = `ערעור ובקשה לביטול ${dept.name.startsWith("דוח") ? dept.name : `דוח ${dept.name}`} מס' ${cleanDohNumber} - ${cleanFullName}`;

    const senderLines = [
      `- שם מלא: ${cleanFullName}`,
      user_id ? `- ת.ז.: ${String(user_id).trim()}` : "",
      address ? `- כתובת למשלוח דואר: ${String(address).trim()}` : "",
      user_phone ? `- טלפון: ${String(user_phone).trim()}` : "",
      user_email ? `- דוא"ל: ${String(user_email).trim()}` : "",
    ].filter(Boolean).join("\n");

    const hasAttachments = Boolean(data.hasAttachments || (Array.isArray(data.attachments) && data.attachments.length > 0));
    const attachmentsBlock = hasAttachments
      ? `\n\nראיות ומסמכים מצורפים:\n1. צילום הודעת תשלום הקנס (דוח מס' ${cleanDohNumber}).\n2. מסמכים וראיות התומכים בטענותיי (מצורפים להודעה זו).`
      : "";

    const emailBody = `לכבוד:
מחלקת ${dept.name}, ${cityDisplay}

הנדון: ערעור ובקשה לביטול דוח מס' ${cleanDohNumber}
תאריך רישום הדוח: ${formattedDohDate}

שלום רב,

אבקש בזאת לבטל את הדוח שבנדון בהתאם להוראות ${legalInfo?.primaryLaw || 'הדין'}:

פרטי הפונה:
${senderLines}

נימוקי הערעור:
${String(reasons || "").trim() || "[להשלים: פירוט נימוקי הערעור]"}${attachmentsBlock}

לאור האמור לעיל, אבקש להורות על ביטול הדוח.

בכבוד רב,
${cleanFullName}
(אסמכתא: ${sessionId})`;

    // 4. שמירת הפנייה ב-D1
    try {
      await db.prepare(`
        INSERT INTO appeal_logs (
          session_id, city, department, doh_number, user_name,
          user_id, user_email, user_phone, email_sent, email_subject,
          email_body, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'draft_ready', CURRENT_TIMESTAMP)
      `).bind(
        sessionId, city, department, doh_number, full_name,
        user_id || '', user_email || '', user_phone, targetEmail ?? '', emailSubject,
        emailBody
      ).run();
    } catch (logErr) {
      console.warn('Could not write appeal_logs entry:', logErr);
    }

    // 5. בניית קישור mailto מוכן
    const mailtoUrl = targetEmail
      ? `mailto:${encodeURIComponent(targetEmail)}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`
      : null;

    return new Response(JSON.stringify({
      success: true,
      sessionId,
      targetEmail,
      subject: emailSubject,
      body: emailBody,
      mailtoUrl
    }), {
      headers: { 'Content-Type': 'application/json' }
    });

  } catch (error: any) {
    console.error('Send appeal error:', error);
    return new Response(JSON.stringify({ error: error.message || 'שגיאה בעיבוד הפנייה' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

async function handleGetAppealStatus(request: Request, env: Env): Promise<Response> {
  const headers = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
  try {
    const ip = clientIp(request);
    // Appeal lookups: 20 per 10 minutes per IP (shared D1 limiter) so session ids cannot be enumerated.
    if ((await checkRateLimit(env.DB, `appeal-lookup:${ip}`, 20, 600, () => isRateLimited(ip))).limited) {
      return new Response(JSON.stringify({ error: 'יותר מדי בקשות. נסו שוב בעוד כמה דקות.' }), { status: 429, headers });
    }
    const url = new URL(request.url);
    const lookup = validateAppealLookup(
      url.searchParams.get('sessionId'),
      url.searchParams.get('dohNumber') || url.searchParams.get('doh'),
    );
    if (!lookup.ok) {
      return new Response(JSON.stringify({ error: lookup.error }), { status: 400, headers });
    }

    const db = env.DB;
    if (!db) {
      return new Response(JSON.stringify({ error: 'חיבור למסד הנתונים D1 אינו זמין' }), { status: 500, headers });
    }

    const record = await db.prepare(`
      SELECT session_id, city, department, doh_number, user_name, email_sent, email_subject, email_body, status, created_at
      FROM appeal_logs
      WHERE session_id = ? AND doh_number = ?
      ORDER BY id DESC
      LIMIT 1
    `).bind(lookup.sessionId, lookup.doh).first();

    if (!record) {
      return new Response(JSON.stringify({ error: 'לא נמצאה פנייה תואמת במערכת' }), { status: 404, headers });
    }

    return new Response(JSON.stringify({ success: true, appeal: record }), { headers });
  } catch (error: any) {
    return new Response(JSON.stringify({ error: error.message || 'שגיאה באיתור הפנייה' }), { status: 500, headers });
  }
}

/** Only action that emails a driver-shield client their letter - blocked until payment clears, same shape as handleAdminGoReadyApprove. */
async function handleAdminDriverShieldApprove(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const sr = await getServiceRequest(env.DB, id);
  if (!sr || sr.service_type !== "driver_shield") return new Response("לא נמצא.", { status: 404 });
  if (sr.status !== "PAID") return new Response("לא ניתן לאשר לפני תשלום.", { status: 400 });

  let token = await getPortalTokenForRequest(env.DB, id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, id, token);
  }
  const letterUrl = new URL(`/driver-shield/letter/${token}`, request.url).toString();

  if (sr.contact_email) {
    let payload: Record<string, string> = {};
    try {
      payload = JSON.parse(sr.payload_json || "{}");
    } catch {
      payload = {};
    }
    const track: "police" | "municipal" = payload.appealTrack === "municipal" ? "municipal" : "police";
    const deliveryMail = buildDocumentDeliveryEmail({
      customerName: sr.contact_name,
      serviceName: "מגן נהג - פענוח דוח וטיוטת מכתב",
      documentUrl: letterUrl,
      selectedChannel: track,
      revision: await issueRevisionLink(env, request, id, "delivery"),
    });
    const sent = await sendEmail(env, {
      to: sr.contact_email,
      subject: deliveryMail.subject,
      html: deliveryMail.html,
    });
    if (!sent.ok) return new Response("שליחת המייל ללקוח נכשלה, וההזמנה נשארה פתוחה. אפשר ללחוץ שוב על אישור.", { status: 502 });
  }

  await env.DB.prepare("UPDATE service_requests SET status = 'COMPLETED', updated_at = ?1, delivered_at = COALESCE(delivered_at, ?1) WHERE id = ?2")
    .bind(new Date().toISOString(), id)
    .run();
  await logEvent(env.DB, {
    requestId: id,
    serviceType: "driver_shield",
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "approve_driver_shield" },
  });

  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

async function handleMarketingEvents(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isMarketingRateLimited(ip)) {
    return Response.json({ error: "rate limited" }, { status: 429 });
  }

  let text: string;
  try {
    text = await request.text();
  } catch {
    return Response.json({ error: "invalid request" }, { status: 400 });
  }
  if (text.length > MARKETING_EVENTS_MAX_BODY_BYTES) {
    return Response.json({ error: "payload too large" }, { status: 413 });
  }

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "invalid request" }, { status: 400 });
  }

  if (!body || typeof body !== "object" || !Array.isArray((body as { events?: unknown }).events)) {
    return Response.json({ error: "invalid request" }, { status: 400 });
  }
  const rawEvents = (body as { events: unknown[] }).events;
  if (rawEvents.length === 0 || rawEvents.length > MAX_EVENTS_PER_BATCH) {
    return Response.json({ error: "invalid batch size" }, { status: 400 });
  }

  const validated = rawEvents
    .map(validateMarketingEvent)
    .filter((e): e is NonNullable<typeof e> => e !== null);

  // Never fail the whole batch for individual malformed events - they're
  // dropped (not inserted), not retried, since a validation failure will
  // never become valid on retry. A DB-level failure is logged server-side
  // only (see event-log.ts's own console.error convention) and never
  // surfaces implementation detail to the client.
  try {
    const accepted = await insertMarketingEvents(env.DB, validated);
    return Response.json({ ok: true, accepted });
  } catch (e) {
    console.error("marketing_events insert failed", e);
    return Response.json({ ok: true, accepted: 0 });
  }
}

// ---------------------------------------------------------------------------
// "לפני שחותמים" (Before You Sign) MVP: intake + document upload, admin
// review workspace, and secure client report delivery. See
// migrations/0005_before_sign.sql and before-sign-db.ts. Decision support
// only, never legal advice - see the disclaimer in before-sign-html.ts's
// report renderer.
// ---------------------------------------------------------------------------

const VALID_DOCUMENT_TYPES = new Set<string>(DOCUMENT_TYPE_OPTIONS.map((d) => d.value));
const VALID_REVIEW_CATEGORIES = new Set(REVIEW_CATEGORIES.map((c) => c.value));
const VALID_SEVERITIES = new Set(["INFO", "CHECK", "IMPORTANT", "HIGH_ATTENTION"]);

interface IncomingDocument {
  fileName: string;
  fileType: string;
  fileSize: number;
  documentType: string;
  extractedText: string;
  fileBase64: string;
}

async function handleSubmitBeforeSign(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  const employerName = sanitizeHeaderField(body.employerName, 150);
  const roleTitle = sanitizeHeaderField(body.roleTitle, 150);
  const industry = sanitizeHeaderField(body.industry, 100);
  const workRegion = sanitizeHeaderField(body.workRegion, 100);
  const offerStage = sanitizeHeaderField(body.offerStage, 40);
  const employmentType = sanitizeHeaderField(body.employmentType, 40);
  const deadlineRaw = sanitizeHeaderField(body.deadline, 20);
  const deadline = /^\d{4}-\d{2}-\d{2}$/.test(deadlineRaw) ? deadlineRaw : "";
  const salaryBase = sanitizeHeaderField(body.salaryBase, 100);
  const salaryCurrency = sanitizeHeaderField(body.salaryCurrency, 10);
  const commissionSummary = typeof body.commissionSummary === "string" ? body.commissionSummary.replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const vehicleTerms = typeof body.vehicleTerms === "string" ? body.vehicleTerms.replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const benefitsSummary = typeof body.benefitsSummary === "string" ? body.benefitsSummary.replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const candidateQuestions = typeof body.candidateQuestions === "string" ? body.candidateQuestions.replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const additionalContextRaw = typeof body.additionalContext === "string" ? body.additionalContext.replace(/[\r\n]+/g, "\n").slice(0, 3000) : "";
  const userPersona = sanitizeHeaderField(body.userPersona, 20);
  const salaryModel = sanitizeHeaderField(body.salaryModel, 40);
  const vehicleClause = sanitizeHeaderField(body.vehicleClause, 40);
  const nonCompete = sanitizeHeaderField(body.nonCompete, 40);
  const commissionClawback = sanitizeHeaderField(body.commissionClawback, 20);
  const mediaField = readOptionalMediaUrl(body.mediaUrl);
  if (mediaField instanceof Response) return mediaField;
  const mediaUrl = mediaField.url;
  const noticePeriod = sanitizeHeaderField(body.noticePeriod, 200);
  const structuredNotes = [
    userPersona ? `צד פונה: ${userPersona === "employer" ? "מעסיק / חברה" : "סוכן / עובד"}` : "",
    salaryModel ? `מבנה שכר: ${salaryModel}` : "",
    vehicleClause ? `סעיף רכב: ${vehicleClause}` : "",
    nonCompete ? `אי-תחרות: ${nonCompete}` : "",
    commissionClawback ? `קיזוז עמלות: ${commissionClawback}` : "",
    noticePeriod ? `הודעה מוקדמת: ${noticePeriod}` : "",
    sanitizeHeaderField(body.commissionTermsDefined, 20) ? `עמלות בכתב: ${sanitizeHeaderField(body.commissionTermsDefined, 20)}` : "",
    sanitizeHeaderField(body.clientSolicitationBan, 20) ? `איסור פנייה ללקוחות: ${sanitizeHeaderField(body.clientSolicitationBan, 20)}` : "",
  ].filter(Boolean).join("\n");
  const additionalContext = [structuredNotes, additionalContextRaw].filter(Boolean).join("\n\n").slice(0, 4000);

  if (!contactName || !contactPhone || !employerName || !roleTitle) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  // The report is delivered by email, so the address is required (not optional) at submit.
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail)) {
    return Response.json({ error: "יש להזין כתובת אימייל כדי שנוכל לשלוח את הדוח." }, { status: 400 });
  }

  const documentsRaw = Array.isArray(body.documents) ? (body.documents as unknown[]) : [];
  if (documentsRaw.length === 0) {
    return Response.json({ error: "יש להעלות לפחות מסמך אחד." }, { status: 400 });
  }
  if (documentsRaw.length > MAX_FILES_PER_REQUEST) {
    return Response.json({ error: `ניתן להעלות עד ${MAX_FILES_PER_REQUEST} קבצים.` }, { status: 400 });
  }

  const documents: IncomingDocument[] = [];
  for (const raw of documentsRaw) {
    if (typeof raw !== "object" || raw === null) continue;
    const d = raw as Record<string, unknown>;
    const fileName = sanitizeHeaderField(d.fileName, 200);
    const fileType = typeof d.fileType === "string" ? d.fileType : "";
    const documentTypeRaw = sanitizeHeaderField(d.documentType, 40);
    const documentType = VALID_DOCUMENT_TYPES.has(documentTypeRaw) ? documentTypeRaw : "OTHER";
    const fileBase64 = typeof d.fileBase64 === "string" ? d.fileBase64 : "";
    const extractedText = typeof d.extractedText === "string" ? d.extractedText.slice(0, 50_000) : "";

    if (!fileName || !fileBase64) {
      return Response.json({ error: "קובץ לא תקין." }, { status: 400 });
    }
    if (!BEFORE_SIGN_ACCEPTED_TYPES.includes(fileType)) {
      return Response.json({ error: `סוג קובץ לא נתמך: ${fileName}` }, { status: 400 });
    }
    // Base64 is ~4/3 the size of the original binary - approximate the real byte size before decoding.
    const approxBytes = (fileBase64.length * 3) / 4;
    if (approxBytes > BEFORE_SIGN_MAX_FILE_BYTES) {
      return Response.json({ error: `קובץ גדול מדי: ${fileName}` }, { status: 400 });
    }
    // fileType is client-declared and spoofable, same as the CV Polish
    // upload paths - confirm the actual bytes match before accepting.
    const beforeSignUploadCheck = inspectUpload({
      filename: fileName,
      declaredType: fileType,
      bytes: new Uint8Array(base64ToArrayBuffer(fileBase64)),
      maxBytes: BEFORE_SIGN_MAX_FILE_BYTES,
    });
    if (beforeSignUploadCheck.decision === "REJECT") {
      return Response.json({ error: `הקובץ שהועלה אינו תקין או לא תואם לסוג המוצהר: ${fileName}` }, { status: 400 });
    }
    documents.push({ fileName, fileType, fileSize: Math.round(approxBytes), documentType, extractedText, fileBase64 });
  }
  if (documents.length === 0) {
    return Response.json({ error: "יש להעלות לפחות מסמך אחד תקין." }, { status: 400 });
  }

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "before_sign",
    contactName,
    contactEmail,
    contactPhone,
    payload: {
      documentLanguage: parseDocumentLanguage(body.documentLanguage), employerName, roleTitle, deadline, userPersona, salaryModel, vehicleClause, nonCompete, commissionClawback, noticePeriod: noticePeriod || undefined, mediaUrl: mediaUrl || undefined,
      // Automatic comparison after payment (contract-compare.ts) — no hand-written opinion.
      aiJob: { kind: "before_sign", requirePaid: true, origin: new URL(request.url).origin }
    },
  });
  const beforeSignRequestId = await createBeforeSignRequest(env.DB, {
    serviceRequestId,
    customerId,
    employmentType,
    employerName,
    roleTitle,
    industry,
    workRegion,
    offerStage,
    deadline,
    salaryBase,
    salaryCurrency,
    commissionSummary,
    vehicleTerms,
    benefitsSummary,
    candidateQuestions,
    additionalContext,
  });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "before_sign",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { beforeSignRequestId, hasDeadline: !!deadline },
  });

  // Store each document in R2 under a random key (never derived from the
  // original filename) and record it - failures here are per-document, not
  // fatal to the whole request, so one bad upload can't lose the others.
  let storedCount = 0;
  for (const doc of documents) {
    try {
      const fileBytes = base64ToArrayBuffer(doc.fileBase64);
      const storageKey = generateBeforeSignStorageKey(doc.fileName);
      await putCvFile(env.CV_FILES, storageKey, fileBytes, doc.fileType);
      await insertBeforeSignDocument(env.DB, {
        requestId: beforeSignRequestId,
        fileKey: storageKey,
        originalFilename: doc.fileName,
        mimeType: doc.fileType,
        fileSize: doc.fileSize,
        documentType: doc.documentType,
        extractedText: doc.extractedText || undefined,
      });
      storedCount++;
    } catch (e) {
      console.error("before_sign document store failed", e);
    }
  }
  if (storedCount > 0) {
    await updateBeforeSignStatus(env.DB, beforeSignRequestId, "DOCUMENTS_RECEIVED");
  }

  const combinedText = documents.map((d) => d.extractedText || "").join("\n\n");
  const knowledgeMatch = await matchBeforeSignDocuments({
    combinedText,
    documents: documents.map((d) => ({ filename: d.fileName, text: d.extractedText || "" })),
    ai: env,
  });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "before_sign",
    eventType: "KNOWLEDGE_MATCHED",
    actorType: "system",
    metadata: { beforeSignRequestId, keywordHits: knowledgeMatch.keywordHits, hasGemini: !!knowledgeMatch.geminiAnswer },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const deadlineLine = deadline ? `<p><strong>מועד אחרון:</strong> ${escapeHtml(deadline)}</p>` : "";
  const matchHitsHtml = knowledgeMatch.keywordHits.map((h) => `<li>${escapeHtml(h)}</li>`).join("");
  const geminiMatchHtml = knowledgeMatch.geminiAnswer
    ? `<h3>הצלבה מול המסמכים (Gemini, לא פסק דין)</h3><pre style="white-space:pre-wrap;font-family:sans-serif;">${escapeHtml(knowledgeMatch.geminiAnswer)}</pre>`
    : "";
  const adminEmailHtml = `
    <div dir="rtl" style="font-family: sans-serif;">
      <h2>פנייה חדשה - לפני שחותמים</h2>
      <p><strong>שם:</strong> ${escapeHtml(contactName)}</p>
      <p><strong>טלפון:</strong> ${escapeHtml(contactPhone)}</p>
      <p><strong>אימייל:</strong> ${escapeHtml(contactEmail) || "-"}</p>
      <p><strong>מעסיק:</strong> ${escapeHtml(employerName)}</p>
      <p><strong>תפקיד:</strong> ${escapeHtml(roleTitle)}</p>
      ${deadlineLine}
      ${mediaUrlEmailRow(mediaUrl)}
      <p><strong>מסמכים שהתקבלו:</strong> ${storedCount}/${documents.length}</p>
      <h3>סריקת מילות מפתח מול מאגר דיני עבודה</h3>
      <ul>${matchHitsHtml}</ul>
      ${geminiMatchHtml}
      <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
    </div>`;
  const adminEmailSubject = deadline
    ? `⏰ פנייה חדשה - לפני שחותמים: ${contactName} (מועד: ${deadline})`
    : `פנייה חדשה - לפני שחותמים: ${contactName}`;
  const adminResult = await notifyOpsRecipients(env, { subject: adminEmailSubject, html: adminEmailHtml, replyTo: contactEmail || undefined });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "before_sign",
    eventType: adminResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "system",
    metadata: { to: TO_EMAIL, resendId: adminResult.id, error: adminResult.error },
  });
  if (adminResult.ok) await applyServiceGmailLabel(env, "before_sign", adminEmailSubject);

  // No email on submit: the customer's first email is the payment confirmation.

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

// ---------------------------------------------------------------------------
// Candidate screening ("Last Mile") - employer intake, candidate video
// recording, admin review/approval, employer report delivery. Real
// end-to-end wiring of infrastructure that already existed (question bank,
// R2 video storage, the honestly-scoped Gemini content-summary call) but
// was never connected to anything a user could reach - see
// candidate-screening.astro, which was previously a no-op alert().
// ---------------------------------------------------------------------------

interface ScreeningCandidateInput {
  slot: number;
  fullName: string;
  phone: string;
  email: string;
  roleDefinition: string;
  dilemma: string;
  notes: string;
  cvFileName?: string;
  cvFileType?: string;
  cvFileBase64?: string;
}

async function dispatchScreeningInvitesAfterPayment(env: Env, request: Request, serviceRequestId: string): Promise<void> {
  if (!env.DB) return;
  const screening = await getScreeningRequestByServiceRequestId(env.DB, serviceRequestId);
  if (!screening) return;
  const candidates = await listScreeningCandidates(env.DB, screening.id);
  if (candidates.length === 0 || candidates.every((c) => Boolean(c.invite_sent_at))) return;

  const origin = new URL(request.url).origin;
  const inviteRows = candidates.map((c) => {
    const url = `${origin}/screening/record/${c.invite_token}`;
    return {
      name: c.full_name,
      url,
      phone: c.phone,
      email: (c.notes || "").match(/email:(\S+)/)?.[1] || "",
      href: screeningWhatsAppHref(c.phone, screeningInviteMessage(c.full_name, screening.company_name, url)),
    };
  });

  for (const row of inviteRows) {
    if (!row.email) continue;
    await sendEmail(env, {
      to: row.email,
      subject: `הקלטת וידאו לסינון שטח — ${screening.company_name}`,
      html: `<div dir="rtl" style="font-family:sans-serif">
        <p>שלום ${escapeHtml(row.name)},</p>
        <p>הוזמנת להקליט מענה קצר לשאלות שטח (לפחות דקה, ממחשב בלבד).</p>
        <p><a href="${escapeHtml(row.url)}">לפתיחת דף ההקלטה</a></p>
      </div>`,
    }).catch(() => null);
  }

  const inviteListHtml = inviteRows
    .map((l) => `<li>${escapeHtml(l.name)}: <a href="${escapeHtml(l.href)}">שליחת קישור ההקלטה בוואטסאפ</a> · <a href="${escapeHtml(l.url)}">קישור ישיר</a></li>`)
    .join("");
  const adminUrl = `${origin}/admin/screening/${screening.id}`;
  await notifyOpsRecipients(env, {
    subject: `תשלום אומת — קישורי הקלטה נשלחו — ${screening.company_name}`,
    html: `<div dir="rtl" style="font-family:sans-serif"><p>נשלח מייל למועמדים. wa.me למעסיק:</p><ul>${inviteListHtml}</ul><p><a href="${adminUrl}">ניהול התיק</a></p></div>`,
    replyTo: screening.hr_email,
  }).catch(() => null);

  if (screening.hr_email) {
    await sendEmail(env, {
      to: screening.hr_email,
      subject: `קישורי הקלטת וידאו למועמדים — ${screening.company_name}`,
      html: `<div dir="rtl" style="font-family:sans-serif"><p>התשלום נקלט. לכל מועמד נשלח מייל עם קישור ההקלטה. כאן קישורי wa.me לשליחה ידנית לנייד שמילאתם:</p><ul>${inviteListHtml}</ul></div>`,
    }).catch(() => null);
  }

  await markScreeningInvitesSent(env.DB, screening.id);
  await updateScreeningRequestStatus(env.DB, screening.id, "AWAITING_VIDEOS");
}

async function handleSubmitScreening(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) {
    return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  }
  if (!env.DB || !env.CV_FILES) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const companyName = sanitizeHeaderField(body.companyName, 150);
  const contactName = sanitizeHeaderField(body.contactName, 120);
  const hrEmail = sanitizeHeaderField(body.hrEmail, 150);
  const hrPhone = sanitizeHeaderField(body.hrPhone, 30);
  if (!companyName || !hrEmail) {
    return Response.json({ error: "חסרים שדות חובה (שם חברה ואימייל)." }, { status: 400 });
  }

  const candidatesRaw = Array.isArray(body.candidates) ? (body.candidates as unknown[]) : [];
  const candidates: ScreeningCandidateInput[] = [];
  for (const raw of candidatesRaw.slice(0, 3)) {
    if (typeof raw !== "object" || raw === null) continue;
    const c = raw as Record<string, unknown>;
    const fullName = sanitizeHeaderField(c.fullName, 100);
    const phone = sanitizeHeaderField(c.phone, 30);
    const email = sanitizeHeaderField(c.email, 150);
    const dilemma = typeof c.dilemma === "string" ? c.dilemma.trim().slice(0, 2000) : "";
    const cvFileBase64 = typeof c.cvFileBase64 === "string" ? c.cvFileBase64 : "";
    if (!fullName || !phone || !email || !dilemma || !cvFileBase64) continue;
    candidates.push({
      slot: candidates.length + 1,
      fullName,
      phone,
      email,
      roleDefinition: sanitizeHeaderField(c.roleDefinition, 300),
      dilemma,
      notes: [`email:${email}`, typeof c.notes === "string" ? c.notes.slice(0, 1800) : ""].filter(Boolean).join("\n"),
      cvFileName: typeof c.cvFileName === "string" ? c.cvFileName.slice(0, 200) : undefined,
      cvFileType: typeof c.cvFileType === "string" ? c.cvFileType : undefined,
      cvFileBase64,
    });
  }
  if (candidates.length === 0) {
    return Response.json({ error: "יש להזין לפחות מועמד אחד עם שם, נייד, מייל, קו״ח והתלבטות." }, { status: 400 });
  }

  for (const c of candidates) {
    if (!c.cvFileName || !c.cvFileType || !c.cvFileBase64) {
      return Response.json({ error: `חסר קובץ קו״ח עבור ${c.fullName}.` }, { status: 400 });
    }
    try {
      const bytes = new Uint8Array(base64ToArrayBuffer(c.cvFileBase64));
      const uploadCheck = inspectUpload({ filename: c.cvFileName, declaredType: c.cvFileType, bytes, maxBytes: CV_POLISH_MAX_FILE_BYTES });
      if (uploadCheck.decision === "REJECT") {
        return Response.json({ error: `קובץ קו״ח של ${c.fullName} לא התקבל. PDF או Word עד 5MB.` }, { status: 400 });
      }
    } catch {
      return Response.json({ error: `לא ניתן לקרוא את קובץ הקו״ח של ${c.fullName}.` }, { status: 400 });
    }
  }

  const customerId = await upsertCustomer(env.DB, { email: hrEmail, phone: hrPhone });
  const screeningUnitIls = (await getServicePriceIls(env.DB, "candidate_screening", await flatPriceIls(env))) ?? PRICES.candidate_screening;
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "candidate_screening",
    contactName: contactName || companyName,
    contactEmail: hrEmail,
    contactPhone: hrPhone,
    payload: {
      companyName,
      contactName: contactName || companyName,
      candidateCount: String(candidates.length),
      expectedAmountIls: String(screeningUnitIls * candidates.length),
    },
  });
  const screeningRequestId = await createScreeningRequest(env.DB, { serviceRequestId, customerId, companyName, hrEmail, hrPhone });

  const usedQuestionIds = new Set<string>();
  for (const c of candidates) {
    let cvFileKey: string | undefined;
    if (c.cvFileBase64 && c.cvFileName && c.cvFileType) {
      try {
        const bytes = new Uint8Array(base64ToArrayBuffer(c.cvFileBase64));
        const uploadCheck = inspectUpload({ filename: c.cvFileName, declaredType: c.cvFileType, bytes, maxBytes: CV_POLISH_MAX_FILE_BYTES });
        if (uploadCheck.decision !== "REJECT") {
          cvFileKey = generateScreeningCvStorageKey(c.cvFileName);
          await putCvFile(env.CV_FILES, cvFileKey, bytes.buffer, c.cvFileType);
        }
      } catch (e) {
        console.error("screening CV store failed", e);
      }
    }

    const inviteToken = generateSecureToken();
    const picked = pickScreeningQuestions(5, usedQuestionIds);
    const questionIds = picked.map((q) => q.id);
    for (const id of questionIds) usedQuestionIds.add(id);
    await createScreeningCandidate(env.DB, {
      screeningRequestId,
      slot: c.slot,
      fullName: c.fullName,
      phone: c.phone,
      roleDefinition: c.roleDefinition || undefined,
      dilemma: c.dilemma || undefined,
      notes: c.notes || undefined,
      cvFileKey,
      cvOriginalFilename: c.cvFileName,
      inviteToken,
      questionIds,
    });
  }

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const adminEmailHtml = `
    <div dir="rtl" style="font-family: sans-serif;">
      <h2>תיק סינון מועמדים חדש - ${escapeHtml(companyName)}</h2>
      <p><strong>איש קשר:</strong> ${escapeHtml(contactName || companyName)}</p>
      <p><strong>אימייל לחשבונית:</strong> ${escapeHtml(hrEmail)}</p>
      <p><strong>מספר מועמדים / סכום:</strong> ${candidates.length} × ${screeningUnitIls} = ${screeningUnitIls * candidates.length} ₪</p>
      <p>ממתין לתשלום. אחרי PayPal יישלח מייל למועמדים עם קישור ההקלטה, ולמעסיק יישלחו גם קישורי wa.me.</p>
      <p><a href="${adminUrl}">פתיחת הבקשה באזור הניהול</a></p>
    </div>`;
  const screeningAdminSubject = `תיק סינון מועמדים חדש - ${companyName}`;
  const adminResult = await notifyOpsRecipients(env, { subject: screeningAdminSubject, html: adminEmailHtml, replyTo: hrEmail });

  // No email on submit: the first email is the payment confirmation.

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "candidate_screening",
    eventType: adminResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "system",
    metadata: { to: TO_EMAIL, resendId: adminResult.id, error: adminResult.error },
  });
  if (adminResult.ok) await applyServiceGmailLabel(env, "candidate_screening", screeningAdminSubject);

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId, screeningRequestId, whatsappLinks: [] });
}

async function handleScreeningRecordPage(token: string, env: Env): Promise<Response> {
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  const candidate = await getScreeningCandidateByToken(env.DB, token);
  if (!candidate) return new Response("קישור לא תקין.", { status: 404 });
  if (!candidate.invite_sent_at) {
    return new Response("הקישור ייפתח אחרי שהמעסיק ישלים את התשלום.", { status: 403, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }
  const screeningRequest = await getScreeningRequest(env.DB, candidate.screening_request_id);
  if (!screeningRequest) return new Response("לא נמצא.", { status: 404 });
  const questionIds: string[] = candidate.question_ids_json ? JSON.parse(candidate.question_ids_json) : [];
  const questions = getQuestionsByIds(questionIds);
  return new Response(
    renderScreeningRecordPage({ candidate, questions, companyName: screeningRequest.company_name, token }),
    { headers: HTML_HEADERS },
  );
}

async function handleAdminScreeningDetail(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const screeningRequest = await getScreeningRequest(env.DB, id);
  if (!screeningRequest) return new Response("לא נמצא.", { status: 404 });
  const candidates = await listScreeningCandidates(env.DB, id);
  const videosByCandidate = new Map<string, Awaited<ReturnType<typeof listScreeningVideosForCandidate>>>();
  for (const c of candidates) {
    videosByCandidate.set(c.id, await listScreeningVideosForCandidate(env.DB, c.id));
  }
  const report = await getScreeningReport(env.DB, id);
  return new Response(
    renderScreeningAdminDetail({
      screeningRequest,
      candidates,
      videosByCandidate,
      report,
      origin: new URL(request.url).origin,
    }),
    { headers: HTML_HEADERS },
  );
}

async function handleAdminScreeningSaveReport(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const screeningRequest = await getScreeningRequest(env.DB, id);
  if (!screeningRequest) return new Response("לא נמצא.", { status: 404 });
  const form = await request.formData();
  const comparativeAssessment = sanitizeHeaderField(form.get("comparativeAssessment"), 10000) || (form.get("comparativeAssessment")?.toString().slice(0, 10000) ?? "");
  const report = await getOrCreateScreeningReport(env.DB, id);
  await updateScreeningReport(env.DB, report.id, comparativeAssessment);
  return Response.redirect(new URL(`/admin/screening/${id}`, request.url).toString(), 302);
}

async function handleAdminScreeningPublish(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const screeningRequest = await getScreeningRequest(env.DB, id);
  if (!screeningRequest) return new Response("לא נמצא.", { status: 404 });
  await deliverScreeningReport(env, screeningRequest, new URL(request.url).origin, "admin");
  return Response.redirect(new URL(`/admin/screening/${id}`, request.url).toString(), 302);
}

/** Publishes the report, marks the file COMPLETED and emails the employer their personal link. */
async function deliverScreeningReport(
  env: Env,
  screeningRequest: NonNullable<Awaited<ReturnType<typeof getScreeningRequest>>>,
  origin: string,
  actor: "admin" | "system",
): Promise<void> {
  const report = await getOrCreateScreeningReport(env.DB, screeningRequest.id);
  await publishScreeningReport(env.DB, report.id);
  await updateScreeningRequestStatus(env.DB, screeningRequest.id, "COMPLETED");

  let token = await getPortalTokenForRequest(env.DB, screeningRequest.service_request_id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, screeningRequest.service_request_id, token);
  }
  await logEvent(env.DB, {
    requestId: screeningRequest.service_request_id,
    serviceType: "candidate_screening",
    eventType: "ADMIN_ACTION",
    actorType: actor,
    metadata: { action: actor === "system" ? "auto_publish_screening_report" : "publish_screening_report", screeningRequestId: screeningRequest.id },
  });

  const reportUrl = new URL(`/screening/report/${token}`, origin).toString();
  const html = `
    <div dir="rtl" style="font-family: sans-serif;">
      <h2>חוות הדעת שלך מוכנה - ${escapeHtml(screeningRequest.company_name)}</h2>
      <p>הדוח מוכן לצפייה בקישור האישי:</p>
      <p><a href="${reportUrl}">צפייה בחוות הדעת</a></p>
    </div>`;
  const result = await sendEmail(env, { to: screeningRequest.hr_email, subject: "חוות הדעת שלך מוכנה | על האספלט", html });
  await logEvent(env.DB, {
    requestId: screeningRequest.service_request_id,
    serviceType: "candidate_screening",
    eventType: result.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType: "system",
    metadata: { to: screeningRequest.hr_email, resendId: result.id, error: result.error },
  });

  if (actor === "system") {
    const adminUrl = new URL(`/admin/screening/${screeningRequest.id}`, origin).toString();
    await notifyOpsRecipients(env, {
      subject: `[בקרה] דוח סינון נמסר אוטומטית - ${screeningRequest.company_name}`,
      html: `<div dir="rtl" style="font-family: sans-serif;"><p>כל המועמדים השלימו הקלטות, הניתוח הושלם והדוח נמסר למעסיק (${escapeHtml(screeningRequest.hr_email)}). הודעה לבקרה בלבד — אין פעולה נדרשת.</p><p><a href="${adminUrl}">פתיחת התיק</a></p></div>`,
    }).catch(() => null);
  }
}

/**
 * Zero human bottleneck: when every candidate in the file has recorded all
 * assigned answers and every recording has an AI content summary, compose
 * the comparative report from those summaries and deliver it. If any
 * summary is missing (e.g. Gemini unavailable) the file stays for the admin.
 */
async function maybeAutoDeliverScreeningReport(env: Env, screeningRequestId: string, origin: string): Promise<boolean> {
  if (!env.DB) return false;
  const screeningRequest = await getScreeningRequest(env.DB, screeningRequestId);
  if (!screeningRequest) return false;
  const existing = await getScreeningReport(env.DB, screeningRequestId);
  if (existing?.status === "PUBLISHED") return false;
  const candidates = await listScreeningCandidates(env.DB, screeningRequestId);
  if (candidates.length === 0 || candidates.some((c) => !c.video_completed_at)) return false;

  const sections: string[] = [];
  for (const candidate of candidates) {
    const videos = await listScreeningVideosForCandidate(env.DB, candidate.id);
    if (videos.length === 0 || videos.some((v) => !v.ai_content_summary)) return false;
    const lines = videos.map((v) => {
      const observations: string[] = v.ai_notable_observations_json ? JSON.parse(v.ai_notable_observations_json) : [];
      return [`• ${v.question_text}`, `  ${v.ai_content_summary}`, ...observations.map((o) => `  – ${o}`)].join("\n");
    });
    sections.push([`${candidate.full_name}${candidate.role_definition ? ` — ${candidate.role_definition}` : ""}`, ...lines].join("\n"));
  }
  const assessment = [
    `סיכום תשובות המועמדים לפי הקלטות הווידאו (${candidates.length} מועמדים).`,
    "הסיכום מבוסס על תוכן התשובות בלבד — לא על מראה, מבטא או שפת גוף.",
    "",
    sections.join("\n\n"),
  ].join("\n");

  const report = await getOrCreateScreeningReport(env.DB, screeningRequestId);
  if (!report.comparative_assessment?.trim()) {
    await updateScreeningReport(env.DB, report.id, assessment.slice(0, 10000));
  }
  await deliverScreeningReport(env, screeningRequest, origin, "system");
  return true;
}

async function handleScreeningReportPage(token: string, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const screeningRequest = await getScreeningRequestByServiceRequestId(env.DB, serviceRequestId);
  if (!screeningRequest) return new Response("לא נמצא.", { status: 404 });
  const report = await getScreeningReport(env.DB, screeningRequest.id);
  if (!report || report.status !== "PUBLISHED") {
    return new Response(renderScreeningReportPendingPage(), { headers: HTML_HEADERS });
  }
  const candidates = await listScreeningCandidates(env.DB, screeningRequest.id);
  return new Response(renderScreeningReportPage({ screeningRequest, candidates, report }), { headers: HTML_HEADERS });
}

async function handleAdminScreeningCvView(candidateId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const row = await env.DB.prepare(`SELECT cv_file_key, cv_original_filename FROM screening_candidates WHERE id = ?`)
    .bind(candidateId)
    .first<{ cv_file_key: string | null; cv_original_filename: string | null }>();
  if (!row?.cv_file_key) return new Response("לא נמצא.", { status: 404 });
  const object = await getCvFile(env.CV_FILES, row.cv_file_key);
  if (!object) return new Response("הקובץ לא נמצא באחסון.", { status: 404 });
  return new Response(object.body, {
    headers: { "Content-Disposition": `inline; filename="${(row.cv_original_filename ?? "cv").replace(/"/g, "")}"` },
  });
}

// ---------------------------------------------------------------------------
// ASPHALT MATCH - real two-sided intake, scoring, and admin-mediated
// connection. See match-scoring.ts for the calculateMatchScore() wiring
// (that scoring function was real but only ever ran against hardcoded demo
// data before this). No contact info is ever shown to the other side
// automatically - a strong match only generates an admin notification;
// Oded decides whether and how to connect the two parties.
// ---------------------------------------------------------------------------

const MATCH_STRONG_SCORE_THRESHOLD = 8.0;

async function runMatchScoringForAgent(env: Env, agentId: string): Promise<void> {
  if (!env.DB) return;
  const agent = await getMatchAgentProfile(env.DB, agentId);
  if (!agent || agent.status !== "ACTIVE") return;
  const jobs = await listActiveMatchJobs(env.DB);
  for (const job of jobs) {
    const result = scoreAgentAgainstJob(agent, job);
    const pair = await upsertMatchPair(env.DB, { agentId: agent.id, jobId: job.id, score: result.score, grade: result.grade });
    if (result.score >= MATCH_STRONG_SCORE_THRESHOLD && !pair.notified) {
      await notifyAdminOfStrongMatch(env, pair.id, agent, job, result.score);
    }
  }
}

async function runMatchScoringForJob(env: Env, jobId: string): Promise<void> {
  if (!env.DB) return;
  const job = await getMatchEmployerJob(env.DB, jobId);
  if (!job || job.status !== "ACTIVE") return;
  const agents = await listActiveMatchAgents(env.DB);
  for (const agent of agents) {
    const result = scoreAgentAgainstJob(agent, job);
    const pair = await upsertMatchPair(env.DB, { agentId: agent.id, jobId: job.id, score: result.score, grade: result.grade });
    if (result.score >= MATCH_STRONG_SCORE_THRESHOLD && !pair.notified) {
      await notifyAdminOfStrongMatch(env, pair.id, agent, job, result.score);
    }
  }
}

async function notifyAdminOfStrongMatch(
  env: Env,
  pairId: string,
  agent: Awaited<ReturnType<typeof getMatchAgentProfile>>,
  job: Awaited<ReturnType<typeof getMatchEmployerJob>>,
  score: number,
): Promise<void> {
  if (!agent || !job) return;
  const result = await notifyOpsRecipients(env, {
    subject: `התאמת MATCH חזקה (${score}/10) - ${escapeHtml(job.role_title)}`,
    html: `
      <div dir="rtl" style="font-family: sans-serif;">
        <h2>נמצאה התאמה חזקה - ציון ${score}/10</h2>
        <p><strong>מועמד/ת:</strong> ${escapeHtml(agent.full_name)} (${escapeHtml(agent.phone)}) - אזור ${escapeHtml(agent.region)}, ${agent.experience_years} שנות ניסיון</p>
        <p><strong>משרה:</strong> ${escapeHtml(job.role_title)} אצל ${escapeHtml(job.company_confidential ? "[חסוי]" : job.company_name || "-")} (${escapeHtml(job.hr_email)}) - אזור ${escapeHtml(job.region)}</p>
        <p style="color:#888; font-size:13px;">שום פרט לא הועבר לצד השני - זו הודעה פנימית בלבד. יש לבדוק ולחבר בין הצדדים ידנית אם רלוונטי.</p>
      </div>`,
  });
  if (result.ok && env.DB) {
    await markMatchPairNotified(env.DB, pairId);
  }
  await introduceMatchPairToBothSides(env, pairId, agent, job, score);
}

// ---------------------------------------------------------------------------
// Two-sided MATCH introduction with consent.
//
// Both sides are told immediately that a match exists, but the intro email
// carries no identifying detail about the other party. Contact details are
// released only once BOTH sides clicked their confirm link - that double
// opt-in is what makes the automatic exchange of a candidate's phone number
// legitimate. The ops alert still fires first, so Oded sees every strong match
// regardless of what the two parties do.
// ---------------------------------------------------------------------------

const MATCH_REGION_LABELS: Record<string, string> = {
  north: "צפון",
  center: "מרכז",
  south: "דרום",
  jerusalem: "ירושלים והסביבה",
  national: "ארצי",
};

function matchRegionLabel(region: string): string {
  return MATCH_REGION_LABELS[region] ?? region;
}

async function matchConnectToken(pairId: string, side: MatchSide): Promise<string> {
  return sha256Hex(`match-connect:${pairId}:${side}`);
}

async function introduceMatchPairToBothSides(
  env: Env,
  pairId: string,
  agent: MatchAgentProfileRow | null,
  job: MatchEmployerJobRow | null,
  score: number,
): Promise<void> {
  if (!env.DB || !agent || !job) return;
  const pair = await getMatchPairById(env.DB, pairId);
  if (!pair) return;
  const origin = "https://al-haasfalt.com";

  if (agent.email && !pair.agent_intro_sent_at) {
    const token = await matchConnectToken(pairId, "agent");
    const mail = buildMatchIntroEmail({
      side: "agent",
      roleTitle: job.role_title,
      regionLabel: matchRegionLabel(job.region),
      scoreOutOfTen: score,
      experienceYears: agent.experience_years,
      confirmUrl: new URL(`/match/connect/${token}`, origin).toString(),
    });
    const sent = await sendEmail(env, { to: agent.email, subject: mail.subject, html: mail.html }).catch(() => null);
    if (sent) await markMatchPairIntroSent(env.DB, pairId, "agent");
  }

  if (job.hr_email && !pair.employer_intro_sent_at) {
    const token = await matchConnectToken(pairId, "employer");
    const mail = buildMatchIntroEmail({
      side: "employer",
      roleTitle: job.role_title,
      regionLabel: matchRegionLabel(agent.region),
      scoreOutOfTen: score,
      experienceYears: agent.experience_years,
      confirmUrl: new URL(`/match/connect/${token}`, origin).toString(),
    });
    const sent = await sendEmail(env, { to: job.hr_email, subject: mail.subject, html: mail.html }).catch(() => null);
    if (sent) await markMatchPairIntroSent(env.DB, pairId, "employer");
  }
}

/** Resolves a consent link back to its pair and side, following the same
 * re-derive-and-compare approach as resolveMatchStatusToken. */
async function resolveMatchConnectToken(
  db: D1Database,
  token: string,
): Promise<{ pairId: string; side: MatchSide } | null> {
  for (const pair of await listIntroducedMatchPairs(db)) {
    for (const side of ["agent", "employer"] as const) {
      if (constantTimeEqual(await matchConnectToken(pair.id, side), token)) return { pairId: pair.id, side };
    }
  }
  return null;
}

function matchConsentPage(message: string, note = ""): Response {
  return new Response(
    `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>MATCH | על האספלט</title></head>
    <body style="font-family:Heebo,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;text-align:center;color:#1a2a4a;">
      <h2>${escapeHtml(message)}</h2>
      ${note ? `<p style="color:#667;">${escapeHtml(note)}</p>` : ""}
    </body></html>`,
    { headers: HTML_HEADERS },
  );
}

async function handleMatchConnectConfirm(token: string, env: Env): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const resolved = await resolveMatchConnectToken(env.DB, token);
  if (!resolved) return matchConsentPage("קישור לא תקין או שפג תוקפו.");

  const pair = await recordMatchPairInterest(env.DB, resolved.pairId, resolved.side);
  if (!pair) return matchConsentPage("קישור לא תקין או שפג תוקפו.");

  const bothConfirmed = Boolean(pair.agent_interest_at && pair.employer_interest_at);
  if (!bothConfirmed) {
    return matchConsentPage("תודה, האישור נרשם.", "ברגע שגם הצד השני יאשר, שני הצדדים יקבלו את פרטי הקשר במייל.");
  }
  if (pair.connected_at) {
    return matchConsentPage("החיבור כבר נוצר.", "פרטי הקשר נשלחו אליך במייל.");
  }

  const agent = await getMatchAgentProfile(env.DB, pair.agent_id);
  const job = await getMatchEmployerJob(env.DB, pair.job_id);
  if (!agent || !job) return matchConsentPage("תודה, האישור נרשם.", "נחזור אליך עם ההמשך.");

  const employerDisplayName = job.company_confidential
    ? job.hr_contact_name
    : [job.hr_contact_name, job.company_name].filter(Boolean).join(" · ");

  if (agent.email) {
    const mail = buildMatchConnectionEmail({
      side: "agent",
      roleTitle: job.role_title,
      otherPartyName: employerDisplayName || job.hr_contact_name,
      otherPartyPhone: job.hr_phone,
      otherPartyEmail: job.hr_email,
    });
    await sendEmail(env, { to: agent.email, subject: mail.subject, html: mail.html }).catch(() => null);
  }
  const employerMail = buildMatchConnectionEmail({
    side: "employer",
    roleTitle: job.role_title,
    otherPartyName: agent.full_name,
    otherPartyPhone: agent.phone,
    otherPartyEmail: agent.email,
  });
  await sendEmail(env, { to: job.hr_email, subject: employerMail.subject, html: employerMail.html }).catch(() => null);

  await markMatchPairConnected(env.DB, pair.id);
  await notifyOpsRecipients(env, {
    subject: `חיבור MATCH הושלם — ${job.role_title}`,
    html: `<div dir="rtl" style="font-family:sans-serif;color:#1a2a4a;">
      <p>שני הצדדים אישרו ופרטי הקשר נמסרו.</p>
      <p>מועמד/ת: ${escapeHtml(agent.full_name)} · משרה: ${escapeHtml(job.role_title)} · ציון ${pair.score}/10</p>
    </div>`,
  });

  return matchConsentPage("שני הצדדים אישרו — פרטי הקשר נשלחו במייל.", "מכאן ההמשך ישיר ביניכם. בהצלחה.");
}

// ---------------------------------------------------------------------------
// MATCH nudge mechanism - gentle, not spammy: a listing that hasn't been
// confirmed as still active in MATCH_NUDGE_STALE_DAYS gets exactly one
// reminder email with a status link, then waits MATCH_NUDGE_STALE_DAYS again
// before the next one. Runs off the existing weekly Sunday cron, no new
// scheduler needed.
// ---------------------------------------------------------------------------

const MATCH_NUDGE_STALE_DAYS = 14;

async function matchStatusToken(id: string): Promise<string> {
  return sha256Hex(`match-status:${id}`);
}

async function runMatchNudges(env: Env): Promise<void> {
  if (!env.DB) return;
  const cutoff = new Date(Date.now() - MATCH_NUDGE_STALE_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const staleAgents = await listStaleActiveMatchAgents(env.DB, cutoff);
  for (const agent of staleAgents) {
    const token = await matchStatusToken(agent.id);
    const result = await sendEmail(env, {
      to: agent.email || TO_EMAIL,
      subject: "עדיין מחפש/ת עבודה? - עדכון קצר במאגר MATCH",
      html: `
        <div dir="rtl" style="font-family: sans-serif; line-height: 1.7;">
          <p>שלום ${escapeHtml(agent.full_name)},</p>
          <p>הפרופיל שלך פעיל במאגר MATCH כבר תקופה. רק כדי לוודא שהמידע עדיין רלוונטי:</p>
          <p style="margin: 20px 0;">
            <a href="https://al-haasfalt.com/match/status/${token}" style="background:#F97316;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">לעדכון סטטוס</a>
          </p>
          <p style="color:#888;font-size:13px;">אם לא תעדכן/י, הפרופיל פשוט יישאר פעיל כרגיל - זו רק בדיקה עדינה, לא צריך לפעול אם הכל בסדר.</p>
        </div>`,
    });
    if (result.ok) await markMatchAgentNudged(env.DB, agent.id);
  }

  const staleJobs = await listStaleActiveMatchJobs(env.DB, cutoff);
  for (const job of staleJobs) {
    const token = await matchStatusToken(job.id);
    const result = await sendEmail(env, {
      to: job.hr_email,
      subject: "המשרה עדיין פתוחה? - עדכון קצר במאגר MATCH",
      html: `
        <div dir="rtl" style="font-family: sans-serif; line-height: 1.7;">
          <p>שלום ${escapeHtml(job.hr_contact_name)},</p>
          <p>המשרה "${escapeHtml(job.role_title)}" עדיין רשומה כפתוחה במאגר MATCH. אם כבר סגרתם איוש - כדאי לעדכן כדי שהמאגר יישאר מדויק:</p>
          <p style="margin: 20px 0;">
            <a href="https://al-haasfalt.com/match/status/${token}" style="background:#1E40AF;color:#fff;padding:12px 20px;border-radius:8px;text-decoration:none;font-weight:bold;">לעדכון סטטוס</a>
          </p>
          <p style="color:#888;font-size:13px;">אם לא תעדכנו, המשרה פשוט תישאר פתוחה כרגיל - זו רק בדיקה עדינה.</p>
        </div>`,
    });
    if (result.ok) await markMatchJobNudged(env.DB, job.id);
  }
}

async function handleMatchStatusPage(token: string, env: Env): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const { kind, record } = await resolveMatchStatusToken(env.DB, token);
  if (!kind || !record) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404, headers: HTML_HEADERS });

  const label = kind === "agent" ? "הפרופיל שלך" : `המשרה "${escapeHtml((record as MatchEmployerJobRow).role_title)}"`;
  return new Response(
    `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>עדכון סטטוס - MATCH</title>
    <meta name="viewport" content="width=device-width, initial-scale=1"></head>
    <body style="font-family:sans-serif;max-width:480px;margin:60px auto;padding:0 20px;text-align:center;">
      <h2>${label} - עדיין רלוונטי?</h2>
      <form method="POST" action="/api/match/status/${token}" style="margin-top:30px;">
        <button name="action" value="keep" style="background:#16A34A;color:#fff;border:0;padding:14px 24px;border-radius:8px;font-size:16px;margin:6px;cursor:pointer;">כן, עדיין רלוונטי</button>
        <button name="action" value="close" style="background:#DC2626;color:#fff;border:0;padding:14px 24px;border-radius:8px;font-size:16px;margin:6px;cursor:pointer;">כבר סגרתי, הסר אותי מהמאגר</button>
      </form>
    </body></html>`,
    { headers: HTML_HEADERS },
  );
}

async function resolveMatchStatusToken(
  db: D1Database,
  token: string,
): Promise<{ kind: "agent" | "job" | null; record: MatchAgentProfileRow | MatchEmployerJobRow | null }> {
  // Tokens aren't stored - re-derive and check both tables' ACTIVE rows.
  // MATCH volume is small enough that this is cheap; avoids a new column.
  const agents = await db.prepare(`SELECT * FROM match_agent_profiles WHERE status = 'ACTIVE'`).all<MatchAgentProfileRow>();
  for (const a of agents.results ?? []) {
    if (constantTimeEqual(await matchStatusToken(a.id), token)) return { kind: "agent", record: a };
  }
  const jobs = await db.prepare(`SELECT * FROM match_employer_jobs WHERE status = 'ACTIVE'`).all<MatchEmployerJobRow>();
  for (const j of jobs.results ?? []) {
    if (constantTimeEqual(await matchStatusToken(j.id), token)) return { kind: "job", record: j };
  }
  return { kind: null, record: null };
}

async function handleMatchStatusSubmit(token: string, request: Request, env: Env): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const { kind, record } = await resolveMatchStatusToken(env.DB, token);
  if (!kind || !record) return new Response("קישור לא תקין.", { status: 404, headers: HTML_HEADERS });

  const formData = await request.formData();
  const action = formData.get("action");

  if (kind === "agent") {
    if (action === "close") await closeMatchAgentProfile(env.DB, record.id);
    else await touchMatchAgentProfile(env.DB, record.id);
  } else {
    if (action === "close") await closeMatchEmployerJob(env.DB, record.id);
    else await touchMatchEmployerJob(env.DB, record.id);
  }

  const message = action === "close" ? "הוסר מהמאגר. תודה שעדכנת." : "תודה, הפרופיל ממשיך להיות פעיל.";
  return new Response(
    `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><title>עודכן - MATCH</title></head>
    <body style="font-family:sans-serif;max-width:480px;margin:60px auto;padding:0 20px;text-align:center;">
      <h2>${message}</h2>
    </body></html>`,
    { headers: HTML_HEADERS },
  );
}

async function handleSubmitMatchCandidate(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const fullName = sanitizeHeaderField(body.fullName, 100);
  const phone = sanitizeHeaderField(body.phone, 30);
  const email = sanitizeHeaderField(body.email, 150);
  const regionRaw = sanitizeHeaderField(body.region, 20);
  const region = regionRaw;
  if (!fullName || !phone || !email || !region) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  if (!isIsraeliPhone(phone.replace(/[-\s]/g, ""))) {
    return Response.json({ error: "מספר טלפון ישראלי לא תקין." }, { status: 400 });
  }
  if (body.privacyConsent !== true) {
    return Response.json({ error: "יש לאשר יצירת פרופיל ממוסך." }, { status: 400 });
  }
  const categories = Array.isArray(body.categories) ? (body.categories as unknown[]).filter((c) => typeof c === "string").slice(0, 16) as string[] : [];
  const customerType = sanitizeHeaderField(body.customerType, 10) || "b2b";
  const experienceYears = Math.max(0, Math.min(50, Number(body.experienceYears) || 0));
  const militaryService = sanitizeHeaderField(body.militaryService, 200);
  const licenseTypes = Array.isArray(body.licenseTypes) ? (body.licenseTypes as unknown[]).filter((c) => typeof c === "string").slice(0, 5) as string[] : [];
  const languages = typeof body.languages === "object" && body.languages ? (body.languages as Record<string, unknown>) : {};
  const clampLang = (v: unknown) => Math.max(0, Math.min(10, Number(v) || 0));

  const customerId = await upsertCustomer(env.DB, { email, phone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "match_candidate",
    contactName: fullName,
    contactEmail: email,
    contactPhone: phone,
    payload: {
      region,
      jobTerritory: regionRaw,
      categoryCount: String(categories.length),
      candidateCity: sanitizeHeaderField(body.candidateCity, 80),
      employmentStatus: sanitizeHeaderField(body.employmentStatus, 40),
      employmentClassification: sanitizeHeaderField(body.employmentClassification, 20),
      licenseClass: sanitizeHeaderField(body.licenseClass, 20),
      primaryVertical: sanitizeHeaderField(body.primaryVertical, 60),
      secondaryVertical: sanitizeHeaderField(body.secondaryVertical, 60),
      experienceBand: sanitizeHeaderField(body.experienceBand, 10),
      pastMonthlyRevenue: sanitizeHeaderField(body.pastMonthlyRevenue, 20),
      knownClientTypes: Array.isArray(body.knownClientTypes) ? (body.knownClientTypes as string[]).join(",") : "",
      fieldSoftware: Array.isArray(body.fieldSoftware) ? (body.fieldSoftware as string[]).join(",") : "",
    },
  });

  let cvFileKey: string | undefined;
  let cvOriginalFilename: string | undefined;
  if (typeof body.cvFileBase64 === "string" && typeof body.cvFileName === "string" && typeof body.cvFileType === "string") {
    try {
      const bytes = new Uint8Array(base64ToArrayBuffer(body.cvFileBase64));
      const check = inspectUpload({ filename: body.cvFileName, declaredType: body.cvFileType, bytes, maxBytes: CV_POLISH_MAX_FILE_BYTES });
      if (check.decision !== "REJECT") {
        cvFileKey = generateMatchCvStorageKey(body.cvFileName);
        await putCvFile(env.CV_FILES, cvFileKey, bytes.buffer, body.cvFileType);
        cvOriginalFilename = body.cvFileName;
      }
    } catch (e) {
      console.error("match candidate CV store failed", e);
    }
  }

  const agentId = await createMatchAgentProfile(env.DB, {
    serviceRequestId,
    customerId,
    fullName,
    phone,
    email: email || undefined,
    region,
    categories,
    customerType,
    experienceYears,
    militaryService: militaryService || undefined,
    licenseTypes,
    languages: {
      hebrewRead: clampLang(languages.hebrewRead), hebrewWrite: clampLang(languages.hebrewWrite), hebrewSpeak: clampLang(languages.hebrewSpeak),
      englishRead: clampLang(languages.englishRead), englishWrite: clampLang(languages.englishWrite), englishSpeak: clampLang(languages.englishSpeak),
      arabicRead: clampLang(languages.arabicRead), arabicWrite: clampLang(languages.arabicWrite), arabicSpeak: clampLang(languages.arabicSpeak),
      russianRead: clampLang(languages.russianRead), russianWrite: clampLang(languages.russianWrite), russianSpeak: clampLang(languages.russianSpeak),
    },
    salaryExpectation: sanitizeHeaderField(body.salaryExpectation, 50) || undefined,
    wantsVehicle: body.wantsVehicle === true,
    wantsEshel: body.wantsEshel === true,
    wantsStudyFund: body.wantsStudyFund === true,
    aboutText: typeof body.aboutText === "string" ? body.aboutText.slice(0, 2000) : undefined,
    cvFileKey,
    cvOriginalFilename,
  });

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "match_candidate",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { agentId, freeLaunch: true },
  });

  // MATCH is free during launch: the profile goes live on submission, no payment step.
  await activatePaidServiceRequest(env, request, serviceRequestId, "free");

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const matchCandidateSubject = `פרופיל MATCH חדש (פעיל, חינם) - ${fullName}`;
  const matchCandidateEmailResult = await notifyOpsRecipients(env, {
    subject: matchCandidateSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>פרופיל מועמד/ת חדש ב-MATCH</h2><p>${escapeHtml(fullName)} - ${escapeHtml(phone)} - אזור ${escapeHtml(region)}</p><p>הפרופיל פעיל — הצטרפות חינם בתקופת ההשקה.</p><p><a href="${adminUrl}">פתיחה באזור הניהול</a></p></div>`,
  });
  if (matchCandidateEmailResult.ok) await applyServiceGmailLabel(env, "match_candidate", matchCandidateSubject);

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId, agentId });
}

async function handleSubmitMatchEmployer(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const hrContactName = sanitizeHeaderField(body.hrContactName, 100);
  const hrEmail = sanitizeHeaderField(body.hrEmail, 150);
  const hrPhone = sanitizeHeaderField(body.hrPhone, 30).replace(/[-\s]/g, "");
  const roleTitle = sanitizeHeaderField(body.roleTitle, 150);
  const regionRaw = sanitizeHeaderField(body.region, 20);
  const region = regionRaw;
  const category = sanitizeHeaderField(body.category, 60);
  if (!hrContactName || !hrEmail || !hrPhone || !roleTitle || !region || !category) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  if (!isIsraeliPhone(hrPhone)) {
    return Response.json({ error: "מספר טלפון ישראלי לא תקין." }, { status: 400 });
  }

  const customerId = await upsertCustomer(env.DB, { email: hrEmail, phone: sanitizeHeaderField(body.hrPhone, 30) });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "match_employer",
    contactName: hrContactName,
    contactEmail: hrEmail,
    contactPhone: hrPhone,
    payload: {
      roleTitle, region, category,
      jobTerritory: regionRaw,
      employerRegNumber: sanitizeHeaderField(body.employerRegNumber, 40),
      clientSegmentTypes: Array.isArray(body.clientSegmentTypes) ? (body.clientSegmentTypes as string[]).join(",") : "",
      salesStyle: sanitizeHeaderField(body.salesStyle, 20),
      employmentClassification: sanitizeHeaderField(body.employmentClassification, 20),
      expectedCommissions: sanitizeHeaderField(body.expectedCommissions, 80),
      carProvision: sanitizeHeaderField(body.carProvision, 40),
      jobFreeText: typeof body.jobFreeText === "string" ? body.jobFreeText.slice(0, 2000) : "",
    },
  });

  const jobId = await createMatchEmployerJob(env.DB, {
    serviceRequestId,
    customerId,
    companyName: sanitizeHeaderField(body.companyName, 150) || undefined,
    companyConfidential: body.companyConfidential === true,
    hrContactName,
    hrEmail,
    hrPhone: hrPhone || undefined,
    roleTitle,
    region,
    category,
    customerType: sanitizeHeaderField(body.customerType, 10) || "b2b",
    minExpYears: Math.max(0, Math.min(50, Number(body.minExpYears) || 0)),
    salaryOffered: sanitizeHeaderField(body.salaryOffered, 50) || undefined,
    salaryConfidential: body.salaryConfidential === true,
    providesVehicle: body.providesVehicle === true,
    providesEshel: body.providesEshel === true,
    eshelAfterMonths: typeof body.eshelAfterMonths === "number" ? body.eshelAfterMonths : undefined,
    providesStudyFund: body.providesStudyFund === true,
    vacationDays: typeof body.vacationDays === "number" ? body.vacationDays : undefined,
    workDays: sanitizeHeaderField(body.workDays, 50) || undefined,
    fridayPolicy: sanitizeHeaderField(body.fridayPolicy, 20) || undefined,
    workHours: sanitizeHeaderField(body.workHours, 50) || undefined,
    weekendVehicleUse: body.weekendVehicleUse === true,
    tollRoadsCovered: body.tollRoadsCovered === true,
    requiresLicense: body.requiresLicense === true,
    requiredLanguages: Array.isArray(body.requiredLanguages)
      ? (body.requiredLanguages as unknown[]).filter((x) => typeof x === "string").map((x) => String(x)).slice(0, 8)
      : [],
  });

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "match_employer",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { jobId },
  });

  await runMatchScoringForJob(env, jobId);

  // MATCH is free for employers during launch: no invoice, no receivable.
  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const matchEmployerSubject = `משרה חדשה ב-MATCH - ${roleTitle}`;
  const matchEmployerEmailResult = await notifyOpsRecipients(env, {
    subject: matchEmployerSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>משרה חדשה ב-MATCH</h2><p>${escapeHtml(roleTitle)} - ${escapeHtml(hrEmail)} - אזור ${escapeHtml(region)}</p><p>ללא עלות — תקופת השקה.</p><p><a href="${adminUrl}">פתיחה באזור הניהול</a></p></div>`,
  });
  if (matchEmployerEmailResult.ok) await applyServiceGmailLabel(env, "match_employer", matchEmployerSubject);
  try {
    const branded = buildBrandedCaseEmail({
      clientName: hrContactName,
      caseId: serviceRequestId,
      orderNo: await ensureOrderNo(env.DB, serviceRequestId),
      serviceType: "match_employer",
      paidNote: "פרסום המשרה ב-MATCH חינם בתקופת ההשקה — מכתב ממותג «על האספלט».",
    });
    await sendEmail(env, { to: hrEmail, subject: branded.subject, html: branded.html });
  } catch (e) {
    console.warn("[match] employer confirmation email failed", e);
  }

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId, jobId });
}

/** Admin approves an employer database order: opens the grants for 30 days, books the Net+30 invoice, emails the customer. */
async function handleAdminApproveDatabaseOrder(serviceRequestId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const back = new URL("/admin#database-subscriptions", request.url).toString();
  const sr = await getServiceRequest(env.DB, serviceRequestId);
  if (!sr || sr.service_type !== "database_access") return new Response("לא נמצא.", { status: 404 });

  const { activated, expiresAt, regions } = await activateEmployerDatabaseOrder(env.DB, serviceRequestId);
  if (activated === 0) return Response.redirect(back, 302);

  let payload: Record<string, string> = {};
  try {
    payload = JSON.parse(sr.payload_json || "{}");
  } catch { }
  const companyName = payload.companyName || sr.contact_name;
  const taxId = payload.taxId || "";
  const unitPrice = (await getServicePriceIls(env.DB, "database_access", await flatPriceIls(env))) ?? PRICES.database_access;
  const amount = Number(payload.amountIls) || unitPrice * regions.length;
  const territoryLabels = regions.map((r) => DATABASE_TERRITORIES.find((t) => t.id === r)?.label ?? r);

  await updateServiceRequestStatus(env.DB, serviceRequestId, "IN_PROGRESS");
  const issued = new Date();
  const dueAt = addCalendarDaysIso(issued, 30);
  const invoiceNo = makeInvoiceNo("DB30", serviceRequestId);
  try {
    await insertNet30Receivable(env.DB, {
      id: crypto.randomUUID(),
      service_request_id: serviceRequestId,
      invoice_no: invoiceNo,
      company_name: companyName,
      contact_name: sr.contact_name,
      phone: sr.contact_phone,
      accounting_email: sr.contact_email,
      tax_id: taxId,
      service_type: "database_access",
      amount_ils: amount,
      currency: "ILS",
      issued_at: issued.toISOString(),
      due_at: dueAt,
      pay_path: "/database/",
    });
  } catch (e) {
    console.warn("[database] net30 receivable failed", e);
  }

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    serviceType: "database_access",
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "approve_database_order", regions, expiresAt, invoiceNo },
  });

  const invoiceMail = buildShellyInvoiceRequestEmail({
    companyName,
    contactName: sr.contact_name,
    phone: sr.contact_phone,
    accountingEmail: sr.contact_email,
    taxId,
    serviceName: `מאגר עסקים B2B — ${payload.orderDetails || territoryLabels.join(", ")}`,
    amountIls: amount,
    invoiceNo,
    dueDateHe: formatDueDateHe(dueAt),
    crmUrl: crmRequestUrl(new URL(request.url).origin, serviceRequestId),
  });
  await notifyOpsRecipients(env, { subject: invoiceMail.subject, html: invoiceMail.html, replyTo: sr.contact_email });

  const databaseUrl = new URL("/database/", request.url).toString();
  await sendEmail(env, {
    to: sr.contact_email,
    subject: "הגישה למאגר B2B נפתחה | על האספלט",
    html: `<div dir="rtl" style="font-family:sans-serif">
      <p>שלום ${escapeHtml(sr.contact_name)},</p>
      <p>ההזמנה אושרה. הגישה למאגר פתוחה עד ${escapeHtml(formatDueDateHe(expiresAt))} לטריטוריות: ${escapeHtml(territoryLabels.join(", "))}.</p>${payload.orderDetails ? `<p>פירוט (אזור: קטגוריות): ${escapeHtml(payload.orderDetails)}</p>` : ""}
      <p>הגישה פתוחה בדפדפן שממנו בוצעה ההזמנה. <a href="${databaseUrl}">כניסה למאגר</a></p>
      <p>חשבונית מס על ${amount} ₪ (מחיר סופי) תישלח בנפרד, לתשלום בשוטף + 30.</p>
    </div>`,
  }).catch(() => null);

  return Response.redirect(back, 302);
}

/** Real anonymized public feed - no names, no contact info, no company
 * names when company_confidential is set. Just enough for a visitor to
 * see the marketplace is alive: region, category, headline stats. */
async function handleMatchPublicListings(env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ ok: false, error: "DB not configured" }, { status: 503 });
  const agents = await listPublicBoardMatchAgents(env.DB);
  const jobs = await listActiveMatchJobs(env.DB);
  return Response.json(
    { ok: true, ...toPublicMatchListings(agents, jobs) },
    { headers: { "Cache-Control": "no-store" } },
  );
}

// ---------------------------------------------------------------------------
// Contract generation ("בניית והקמת חוזה עבודה") - replaces the plain
// meta-refresh redirect stub that used to sit at this URL. Real intake,
// real deterministic clause assembly (never AI-written - see
// contract-generation-template.ts), same manager-approval gate as every
// other deliverable on this site.
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// Lecture booking inquiry - previously the lectures.astro page's only CTA
// linked out to the generic /contact form, which posts straight to
// Formspree (a third-party tool) and never touches service_requests. That
// meant lecture inquiries never reached /admin and could never get a real
// CRM entry or Gmail label. Real, minimal intake instead - no payment (this
// is a booking inquiry, not a paid product), just a real record + a real
// admin notification.
// ---------------------------------------------------------------------------

async function handleSubmitLectureInquiry(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const organizationName = sanitizeHeaderField(body.organizationName, 150);
  // Lecture form (v7, Oded 14.11): name and company are required; the customer's phone is optional.
  if (!contactName || !organizationName) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  const eventType = sanitizeHeaderField(body.eventType, 100);
  const eventContext = typeof body.eventContext === "string" ? body.eventContext.slice(0, 2000) : "";

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "lecture_inquiry",
    contactName,
    contactEmail,
    contactPhone,
    payload: { organizationName, eventType, eventContext },
  });

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "lecture_inquiry",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { organizationName, eventType },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const lectureAdminSubject = `פנייה חדשה להזמנת הרצאה - ${organizationName}`;
  const lectureEmailResult = await notifyOpsRecipients(env, {
    subject: lectureAdminSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>פנייה להזמנת הרצאה</h2><p><strong>ארגון:</strong> ${escapeHtml(organizationName)}</p><p><strong>איש קשר:</strong> ${escapeHtml(contactName)} - ${escapeHtml(contactPhone)}</p>${eventType ? `<p><strong>סוג אירוע:</strong> ${escapeHtml(eventType)}</p>` : ""}${eventContext ? `<p><strong>הקשר:</strong> ${escapeHtml(eventContext)}</p>` : ""}<p><a href="${adminUrl}">פתיחה באזור הניהול</a></p></div>`,
    replyTo: contactEmail || undefined,
  });
  if (lectureEmailResult.ok) await applyServiceGmailLabel(env, "lecture_inquiry", lectureAdminSubject);

  if (contactEmail) {
    await sendEmail(env, {
      to: contactEmail,
      subject: "קיבלנו את הפנייה שלכם - הרצאת 'על האספלט' | על האספלט",
      html: `<div dir="rtl" style="font-family: sans-serif;"><h2>קיבלנו את הפנייה שלכם</h2><p>שלום ${escapeHtml(contactName)},</p><p>צוות על האספלט יחזור אליכם בהקדם לתיאום ההרצאה.</p></div>`,
    });
  }

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

// Organizational consulting inquiry ("ליווי וייעוץ ארגוני") - no fixed
// price, bespoke agreement after a real diagnostic call. Found 2026-09-04
// with a client-side-only alert() that discarded every submission; same
// real lead-capture pattern as handleSubmitLectureInquiry above (D1
// service_requests row + admin/client email via Resend), no payment step.
async function handleSubmitConsultingInquiry(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const organizationName = sanitizeHeaderField(body.organizationName, 150);
  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  if (!organizationName || !contactName || !contactPhone || !contactEmail) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  const challengeDescription = typeof body.challengeDescription === "string" ? body.challengeDescription.slice(0, 2000) : "";

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "consulting_inquiry",
    contactName,
    contactEmail,
    contactPhone,
    payload: { organizationName, challengeDescription },
  });

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "consulting_inquiry",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { organizationName },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const consultingAdminSubject = `פנייה חדשה לייעוץ ארגוני - ${organizationName}`;
  const consultingEmailResult = await notifyOpsRecipients(env, {
    subject: consultingAdminSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>פנייה לייעוץ וליווי ארגוני</h2><p><strong>ארגון:</strong> ${escapeHtml(organizationName)}</p><p><strong>איש קשר:</strong> ${escapeHtml(contactName)} - ${escapeHtml(contactPhone)}</p>${challengeDescription ? `<p><strong>תיאור האתגר:</strong><br>${escapeHtml(challengeDescription)}</p>` : ""}<p><a href="${adminUrl}">פתיחה באזור הניהול</a></p></div>`,
    replyTo: contactEmail,
  });
  if (consultingEmailResult.ok) await applyServiceGmailLabel(env, "consulting_inquiry", consultingAdminSubject);

  await sendEmail(env, {
    to: contactEmail,
    subject: "קיבלנו את הפנייה שלכם לייעוץ ארגוני | על האספלט",
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>קיבלנו את הפנייה שלכם</h2><p>שלום ${escapeHtml(contactName)},</p><p>צוות על האספלט יחזור אליכם בהקדם לשיחת אבחון והפקת הסכם ייעוץ מותאם.</p></div>`,
  });

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

// Agent circles inquiry ("מעגלי סוכנים") - same real lead-capture pattern
// as consulting above, no fixed price. Found 2026-09-04 with the same
// client-side-only alert() bug discarding every submission.
async function handleSubmitCircleInquiry(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const organizationName = sanitizeHeaderField(body.organizationName, 150);
  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  if (!organizationName || !contactName || !contactPhone || !contactEmail) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  const teamSize = Number.isFinite(Number(body.teamSize)) ? Math.max(1, Math.min(10, Number(body.teamSize))) : null;

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "circle_inquiry",
    contactName,
    contactEmail,
    contactPhone,
    payload: { organizationName, teamSize: teamSize != null ? String(teamSize) : "" },
  });

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "circle_inquiry",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { organizationName, teamSize },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const circleAdminSubject = `פנייה חדשה למעגלי סוכנים - ${organizationName}`;
  const circleEmailResult = await notifyOpsRecipients(env, {
    subject: circleAdminSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>פנייה למעגלי סוכנים</h2><p><strong>ארגון:</strong> ${escapeHtml(organizationName)}</p><p><strong>איש קשר:</strong> ${escapeHtml(contactName)} - ${escapeHtml(contactPhone)}</p>${teamSize ? `<p><strong>מספר אנשי מכירות:</strong> ${teamSize}</p>` : ""}<p><a href="${adminUrl}">פתיחה באזור הניהול</a></p></div>`,
    replyTo: contactEmail,
  });
  if (circleEmailResult.ok) await applyServiceGmailLabel(env, "circle_inquiry", circleAdminSubject);

  await sendEmail(env, {
    to: contactEmail,
    subject: "קיבלנו את הפנייה שלכם למעגלי סוכנים | על האספלט",
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>קיבלנו את הפנייה שלכם</h2><p>שלום ${escapeHtml(contactName)},</p><p>צוות על האספלט יחזור אליכם בהקדם לשיחת אבחון והפקת הסכם מותאם.</p></div>`,
  });

  return Response.json({ ok: true, orderId: serviceRequestId, requestId: serviceRequestId });
}

// ---------------------------------------------------------------------------
// "בצומת החלטות" — natal chart + current transits, HITL before delivery.
// Not field-sales seasonality. No Astro-Databank ingest.
// ---------------------------------------------------------------------------

/** Runs the Right Timing AI analysis for a submitted request and stores it (idempotent). */
type RightTimingRow = NonNullable<Awaited<ReturnType<typeof getRightTimingByServiceRequestId>>>;

/** Runs the AI reading for a right-timing request and stores it. Called only after payment. */
async function runRightTimingAnalysis(env: Env, row: RightTimingRow): Promise<Record<string, any>> {
  let out: Record<string, any> = {};
  try {
    out = JSON.parse(row.computed_output_json || "{}");
  } catch { }
  if (out.aiDiagnosis && out.reportStatus === "ready") return out;
  // Rule-based windows (after payment only); the AI text must use these dates.
  if (out.timingAsk && !out.timingReport) {
    try {
      const sun = (out.natal?.planets ?? []).find((p: { key: string }) => p.key === "sun");
      const signIdx = sun ? (ZODIAC_SIGNS_HE as readonly string[]).indexOf(sun.sign) : -1;
      out.timingReport = computeTimingReport(out.timingAsk, String(row.dilemma_context || ""), signIdx >= 0 ? signIdx * 30 + sun.degree : undefined);
    } catch (e) {
      console.warn("[right-timing] timing rules failed", e);
    }
  }
  // Natal chart (always, from the birth date and city), transit-to-natal aspects, the aspect-based verdict and the
  // single computed-data block for the AI: real astronomy, no AI.
  let astro: ReturnType<typeof prepareRightTimingAstro> | null = null;
  try {
    const chart = chartForRow(row, out.natalChart, out.birthTimeKnown === true || Boolean(out.natal?.angles));
    if (chart) {
      astro = prepareRightTimingAstro({ chart, timingReport: out.timingReport ?? null, ask: out.timingAsk ?? null, mercuryRetrogradeNow: currentTransitSnapshot().mercuryRetrograde });
      out.natalChart = chart;
      out.transitAspects = astro.transitAspects;
      out.timingVerdict = astro.verdict;
      out.rankedWindows = astro.windows;
    }
  } catch (e) {
    console.warn("[right-timing] natal chart / transit aspects failed", e);
  }
  let aiDiagnosis = null;
  let rightTimingAiErr: unknown = null;
  try {
    aiDiagnosis = await analyzeRightTimingWithAi(env, {
      computedAstro: astro?.computed,
      deterministicAstroSummary: astro?.deterministicSummary,
      customerName: row.customer_full_name,
      dilemmaContext: String(row.dilemma_context || ""),
      natal: out.natal ?? null,
      timingVerdict: out.timingVerdict,
      birthCityName: out.birthCityName,
      transits: out.transits ?? null,
      targetAction: out.targetAction || "",
      zodiacSign: out.selectedZodiacSign || out.natal?.sunSign,
      hebrewLayerBlock: out.hebrewLayer ? formatHebrewLayerForPrompt(out.hebrewLayer, row.customer_full_name, out.motherName || "") : undefined,
      timingWindowsBlock: out.timingReport ? timingReportForPrompt(out.timingReport) : undefined,
    });
  } catch (e) {
    rightTimingAiErr = e;
    console.warn("[right-timing] AI analysis failed", e);
  }
  out.aiDiagnosis = aiDiagnosis;
  out.aiSource = aiDiagnosis?.source ?? "season-fallback";
  const valid = validateRightTimingDiagnosis(aiDiagnosis);
  // astroCheck "failed" = the AI text mentioned data that is not in the computed block, twice: the report stays
  // pending (temporary_fallback) for review and is never emailed with unverified or generic text.
  const isFallback = aiDiagnosis?.source === "rule-based" || aiDiagnosis?.source === "season-fallback" || aiDiagnosis?.astroCheck === "failed";
  out.aiDiagnosis = valid ? aiDiagnosis : null;
  out.aiSource = valid ? (aiDiagnosis?.source ?? "rule-based") : "failed";
  out.reportStatus = valid ? (isFallback ? "temporary_fallback" : "ready") : "failed";
  out.aiFallbackUsed = isFallback || !valid;
  if (out.aiFallbackUsed) {
    out.aiFallbackAt = new Date().toISOString();
    out.aiFallbackReason = rightTimingAiErr
      ? String(rightTimingAiErr).slice(0, 240)
      : `right-timing fallback (${out.aiSource})`;
    await logEvent(env.DB, {
      requestId: row.service_request_id ?? row.id,
      serviceType: "right_timing",
      eventType: "AI_FALLBACK_USED",
      actorType: "system",
      metadata: { rightTimingId: row.id, aiSource: out.aiSource, valid, astroCheck: aiDiagnosis?.astroCheck, astroProblems: aiDiagnosis?.astroProblems },
    }).catch(() => undefined);
    await noteGeminiFailure(
      env,
      rightTimingAiErr ?? new Error(`right-timing fallback: ${out.aiSource}`),
      `בצומת החלטות (${row.id}) — נפילה לתבנית דטרמיניסטית`,
      (args) => notifyOpsRecipients(env, args),
    ).catch(() => undefined);
  }
  delete out.generationLockAt;
  await env.DB.prepare("UPDATE right_timing_requests SET computed_output_json = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(JSON.stringify(out), row.id)
    .run();
  return out;
}

/** Auto-generates, validates, delivers, and emails (once) a paid right-timing report using an atomic D1 lock. */
async function autoDeliverRightTiming(
  env: Env,
  origin: string,
  row: RightTimingRow,
  request?: Request,
): Promise<{
  out: Record<string, any>;
  reportStatus: "pending" | "processing" | "ready" | "temporary_fallback" | "failed";
  reportUrl: string;
  emailStatus: "not_sent" | "accepted_by_provider" | "failed" | "no_email";
}> {
  let out: Record<string, any> = {};
  try {
    out = JSON.parse(row.computed_output_json || "{}");
  } catch { }

  const alreadyReady = out.reportStatus === "ready" && validateRightTimingDiagnosis(out.aiDiagnosis);
  if (!alreadyReady) {
    const nowIso = new Date().toISOString();
    const staleBeforeIso = new Date(Date.now() - 3 * 60 * 1000).toISOString();
    const claim = await env.DB.prepare(
      `UPDATE right_timing_requests
          SET computed_output_json = json_set(COALESCE(computed_output_json, '{}'), '$.generationLockAt', ?, '$.reportStatus', 'processing'),
              updated_at = datetime('now')
        WHERE id = ?
          AND (json_extract(computed_output_json, '$.generationLockAt') IS NULL OR json_extract(computed_output_json, '$.generationLockAt') < ?)`,
    )
      .bind(nowIso, row.id, staleBeforeIso)
      .run();

    const changes = Number((claim as { meta?: { changes?: number } })?.meta?.changes ?? 0);
    if (changes === 0) {
      const fresh = await getRightTimingRequest(env.DB, row.id);
      let freshOut: Record<string, any> = out;
      try {
        freshOut = JSON.parse(fresh?.computed_output_json || "{}");
      } catch { }
      const readyNow = freshOut.reportStatus === "ready" && validateRightTimingDiagnosis(freshOut.aiDiagnosis);
      if (!readyNow) {
        return {
          out: freshOut,
          reportStatus: "processing",
          reportUrl: "",
          emailStatus: (freshOut.emailStatus as "not_sent" | "accepted_by_provider" | "failed" | "no_email") || "not_sent",
        };
      }
      out = freshOut;
    } else {
      // The strongest model can write for more than the three minutes after which the lock counts as abandoned. While
      // this run is alive it renews the lock every minute, so a second run never writes (and mails) the same report;
      // a run that died stops renewing and the next one takes over after three minutes.
      let lockAt = nowIso;
      const renewLock = setInterval(() => {
        const next = new Date().toISOString();
        void env.DB.prepare("UPDATE right_timing_requests SET computed_output_json = json_set(computed_output_json, '$.generationLockAt', ?) WHERE id = ? AND json_extract(computed_output_json, '$.generationLockAt') = ?")
          .bind(next, row.id, lockAt).run()
          .then((r) => { if (Number(r.meta?.changes ?? 0) > 0) lockAt = next; })
          .catch((e) => console.warn("[right-timing] lock renewal failed", e));
      }, 60_000);
      try {
        out = await runRightTimingAnalysis(env, { ...row, computed_output_json: JSON.stringify(out) });
      } catch (e) {
        out.reportStatus = "failed";
        delete out.generationLockAt;
        await env.DB.prepare("UPDATE right_timing_requests SET computed_output_json = ?, updated_at = datetime('now') WHERE id = ?")
          .bind(JSON.stringify(out), row.id)
          .run();
        console.warn("[right-timing] generation failed", e);
      } finally {
        clearInterval(renewLock);
      }
    }
  }

  const reportReady = out.reportStatus === "ready" && validateRightTimingDiagnosis(out.aiDiagnosis);
  if (!reportReady) {
    const isTempFallback = out.reportStatus === "temporary_fallback" && validateRightTimingDiagnosis(out.aiDiagnosis);
    return {
      out,
      reportStatus: out.reportStatus === "processing" ? "processing" : isTempFallback ? "temporary_fallback" : "failed",
      reportUrl: "",
      emailStatus: (out.emailStatus as "not_sent" | "accepted_by_provider" | "failed" | "no_email") || "not_sent",
    };
  }

  let token = row.service_request_id ? await getPortalTokenForRequest(env.DB, row.service_request_id) : null;
  if (!token && row.service_request_id) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, row.service_request_id, token);
  }
  const baseOrigin = origin.replace(/\/$/, "");
  const reportUrl = token ? `${baseOrigin}/right-timing/view/${token}` : "";

  let emailStatus: "not_sent" | "accepted_by_provider" | "failed" | "no_email" =
    !row.contact_email
      ? "no_email"
      : out.emailStatus === "accepted_by_provider"
        ? "accepted_by_provider"
        : "not_sent";

  if (row.contact_email && emailStatus !== "accepted_by_provider") {
    const ai = out.aiDiagnosis;
    const para = (title: string, text?: string) =>
      text ? `<p style="margin:0 0 6px;font-weight:800;">${escapeHtml(title)}</p><p style="margin:0 0 14px;">${escapeHtml(String(text)).replace(/\n/g, "<br/>")}</p>` : "";
    const optionsHtml = Array.isArray(ai.optionsComparison) && ai.optionsComparison.length
      ? `<p style="margin:0 0 6px;font-weight:800;">השוואת אפשרויות</p>${ai.optionsComparison
        .map((o: { option?: string; pros?: string; risks?: string; fit?: string }) =>
          `<p style="margin:0 0 8px;padding:8px 10px;border:1px solid #e2e8f0;border-radius:8px;"><strong>${escapeHtml(o.option || "")}</strong><br/>יתרונות: ${escapeHtml(o.pros || "")}<br/>סיכונים: ${escapeHtml(o.risks || "")}<br/>התאמה: ${escapeHtml(o.fit || "")}</p>`)
        .join("")}`
      : "";
    const stepsList = Array.isArray(ai.plan14Days) && ai.plan14Days.length ? ai.plan14Days : ai.actionSteps;
    const stepsHtml = Array.isArray(stepsList) && stepsList.length
      ? `<p style="margin:0 0 6px;font-weight:800;">תוכנית ל־14 הימים הקרובים</p><ol style="margin:0 0 14px;padding-right:20px;">${stepsList
        .map((s: string) => `<li>${escapeHtml(s)}</li>`)
        .join("")}</ol>`
      : "";
    const rtOut = out as unknown as Parameters<typeof renderOnePageSummary>[0];
    // The full report goes as a PDF, the same page the customer opens online (Oded, 28.12.2026), and the mail itself holds
    // the one-page summary. When the PDF could not be made, the whole report is in the mail as before.
    const pdf = await cvHtmlToPdf(env, renderRightTimingDeliveryPage({ ...row, computed_output_json: JSON.stringify(out) }), false);
    const contentHtml = pdf ? renderOnePageSummary(rtOut, row.dilemma_context) : [
      renderOnePageSummary(rtOut, row.dilemma_context),
      renderTimeReading(rtOut),
      renderQuestions(rtOut),
      para("סיכום הדילמה", ai.dilemmaSummary),
      para("כיוון מומלץ", ai.careerVerdict),
      optionsHtml,
      para("המלצה מנומקת ומותנית", ai.reasonedRecommendation),
      para("מה עשוי לשנות את ההמלצה", ai.whatCouldChangeIt),
      para("צעד ראשון", ai.firstStep),
      stepsHtml || para("צעדים לביצוע", ai.practicalRecommendation),
      para("נקודת בדיקה", ai.checkpoint),
      out.timingReport ? timingReportEmailHtml(out.timingReport) : "",
      renderHebrewLayerSection(rtOut),
    ].join("");
    const delivery = buildBrandedDeliveryEmail({
      clientName: row.customer_full_name,
      caseId: row.service_request_id,
      orderNo: row.service_request_id ? await ensureOrderNo(env.DB, row.service_request_id) : null,
      serviceType: "right_timing",
      viewUrl: reportUrl || `${baseOrigin}/services/right-timing/`,
      contentHtml: contentHtml || undefined,
      attachedFile: pdf ? RIGHT_TIMING_PDF_NAME : undefined,
      revisionBlockHtml: row.service_request_id && request ? (await issueRevisionLink(env, request, row.service_request_id, "delivery"))?.html : undefined,
    });
    const res = await sendEmail(env, {
      to: row.contact_email, subject: delivery.subject, html: delivery.html,
      ...(pdf ? { attachments: [{ filename: RIGHT_TIMING_PDF_NAME, content: bytesToBase64(pdf) }] } : {}),
    });
    emailStatus = res?.ok ? "accepted_by_provider" : "failed";
    out.emailStatus = emailStatus;
    out.deliveryEmailSent = res?.ok ? true : false;
    // Privacy: scrub optional motherName from D1 immediately after report generation & delivery.
    delete out.motherName;
    await env.DB.prepare("UPDATE right_timing_requests SET computed_output_json = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(JSON.stringify(out), row.id)
      .run();
  } else if (out.motherName) {
    // Also scrub motherName from D1 when no email was provided, right after report generation.
    delete out.motherName;
    await env.DB.prepare("UPDATE right_timing_requests SET computed_output_json = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(JSON.stringify(out), row.id)
      .run();
  }

  // Only mark DELIVERED when BOTH report is valid/ready AND email was accepted by provider (or no email was provided).
  if (reportReady && (emailStatus === "accepted_by_provider" || emailStatus === "no_email")) {
    if (row.status !== "DELIVERED") {
      await markRightTimingDelivered(env.DB, row.id);
      if (row.service_request_id) await updateServiceRequestStatus(env.DB, row.service_request_id, "COMPLETED");
    }
  }

  return { out, reportStatus: "ready", reportUrl, emailStatus };
}

/** The page asks after submitting or paying. Runs/delivers immediately only after payment is verified. */
/** Timing-safe hex check for scoped per-request access tokens (never logs tokens). */
function safeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/** The page asks after submitting or paying. Enforces per-request scoped accessToken ownership + paid status. */
async function handleRightTimingAnalyze(request: Request, env: Env): Promise<Response> {
  if (!env.DB) return Response.json({ ok: false }, { status: 503 });
  let body: { requestId?: unknown; accessToken?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false }, { status: 400 });
  }
  const requestId = typeof body.requestId === "string" ? body.requestId.trim() : "";
  const accessToken = typeof body.accessToken === "string" ? body.accessToken.trim() : "";
  if (!isServiceRequestId(requestId)) return Response.json({ ok: false }, { status: 400 });
  const row = await getRightTimingByServiceRequestId(env.DB, requestId);
  if (!row) return Response.json({ ok: false }, { status: 404 });

  let out: Record<string, any> = {};
  try {
    out = JSON.parse(row.computed_output_json || "{}");
  } catch { }

  const expectedHash = typeof out.accessTokenHash === "string" ? out.accessTokenHash : "";
  const providedHash = accessToken ? await sha256Hex(accessToken) : "";
  if (!expectedHash || !providedHash || !safeEqualHex(providedHash, expectedHash)) {
    return Response.json({ ok: false, error: "נדרש אימות בעלות תקף לצפייה בדוח." }, { status: 403 });
  }

  const isPaid = row.status === "PAID" || row.status === "DELIVERED";
  let reportStatus: "pending" | "processing" | "ready" | "temporary_fallback" | "failed" = isPaid
    ? (out.reportStatus === "ready" && validateRightTimingDiagnosis(out.aiDiagnosis) ? "ready" : out.reportStatus === "temporary_fallback" && validateRightTimingDiagnosis(out.aiDiagnosis) ? "temporary_fallback" : out.reportStatus === "processing" ? "processing" : "pending")
    : "pending";
  let reportUrl = "";
  let emailSent: boolean | null = typeof out.deliveryEmailSent === "boolean" ? out.deliveryEmailSent : null;
  let emailStatus: "not_sent" | "accepted_by_provider" | "failed" | "no_email" =
    (out.emailStatus as "not_sent" | "accepted_by_provider" | "failed" | "no_email") || "not_sent";

  // The cron writes it (two minutes and more). The page only looks, so a closed tab never cuts a report in the middle.
  const cronWritesIt = isPaid && out.reportStatus !== "failed" && (reportStatus === "pending" || reportStatus === "processing") && !isShabbatInIsrael(new Date());
  if (cronWritesIt) reportStatus = "processing";
  else if (isPaid) {
    const delivered = await autoDeliverRightTiming(env, new URL(request.url).origin, row, request);
    out = delivered.out;
    reportStatus = delivered.reportStatus;
    reportUrl = delivered.reportUrl;
    emailStatus = delivered.emailStatus;
    emailSent = delivered.emailStatus === "accepted_by_provider";
  }

  const ready = isPaid && (reportStatus === "ready" || reportStatus === "temporary_fallback") && validateRightTimingDiagnosis(out.aiDiagnosis);
  return Response.json({
    ok: true,
    paid: isPaid,
    emailSent,
    requestStatus: row.status,
    reportStatus,
    isTemporaryFallback: reportStatus === "temporary_fallback",
    emailStatus,
    pending: !isPaid || reportStatus === "pending" || reportStatus === "processing",
    deliveryNote: deliveryPromise("right_timing"),
    // The cron is on it: the page shows the short wait text, and after five minutes the order page link.
    writingNow: cronWritesIt,
    orderUrl: isPaid ? await orderPageUrl(env, requestId).catch(() => undefined) : undefined,
    reportUrl: reportStatus === "ready" && ready ? reportUrl : "",
    hasAppendix: Boolean(out.natal && out.natal.sunSign),
    goReadyUpsellRecommended: ready ? Boolean(out.aiDiagnosis?.goReadyUpsellRecommended) : false,
    report: ready
      ? {
        ...out.aiDiagnosis,
        timingVerdict: out.timingVerdict,
        natal: out.natal ? { sunSign: out.natal.sunSign, moonSign: out.natal.moonSign, birthCityName: out.birthCityName } : null,
      }
      : null,
  });
}

async function handleSubmitRightTiming(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const customerFullName = sanitizeHeaderField(body.customerFullName, 100);
  const rawDilemmaInput = typeof body.dilemmaContext === "string"
    ? body.dilemmaContext.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "").trim()
    : "";
  const targetAction = sanitizeHeaderField(body.targetAction, 120);
  const prefix = targetAction && !rawDilemmaInput.startsWith("מהלך:") ? `מהלך מתוכנן: ${targetAction}` : "";
  // The two main answers are checked below (garbledBlock); an optional answer that cannot be read is left out, never quoted.
  const dilemmaContext = [prefix, dropGarbledBlocks(rawDilemmaInput)].filter(Boolean).join(". ");
  if (dilemmaContext.length > 6000) {
    return Response.json({
      error: `פירוט ההחלטה (${dilemmaContext.length} תווים) חורג מהמגבלה המותרת של 6,000 תווים. נא לקצר מעט לפני התשלום — הטיוטה נשמרת.`,
      field: "dilemmaContext",
      maxLength: 6000,
      actualLength: dilemmaContext.length,
    }, { status: 400 });
  }
  const dilemmaRaw = rawDilemmaInput;
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const gregorianDob = sanitizeHeaderField(body.gregorianDob, 12);
  const birthCityId = sanitizeHeaderField(body.birthCityId, 40);
  // Born abroad: the time zone is unknown, so the hour is left out (no ascendant or houses) instead of computed wrong.
  const birthTimeRaw = birthCityId === BIRTH_REGION_ABROAD ? "" : sanitizeHeaderField(body.birthTime, 8);
  const birthTime = birthTimeRaw || "12:00";
  const motherName = sanitizeHeaderField(body.motherName, 60);
  const zodiacSign = sanitizeHeaderField(body.zodiac_sign, 50);
  // The personal natal chart is a core section of the report: birth date and birth city are always required.
  const wantAppendix = true;
  const effectiveDob = gregorianDob;
  if (!customerFullName) {
    return Response.json({ error: "נא להזין שם מלא.", field: "customerFullName" }, { status: 400 });
  }
  const listedCity = birthCityId ? findIsraeliCityById(birthCityId) : undefined;
  const birthPlaceName = sanitizeHeaderField(body.birthPlaceName, 60);
  // A region (kibbutz, moshav, abroad) carries the name the customer typed.
  const city = listedCity && birthPlaceName && listedCity.id.startsWith("region-") ? { ...listedCity, name: birthPlaceName } : listedCity;

  if (wantAppendix) {
    if (!gregorianDob || !/^\d{4}-\d{2}-\d{2}$/.test(gregorianDob)) {
      return Response.json({ error: "נא להזין תאריך לידה מלא.", field: "gregorianDob" }, { status: 400 });
    }
    if (!birthCityId || !findIsraeliCityById(birthCityId)) {
      return Response.json({ error: "יש לבחור עיר לידה מהרשימה.", field: "birthCityId" }, { status: 400 });
    }
  }

  if (!dilemmaRaw) {
    return Response.json({ error: "נא לתאר את הדילמה או המהלך שעומד על הפרק.", field: "dilemmaContext" }, { status: 400 });
  }
  // Asked again before payment rather than writing a paid report about keyboard noise.
  const noise = garbledBlock(dilemmaRaw, ["החלטה ומטרה", "אפשרויות שעל הפרק"]);
  if (noise) return Response.json({ error: GARBLED_MESSAGE, field: noise === "החלטה ומטרה" ? "dilemmaContext" : "optionsOnTable" }, { status: 400 });
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);

  let natal: any = null;
  let timing: any = { verdictLabel: "תזמון מעשי מבוסס מועדים ויעדים" };
  let transits: any = null;
  let hebrewLayer: any = null;
  let natalChart: any = null;
  if (wantAppendix && city) {
    try {
      const birthUtc = localIsraeliTimeToUtc(effectiveDob, birthTime);
      natal = computeNatalPositions(birthUtc, { lat: city.lat, lon: city.lon, birthTimeKnown: Boolean(birthTimeRaw) });
      timing = computeTimingVerdict(natal.sunSign);
      transits = currentTransitSnapshot();
      hebrewLayer = computeHebrewLayer({
        birthUtc,
        fullName: customerFullName,
        motherName,
        lat: city.lat,
        lon: city.lon,
        birthTimeKnown: Boolean(birthTimeRaw),
      });
      natalChart = computeNatalChart({ dob: effectiveDob, birthTime: birthTimeRaw, city: { name: city.name, lat: city.lat, lon: city.lon } });
    } catch (e) {
      console.warn("[right-timing] natal engine failed", e);
    }
  }

  // The AI reading runs only after payment (runDeferredAiJobs).
  // The AI reading runs only after payment (immediate non-blocking trigger + Cron backup).
  const aiDiagnosis = null as Awaited<ReturnType<typeof analyzeRightTimingWithAi>> | null;
  const viewAccessToken = `${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "")}`;
  const accessTokenHash = await sha256Hex(viewAccessToken);

  const computedOutput = {
    engine: "natal-transits",
    natal,
    timingVerdict: timing,
    birthCityName: city?.name,
    transits,
    hebrewLayer,
    natalChart,
    birthTimeKnown: Boolean(birthTimeRaw),
    aiDiagnosis,
    aiSource: "pending",
    reportStatus: "pending",
    emailStatus: contactEmail ? "not_sent" : "no_email",
    accessTokenHash,
    motherName: motherName || undefined,
    selectedZodiacSign: zodiacSign || undefined,
    targetAction: targetAction || undefined,
    timingAsk: parseTimingAsk(body),
  };

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "right_timing",
    contactName: customerFullName,
    contactEmail,
    contactPhone,
    payload: {
      dilemmaContext,
      targetAction,
      gregorianDob,
      birthTime,
      birthCityId,
      zodiacSign: zodiacSign || undefined,
      aiJob: { kind: "right_timing", requirePaid: true, origin: new URL(request.url).origin },
    },
  });

  const rightTimingId = await createRightTimingRequest(env.DB, {
    serviceRequestId,
    customerId,
    customerFullName,
    gregorianDob: effectiveDob,
    birthTime,
    birthCityId: city?.id ?? "",
    birthLat: city?.lat ?? 0,
    birthLon: city?.lon ?? 0,
    dilemmaContext,
    contactEmail: contactEmail || undefined,
    contactPhone,
    computedOutputJson: JSON.stringify(computedOutput),
  });

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "right_timing",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { rightTimingId, awaitingPayment: true },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const rightTimingSubject = `טופס "בצומת החלטות" הוגש — טרם שולם — ${customerFullName}`;
  const emailHtml = `
    <div dir="rtl" style="font-family: sans-serif;">
      <h2>בקשה חדשה - בצומת החלטות</h2>
      <p><strong>לקוח:</strong> ${escapeHtml(customerFullName)} - ${escapeHtml(contactPhone)}</p>
      <p><strong>דילמה:</strong> ${escapeHtml(dilemmaContext)}</p>
      ${natal ? `<p><strong>לידה:</strong> ${escapeHtml(gregorianDob)} ${escapeHtml(birthTime)} · ${escapeHtml(city?.name ?? "")}</p>
      <p><strong>חמה / ירח:</strong> ${escapeHtml(natal.sunSign)} / ${escapeHtml(natal.moonSign)}</p>` : "<p><strong>נספח אישי:</strong> לא התבקש</p>"}
      <p><strong>עיתוי:</strong> ${escapeHtml(timing.verdictLabel ?? "")}</p>
      ${timing.explanationHebrew ? `<p>${escapeHtml(timing.explanationHebrew)}</p>` : ""}
      ${aiDiagnosis?.nowSuitable ? `<p><strong>עכשיו:</strong> ${escapeHtml(aiDiagnosis.nowSuitable)}</p>` : ""}
      ${aiDiagnosis?.nextWindow ? `<p><strong>בהמשך:</strong> ${escapeHtml(aiDiagnosis.nextWindow)}</p>` : ""}
      ${aiDiagnosis ? `<p><strong>מדד מוכנות לשינוי:</strong> ${aiDiagnosis.changeReadinessIndex}/100</p>` : ""}
      ${aiDiagnosis?.goReadyUpsellRecommended ? `<p style="color:#c2410c; font-weight:bold;">⚠️ הומלץ שדרוג לשירות מגיעים מוכנים: ${escapeHtml(aiDiagnosis.goReadyUpsellReason || "")}</p>` : ""}
      <p>ניתוח ה-AI מופק ברקע ונשמר בתיק תוך כדקה.</p>
      <p style="background:#fef3c7;padding:8px 10px;border-radius:6px;">⏳ מייל זה נשלח ברגע הגשת הטופס, לפני התשלום. כשהלקוח ישלם יגיע מייל נפרד "תשלום בפועל" עם קישור לאישור הדוח.</p>
      <p><a href="${adminUrl}">פתיחה באזור הניהול</a></p>
    </div>`;

  // Ops emails (one per recipient) plus Gmail labeling take 10s+, so they run
  // after the response: the customer moves on to payment immediately.
  const notifyOps = (async () => {
    const rightTimingEmailResult = await notifyOpsRecipients(env, {
      subject: rightTimingSubject,
      html: emailHtml,
    });
    if (rightTimingEmailResult.ok) await applyServiceGmailLabel(env, "right_timing", rightTimingSubject);
  })().catch((e) => console.warn("[right-timing] ops notification failed", e));
  if (ctx) ctx.waitUntil(notifyOps);
  else await notifyOps;

  return Response.json({
    ok: true,
    orderId: serviceRequestId,
    requestId: serviceRequestId,
    rightTimingId,
    viewAccessToken,
    goReadyUpsellRecommended: aiDiagnosis?.goReadyUpsellRecommended ?? false,
    engine: "natal-transits",
    aiSource: computedOutput.aiSource,
    hasAiDiagnosis: aiDiagnosis?.source === "claude" || aiDiagnosis?.source === "gemini",
    capturedDilemmaPreview: dilemmaContext.slice(0, 160),
  });
}

async function handleAdminRightTimingDetail(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const row = await getRightTimingRequest(env.DB, id);
  if (!row) return new Response("לא נמצא.", { status: 404 });
  return new Response(renderRightTimingAdminDetail(row), { headers: HTML_HEADERS });
}

async function handleAdminRightTimingApprove(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const row = await getRightTimingRequest(env.DB, id);
  if (!row) return new Response("לא נמצא.", { status: 404 });
  if (row.status !== "PAID") return new Response("לא ניתן לאשר לפני תשלום.", { status: 400 });

  let token = await getPortalTokenForRequest(env.DB, row.service_request_id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, row.service_request_id, token);
  }
  await logEvent(env.DB, {
    requestId: row.service_request_id,
    serviceType: "right_timing",
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "approve_right_timing", rightTimingId: id },
  });

  const reportUrl = new URL(`/right-timing/view/${token}`, request.url).toString();
  if (row.contact_email) {
    // The report itself goes in the email body, not only a link.
    let ai: Record<string, any> = {};
    try {
      ai = JSON.parse(row.computed_output_json || "{}").aiDiagnosis ?? {};
    } catch { }
    const para = (title: string, text?: string) =>
      text ? `<p style="margin:0 0 6px;font-weight:800;">${escapeHtml(title)}</p><p style="margin:0 0 14px;">${escapeHtml(String(text)).replace(/\n/g, "<br/>")}</p>` : "";
    const contentHtml = [
      para("התשובה הקצרה", ai.careerVerdict),
      para("מה מתאים עכשיו", ai.nowSuitable),
      para("מה בהמשך", ai.nextWindow),
      para("מה המפה שלך אומרת", ai.astrologicalAnalysis),
      para("צעדים מעשיים", ai.practicalRecommendation),
    ].join("");
    const delivery = buildBrandedDeliveryEmail({
      clientName: row.customer_full_name,
      caseId: row.service_request_id,
      orderNo: row.service_request_id ? await ensureOrderNo(env.DB, row.service_request_id) : null,
      serviceType: "right_timing",
      viewUrl: reportUrl,
      contentHtml: contentHtml || undefined,
      revisionBlockHtml: row.service_request_id ? (await issueRevisionLink(env, request, row.service_request_id, "delivery"))?.html : undefined,
    });
    const sent = await sendEmail(env, { to: row.contact_email, subject: delivery.subject, html: delivery.html });
    if (!sent.ok) return new Response("שליחת המייל ללקוח נכשלה, וההזמנה נשארה פתוחה. אפשר ללחוץ שוב על אישור.", { status: 502 });
  }
  await markRightTimingDelivered(env.DB, id);
  if (row.service_request_id) await updateServiceRequestStatus(env.DB, row.service_request_id, "COMPLETED");

  return Response.redirect(new URL(`/admin/right-timing/${id}`, request.url).toString(), 302);
}

const RIGHT_TIMING_PDF_NAME = "דוח בצומת החלטות.pdf";

async function handleRightTimingDeliveryPage(token: string, env: Env, asPdf = false): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const row = await getRightTimingByServiceRequestId(env.DB, serviceRequestId);
  if (!row) return new Response("לא נמצא.", { status: 404 });
  if (row.status !== "DELIVERED") {
    let out: Record<string, any> = {};
    try {
      out = JSON.parse(row.computed_output_json || "{}");
    } catch { }
    const readyDespiteEmailFailure =
      row.status === "PAID" && out.reportStatus === "ready" && validateRightTimingDiagnosis(out.aiDiagnosis);
    if (!readyDespiteEmailFailure) {
      return new Response(renderRightTimingPendingPage(), { headers: HTML_HEADERS });
    }
  }
  const html = renderRightTimingDeliveryPage(row);
  if (!asPdf) return new Response(html, { headers: HTML_HEADERS });
  const pdf = await cvHtmlToPdf(env, html, false);
  if (!pdf) return new Response("הפקת ה-PDF לא זמינה כרגע. אפשר לפתוח את הדוח ולהדפיס אותו.", { status: 503 });
  return new Response(pdf as unknown as BodyInit, {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="report.pdf"; filename*=UTF-8''${encodeURIComponent(RIGHT_TIMING_PDF_NAME)}`, "Cache-Control": "no-store", "X-Robots-Tag": "noindex" },
  });
}

async function handleSubmitContractGeneration(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }

  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const employerName = sanitizeHeaderField(body.employerName, 150);
  const roleTitle = sanitizeHeaderField(body.roleTitle, 150);
  const requestedByRaw = sanitizeHeaderField(body.requestedBy, 10);
  if (requestedByRaw !== "employee" && requestedByRaw !== "employer" && requestedByRaw !== "agent") {
    return Response.json({ error: "יש לבחור מעסיק או סוכן — לא את שני הצדדים באותה בקשה." }, { status: 400 });
  }
  const requestedBy = requestedByRaw === "agent" ? "employee" : requestedByRaw;
  if (!contactName || !contactPhone || !employerName || !roleTitle) {
    return Response.json({ error: "חסרים שדות חובה." }, { status: 400 });
  }
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  const mediaField = readOptionalMediaUrl(body.mediaUrl);
  if (mediaField instanceof Response) return mediaField;
  const mediaUrl = mediaField.url;
  if (contactEmail && /[,;]/.test(contactEmail)) {
    return Response.json({ error: "יש למלא כתובת מייל אחת של מי שמגיש — לא שולחים לשני הצדדים." }, { status: 400 });
  }

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: "contract_generation",
    contactName,
    contactEmail,
    contactPhone,
    payload: {
      documentLanguage: parseDocumentLanguage(body.documentLanguage),
      employerName,
      roleTitle,
      requestedBy,
      mediaUrl: mediaUrl || undefined,
      employerTaxId: sanitizeHeaderField(body.employerTaxId, 50) || undefined,
      employerAddress: sanitizeHeaderField(body.employerAddress, 150) || undefined,
      employeeName: sanitizeHeaderField(body.employeeName, 100) || undefined,
      employeeIdNumber: sanitizeHeaderField(body.employeeIdNumber, 50) || undefined,
      employeeAddress: sanitizeHeaderField(body.employeeAddress, 150) || undefined,
      managerName: sanitizeHeaderField(body.managerName, 100) || undefined,
    },
  });

  const contractId = await createContractGenerationRequest(env.DB, {
    serviceRequestId,
    customerId,
    requestedBy,
    contactName,
    contactEmail: contactEmail || undefined,
    contactPhone,
    employerName,
    employeeName: sanitizeHeaderField(body.employeeName, 100) || undefined,
    roleTitle,
    startDate: sanitizeHeaderField(body.startDate, 20) || undefined,
    employmentType: sanitizeHeaderField(body.employmentType, 20) || undefined,
    workHours: sanitizeHeaderField(body.workHours, 100) || undefined,
    workDays: sanitizeHeaderField(body.workDays, 100) || undefined,
    baseSalary: sanitizeHeaderField(body.baseSalary, 100) || undefined,
    commissionSummary: typeof body.commissionSummary === "string" ? body.commissionSummary.slice(0, 2000) : undefined,
    vehicleTerms: typeof body.vehicleTerms === "string" ? body.vehicleTerms.slice(0, 2000) : undefined,
    benefitsSummary: typeof body.benefitsSummary === "string" ? body.benefitsSummary.slice(0, 2000) : undefined,
    vacationDays: typeof body.vacationDays === "number" ? body.vacationDays : undefined,
    noticePeriodDays: typeof body.noticePeriodDays === "number" ? body.noticePeriodDays : undefined,
    probationMonths: typeof body.probationMonths === "number" ? body.probationMonths : undefined,
    nonCompete: typeof body.nonCompete === "string" ? body.nonCompete.slice(0, 1000) : undefined,
    confidentiality: body.confidentiality !== false,
    additionalTerms: typeof body.additionalTerms === "string" ? body.additionalTerms.slice(0, 2000) : undefined,
  });

  const contractScanText = [
    roleTitle, employerName,
    sanitizeHeaderField(body.baseSalary, 100),
    typeof body.commissionSummary === "string" ? body.commissionSummary : "",
    typeof body.vehicleTerms === "string" ? body.vehicleTerms : "",
    typeof body.benefitsSummary === "string" ? body.benefitsSummary : "",
    typeof body.nonCompete === "string" ? body.nonCompete : "",
    typeof body.additionalTerms === "string" ? body.additionalTerms : "",
  ].join("\n");
  const contractFlags = scanContractKeywords(contractScanText);
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "contract_generation",
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { contractId, requestedBy },
  });
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: "contract_generation",
    eventType: "KNOWLEDGE_MATCHED",
    actorType: "system",
    metadata: { contractId, flags: contractFlags },
  });

  const adminUrl = new URL(`/admin/requests/${serviceRequestId}`, request.url).toString();
  const contractAdminSubject = `בקשת הכנת חוזה חדשה - ${employerName}`;
  const contractEmailResult = await notifyOpsRecipients(env, {
    subject: contractAdminSubject,
    html: `<div dir="rtl" style="font-family: sans-serif;"><h2>בקשת הכנת חוזה עבודה</h2><p>${escapeHtml(roleTitle)} אצל ${escapeHtml(employerName)} - מוגש ע"י ${requestedBy === "employer" ? "מעסיק" : "עובד"}: ${escapeHtml(contactName)}</p>${mediaUrlEmailRow(mediaUrl)}<p><strong>סריקת מאגר ידע (מילות מפתח בשדות שהוזנו):</strong></p><ul>${contractFlags.map((f) => `<li>${escapeHtml(f)}</li>`).join("")}</ul><p><a href="${adminUrl}">פתיחה באזור הניהול</a></p></div>`,
  });
  if (contractEmailResult.ok) await applyServiceGmailLabel(env, "contract_generation", contractAdminSubject);

  if (contactEmail) {
    await sendEmail(env, {
      to: contactEmail,
      subject: "קיבלנו את הבקשה שלכם - הכנת חוזה עבודה | על האספלט",
      html: `<div dir="rtl" style="font-family: sans-serif;"><h2>קיבלנו את הבקשה שלכם</h2><p>שלום ${escapeHtml(contactName)},</p><p>המערכת תכין טיוטה לפי הפרטים שמילאתם, ותקבלו אותה במייל.</p></div>`,
    });
  }

  const orderNo = await ensureOrderNo(env.DB, serviceRequestId);
  return Response.json({ ok: true, orderId: serviceRequestId, orderNo, requestId: serviceRequestId, contractId });
}

async function handleAdminContractGenerationDetail(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const row = await getContractGenerationRequest(env.DB, id);
  if (!row) return new Response("לא נמצא.", { status: 404 });
  return new Response(renderContractGenerationAdminDetail(row), { headers: HTML_HEADERS });
}

async function handleAdminContractGenerationApprove(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const row = await getContractGenerationRequest(env.DB, id);
  if (!row) return new Response("לא נמצא.", { status: 404 });

  const form = await request.formData();
  const adminNotes = sanitizeHeaderField(form.get("adminNotes"), 2000);
  const html = generateContractHtml(row);
  await saveGeneratedContractDraft(env.DB, id, html, adminNotes || undefined);

  let token = await getPortalTokenForRequest(env.DB, row.service_request_id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, row.service_request_id, token);
  }

  const contractUrl = new URL(`/contract-generation/view/${token}`, request.url).toString();
  if (row.contact_email) {
    const sent = await sendEmail(env, {
      to: row.contact_email,
      subject: "הטיוטה שלך מוכנה - הכנת חוזה עבודה | על האספלט",
      html: `<div dir="rtl" style="font-family: sans-serif;"><h2>הטיוטה שלך מוכנה</h2><p><a href="${contractUrl}">צפייה בטיוטה</a></p></div>`,
    });
    if (!sent.ok) return new Response("שליחת המייל ללקוח נכשלה, וההזמנה נשארה פתוחה. אפשר ללחוץ שוב על אישור.", { status: 502 });
  }
  await markContractGenerationDelivered(env.DB, id);
  await logEvent(env.DB, {
    requestId: row.service_request_id,
    serviceType: "contract_generation",
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "approve_contract_draft", contractId: id },
  });

  return Response.redirect(new URL(`/admin/contract-generation/${id}`, request.url).toString(), 302);
}

async function handleContractGenerationDeliveryPage(token: string, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const row = await getContractGenerationByServiceRequestId(env.DB, serviceRequestId);
  if (!row) return new Response("לא נמצא.", { status: 404 });
  if (row.status !== "DELIVERED" || !row.generated_contract_html) {
    return new Response(renderContractGenerationPendingPage(), { headers: HTML_HEADERS });
  }
  return new Response(renderContractGenerationDeliveryPage(row), { headers: HTML_HEADERS });
}

/**
 * "כל מסמך ומסמך" (module A: lease, memorandum, NDA). Intake only: the request waits
 * for payment (ServicePaymentBox, catalog id doc_document), then Oded reads and releases
 * it from the quick-approve link in the payment email (handleAdminDocumentApprove).
 */
async function handleSubmitDocument(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const kind = body.docKind;
  if (!isDocKind(kind) || isGeneratedKind(kind)) return Response.json({ error: "סוג מסמך לא מוכר." }, { status: 400 });
  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  if (!contactName || !contactEmail || !contactPhone) return Response.json({ error: "חסרים פרטי קשר למשלוח המסמך." }, { status: 400 });
  if (/[,;\s]/.test(contactEmail) || !contactEmail.includes("@")) return Response.json({ error: "יש למלא כתובת מייל אחת תקינה." }, { status: 400 });
  // Self-Help acknowledgement (X3 stage 4, README §4): required before the request is created.
  if (body.selfHelpAck !== true) return Response.json({ error: "יש לאשר שזהו כלי לעזרה עצמית ושהמסמך אינו ייעוץ משפטי." }, { status: 400 });
  const selfHelpAckAt = new Date().toISOString();
  const { values, missing } = sanitizeDocValues(kind, body.values);
  if (missing.length) return Response.json({ error: `חסרים שדות חובה: ${missing.join(", ")}` }, { status: 400 });

  // Module A extras: the optional signature block (consent first) and photos for the numbered annex.
  const extras: Array<{ bytes: Uint8Array; mime: string; role: "selfie" | "signature" | "annex" }> = [];
  let signer: SignerInfo | undefined;
  if (isAgreementKind(kind) && body.signature && typeof body.signature === "object") {
    const sig = body.signature as Record<string, unknown>;
    const name = sanitizeHeaderField(sig.name, 100);
    const idNumber = sanitizeHeaderField(sig.idNumber, 12).replace(/\D/g, "");
    const consentAt = sanitizeHeaderField(sig.consentAt, 40);
    if (!name || !isValidIsraeliId(idNumber)) return Response.json({ error: "בבלוק החתימה חסר שם מלא או מספר זהות תקין." }, { status: 400 });
    const selfie = parseImageDataUrl(sig.selfie, SIGNATURE_LIMITS.selfie);
    const drawing = parseImageDataUrl(sig.drawing, SIGNATURE_LIMITS.drawing);
    if (!selfie || !drawing) return Response.json({ error: "בבלוק החתימה חסרים הצילום או החתימה." }, { status: 400 });
    extras.push({ ...selfie, role: "selfie" }, { ...drawing, role: "signature" });
    signer = { name, idNumber, ip, signedAt: new Date().toISOString(), consentAt };
  }
  if (isAgreementKind(kind) && Array.isArray(body.annexPhotos)) {
    if (body.annexPhotos.length > SIGNATURE_LIMITS.photos) return Response.json({ error: `אפשר לצרף עד ${SIGNATURE_LIMITS.photos} צילומים.` }, { status: 400 });
    for (const raw of body.annexPhotos) {
      const photo = parseImageDataUrl(raw, SIGNATURE_LIMITS.photo);
      if (!photo) return Response.json({ error: "אחד הצילומים לא התקבל. JPG או PNG בלבד." }, { status: 400 });
      extras.push({ ...photo, role: "annex" });
    }
  }
  if (extras.length && !env.CV_FILES) return Response.json({ error: "צירוף צילומים לא זמין כרגע. אפשר לשלוח בלי." }, { status: 503 });

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: DOC_SERVICE_TYPE,
    contactName,
    contactEmail,
    contactPhone,
    payload: {
      documentLanguage: parseDocumentLanguage(body.documentLanguage),
      docKind: kind,
      docTitle: docLabel(kind),
      values,
      riskFlags: docRiskFlags(kind, values).join(" · ") || undefined,
      selfHelpAckAt,
      tosAcceptedAt: selfHelpAckAt,
      rawInput: { ...values },
    },
  });
  if (extras.length) {
    let payload: Record<string, unknown> = {
      documentLanguage: parseDocumentLanguage(body.documentLanguage),
      docKind: kind,
      docTitle: docLabel(kind),
      values,
      signer,
      selfHelpAckAt,
      tosAcceptedAt: selfHelpAckAt,
      rawInput: { ...values },
    };
    for (const x of extras) payload = await storeDocImage(env, serviceRequestId, payload, x.bytes, x.mime, x.role);
    await env.DB.prepare("UPDATE service_requests SET payload_json = ? WHERE id = ?").bind(JSON.stringify(payload), serviceRequestId).run();
  }
  await logEvent(env.DB, {
    requestId: serviceRequestId,
    customerId,
    serviceType: DOC_SERVICE_TYPE,
    eventType: "REQUEST_CREATED",
    actorType: "client",
    metadata: { docKind: kind },
  });
  return Response.json({ ok: true, requestId: serviceRequestId, orderNo: await ensureOrderNo(env.DB, serviceRequestId) });
}

/**
 * AI calls of "כל מסמך ומסמך". With no Anthropic key and DOC_AI_FIXTURE=1 (local QA
 * only) they return the given fixed sample, so the forms, previews and files can be
 * checked without a key. In production the key is set and the fixture is never used.
 */
async function docGenerate(env: Env, task: Parameters<typeof generateText>[1], args: Parameters<typeof generateText>[2], fixture: () => string): Promise<string> {
  if (!aiConfigured(env) && env.DOC_AI_FIXTURE === "1") return fixture();
  return (await generateText(env, task, args)).text;
}

function docAiAvailable(env: Env): boolean {
  return aiConfigured(env) || env.DOC_AI_FIXTURE === "1";
}

/** Contact fields shared by the "כל מסמך ומסמך" intake endpoints. Returns an error message, or null. */
function docContactError(name: string, email: string, phone: string): string | null {
  if (!name || !email || !phone) return "חסרים פרטי קשר למשלוח המסמך.";
  if (/[,;\s]/.test(email) || !email.includes("@")) return "יש למלא כתובת מייל אחת תקינה.";
  return null;
}

const DOC_UPLOAD_MAX_BYTES = 5 * 1024 * 1024;

/** Text from an uploaded file: Word as is, a PDF / photo / scan read by the existing cv_ocr task. */
async function docTextFromUpload(env: Env, file: File): Promise<{ text: string } | { error: string }> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = inspectUpload({ filename: file.name, declaredType: file.type, bytes, maxBytes: DOC_UPLOAD_MAX_BYTES });
  if (check.decision === "REJECT" || !check.detectedType) return { error: "הקובץ לא התקבל. Word, PDF או תמונה, עד 5MB." };
  const type = check.detectedType;
  if (type === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") return { text: await docxToText(bytes) };
  if (type === "text/plain") return { text: new TextDecoder().decode(bytes) };
  if (type !== "application/pdf" && !type.startsWith("image/")) return { error: "אפשר להעלות Word, PDF או תמונה." };
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  if (!aiConfigured(env) && env.DOC_AI_FIXTURE === "1") return { text: "(בדיקה מקומית) טקסט לדוגמה שתומלל מהקובץ: אני מבקש לקבל את המסמכים עד יום ראשון הקרוב, ותודה מראש על העזרה." };
  const ocr = await generateText(env, "cv_ocr", {
    prompt: "תמלל בדיוק את כל הטקסט הנראה במסמך, באותה שפה ובאותו סדר, כולל שורות ופסקאות. החזר את הטקסט המתומלל בלבד, ללא הערות.",
    maxTokens: 6000,
    attachments: [{ mimeType: type, data: btoa(bin), filename: check.normalizedFilename }],
  });
  return { text: ocr.text };
}

/**
 * Module C (הגהה): the text is proofread here, before payment, so the customer sees
 * the counts and the first fixes; the full result opens after payment and Oded's release.
 */
async function handleSubmitProofread(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });
  if (!docAiAvailable(env)) return Response.json({ error: "שירות ההגהה לא זמין כרגע. נסו שוב מאוחר יותר." }, { status: 503 });
  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const contactName = sanitizeHeaderField(form.get("contactName"), 100);
  const contactEmail = sanitizeHeaderField(form.get("contactEmail"), 150);
  const contactPhone = sanitizeHeaderField(form.get("contactPhone"), 30);
  const contactErr = docContactError(contactName, contactEmail, contactPhone);
  if (contactErr) return Response.json({ error: contactErr }, { status: 400 });
  const toneRaw = String(form.get("tone") ?? "");
  const tone: ProofreadTone = isProofreadTone(toneRaw) ? toneRaw : "keep";

  let text = typeof form.get("text") === "string" ? String(form.get("text")) : "";
  const file = form.get("file");
  let sourceName = "";
  if (file && typeof file !== "string" && file.size > 0) {
    const read = await docTextFromUpload(env, file).catch(() => ({ error: "לא הצלחנו לקרוא את הקובץ. נסו להדביק את הטקסט." }));
    if ("error" in read) return Response.json({ error: read.error }, { status: 400 });
    text = read.text;
    sourceName = file.name.slice(0, 120);
  }
  text = text.replace(/\r\n/g, "\n").replace(/\u0000/g, "").trim();
  if (text.length < 20) return Response.json({ error: "יש להדביק טקסט (לפחות משפט אחד) או להעלות קובץ." }, { status: 400 });
  const truncated = text.length > PROOFREAD_MAX_CHARS;
  if (truncated) text = text.slice(0, PROOFREAD_MAX_CHARS);

  let result;
  try {
    const reply = await docGenerate(env, "document_proofreading", { system: PROOFREAD_SYSTEM, prompt: proofreadPrompt(text, tone), json: true, maxTokens: 12000 }, () => proofreadFixture(text));
    result = parseProofreadReply(reply, text, tone);
  } catch (e) {
    console.error("[proofread] generation failed", e);
    return Response.json({ error: "ההגהה לא הצליחה הפעם. נסו שוב בעוד דקה." }, { status: 502 });
  }

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: DOC_SERVICE_TYPE,
    contactName,
    contactEmail,
    contactPhone,
    payload: { documentLanguage: "he", docKind: "proofread", docTitle: docLabel("proofread"), values: { tone, sourceName }, proofread: result, truncated },
  });
  await logEvent(env.DB, { requestId: serviceRequestId, customerId, serviceType: DOC_SERVICE_TYPE, eventType: "REQUEST_CREATED", actorType: "client", metadata: { docKind: "proofread", fixes: result.fixes.length } });
  return Response.json({
    ok: true,
    requestId: serviceRequestId,
    orderNo: await ensureOrderNo(env.DB, serviceRequestId),
    truncated,
    totalFixes: result.fixes.length,
    barHtml: proofreadBarHtml(result),
    sampleHtml: proofreadFixesHtml(result, 3),
    diffSampleHtml: proofreadDiffSampleHtml(result, 3),
  });
}

/**
 * Module D (מאמרים): the article is written here, before payment, so the customer
 * sees the title and the opening; the rest, the 2 meta descriptions, the post and
 * the image (if chosen) come after payment and Oded's release.
 */
async function handleSubmitArticle(request: Request, env: Env): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429 });
  if (!env.DB) return Response.json({ error: "המערכת לא זמינה כרגע." }, { status: 503 });
  if (!docAiAvailable(env)) return Response.json({ error: "מחולל המאמרים לא זמין כרגע. נסו שוב מאוחר יותר." }, { status: 503 });
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const contactName = sanitizeHeaderField(body.contactName, 100);
  const contactEmail = sanitizeHeaderField(body.contactEmail, 150);
  const contactPhone = sanitizeHeaderField(body.contactPhone, 30);
  const contactErr = docContactError(contactName, contactEmail, contactPhone);
  if (contactErr) return Response.json({ error: contactErr }, { status: 400 });
  const { input, missing } = sanitizeArticleInput((body.values ?? {}) as Record<string, unknown>);
  if (missing.length) return Response.json({ error: `חסרים שדות חובה: ${missing.join(", ")}` }, { status: 400 });
  const contradiction = detectArticleContradiction(input);
  if (contradiction) {
    const lang = typeof body.lang === "string" ? body.lang : undefined;
    return Response.json(
      { error: articleContradictionMessage(contradiction, lang), conflict: true, code: contradiction.code },
      { status: 400 },
    );
  }

  let article;
  try {
    const runOnce = async () => {
      const reply = await docGenerate(env, "article_writing", { system: ARTICLE_SYSTEM, prompt: articlePrompt(input), json: true, maxTokens: 16000 }, () => articleFixture(input));
      return parseArticleReply(reply, input);
    };
    try {
      article = await runOnce();
    } catch (firstErr) {
      const nonRetryable = firstErr instanceof AiGenerationError && (firstErr.kind === "auth" || firstErr.kind === "quota" || firstErr.kind === "bad_request");
      if (nonRetryable) throw firstErr;
      console.warn("[article] first attempt failed, retrying once", firstErr);
      article = await runOnce();
    }
  } catch (e) {
    console.error("[article] generation failed", e);
    return Response.json({ error: "כתיבת המאמר לא הצליחה הפעם. נסו שוב בעוד דקה." }, { status: 502 });
  }

  const customerId = await upsertCustomer(env.DB, { email: contactEmail, phone: contactPhone });
  const serviceRequestId = await createServiceRequest(env.DB, {
    serviceType: DOC_SERVICE_TYPE,
    contactName,
    contactEmail,
    contactPhone,
    payload: {
      documentLanguage: "he", docKind: "article", docTitle: docLabel("article"), values: input, article,
      // Released automatically once paid (finishArticleJob), no manual step.
      aiJob: { kind: "article", requirePaid: true, origin: new URL(request.url).origin },
    },
  });
  await logEvent(env.DB, { requestId: serviceRequestId, customerId, serviceType: DOC_SERVICE_TYPE, eventType: "REQUEST_CREATED", actorType: "client", metadata: { docKind: "article", withImage: input.withImage } });
  return Response.json({
    ok: true,
    requestId: serviceRequestId,
    orderNo: await ensureOrderNo(env.DB, serviceRequestId),
    previewHtml: articleBodyHtml({ ...article, sections: article.sections.slice(0, 1) }),
    moreSections: Math.max(0, article.sections.length - 1),
  });
}

/** The document behind the customer's secure link, once Oded released it. */
const NO_REVISION_PANEL_PARAM = "__nopanel";

async function handleDocumentDeliveryPage(token: string, env: Env, origin: string = PUBLIC_SITE_ORIGIN, withPanel = true): Promise<Response> {
  if (!env.DB) return new Response("המערכת לא זמינה כרגע.", { status: 503 });
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const sr = await getServiceRequest(env.DB, serviceRequestId);
  if (!sr || sr.service_type !== DOC_SERVICE_TYPE) return new Response("לא נמצא.", { status: 404 });
  // A reopened order (free revision) keeps showing the version already received until the new one is sent.
  const win = await findRevisionWindowForRequest(env.DB, sr.id).catch(() => null);
  const delivered = sr.status === "COMPLETED" || (await wasDocumentDelivered(env.DB, sr.id, sr.payload_json).catch(() => false));
  if (!canViewDeliveredDocument(sr.status, delivered)) {
    return new Response(
      `<!doctype html><html dir="rtl" lang="he"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>המסמך בהכנה</title></head>
       <body style="font-family:Heebo,sans-serif;max-width:520px;margin:60px auto;padding:0 20px;text-align:center"><h2>המסמך בהכנה</h2><p>המסמך נפתח לצפייה אחרי התשלום והבדיקה. קישור יישלח אליכם במייל.</p></body></html>`,
      { status: 202, headers: HTML_HEADERS },
    );
  }
  let payload: { docKind?: unknown; values?: Record<string, string>;[k: string]: unknown } = {};
  try {
    payload = JSON.parse(sr.payload_json || "{}");
  } catch { }
  if (!isDocKind(payload.docKind)) return new Response("לא נמצא.", { status: 404 });
  const panel = win && withPanel
    ? revisionPanelHtml({
      state: revisionWindowState(win),
      expiresAt: win.expires_at,
      submissionsLeft: Math.max(0, MAX_REVISION_SUBMISSIONS - win.submission_count),
      reviseUrl: `/documents/view/${token}/revise`,
      pending: sr.status !== "COMPLETED",
    })
    : "";
  return new Response(docDocumentHtml(payload.docKind, payload.values ?? {}, payload, `${origin}/documents/view/${token}/img/`, panel), { headers: HTML_HEADERS });
}

/** An image stored with a "כל מסמך ומסמך" order (article image, signature, selfie, annex photo). */
interface DocImage { key: string; mime: string; role: "article" | "selfie" | "signature" | "annex"; caption?: string }

/**
 * Stores an image in R2 and records it on the order. The key also goes in
 * evidenceFilesJson, so the existing weekly retention sweep deletes it with the
 * rest of the order's content.
 */
async function storeDocImage(env: Env, serviceRequestId: string, payload: Record<string, unknown>, bytes: Uint8Array, mime: string, role: DocImage["role"], caption?: string): Promise<Record<string, unknown>> {
  if (!env.CV_FILES) throw new Error("R2 not configured");
  const images = Array.isArray(payload.docImages) ? (payload.docImages as DocImage[]) : [];
  const ext = imageExtForMime(mime);
  const key = `doc-images/${serviceRequestId}/${images.length}-${role}.${ext}`;
  await env.CV_FILES.put(key, bytes, { httpMetadata: { contentType: mime } });
  let evidence: Array<{ storageKey: string }> = [];
  try { evidence = JSON.parse(String(payload.evidenceFilesJson || "[]")); } catch { }
  return { ...payload, docImages: [...images, { key, mime, role, caption }], evidenceFilesJson: JSON.stringify([...evidence, { storageKey: key }]) };
}

/** Bytes of image n of the order behind a delivery token (completed orders only). */
async function docImageBytes(env: Env, token: string, n: number): Promise<{ bytes: Uint8Array; mime: string; role: string } | null> {
  if (!env.DB || !env.CV_FILES) return null;
  const id = await resolveSecureLink(env.DB, token).catch(() => null);
  const sr = id ? await getServiceRequest(env.DB, id) : null;
  if (!sr || sr.service_type !== DOC_SERVICE_TYPE) return null;
  if (sr.status !== "COMPLETED") {
    const delivered = await wasDocumentDelivered(env.DB, sr.id, sr.payload_json).catch(() => false);
    if (!canViewDeliveredDocument(sr.status, delivered)) return null;
  }
  let payload: Record<string, unknown> = {};
  try { payload = JSON.parse(sr.payload_json || "{}"); } catch { }
  const img = (Array.isArray(payload.docImages) ? (payload.docImages as DocImage[]) : [])[n];
  const obj = img?.key ? await env.CV_FILES.get(img.key) : null;
  if (!img || !obj) return null;
  return { bytes: new Uint8Array(await obj.arrayBuffer()), mime: img.mime, role: img.role };
}

async function handleDocumentImage(token: string, n: number, env: Env): Promise<Response> {
  const img = await docImageBytes(env, token, n);
  if (!img) return new Response("לא נמצא.", { status: 404 });
  const name = `al-haasfalt-${img.role}.${imageExtForMime(img.mime)}`;
  return new Response(img.bytes as unknown as BodyInit, {
    headers: { "Content-Type": img.mime, "Content-Disposition": `inline; filename="${name}"`, "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
  });
}

/**
 * Module D: the article image is made when a paid order that asked for one is
 * released, automatically by finishArticleJob or by Oded's link (Workers AI,
 * flux-1-schnell), never before payment. Best effort: if it fails, the article
 * goes out without it, the failure is kept on the order and ops get an alert.
 */
async function ensureArticleImage(env: Env, sr: ServiceRequestRow): Promise<"ready" | "pending"> {
  if (!env.DB) return "ready";
  let payload: Record<string, any> = {};
  try { payload = JSON.parse(sr.payload_json || "{}"); } catch { return "ready"; }
  if (payload.docKind !== "article" || payload.values?.withImage !== "image") return "ready";
  if ((payload.docImages ?? []).some((i: DocImage) => i.role === "article")) return "ready";
  // After the third failed run the article goes out without the image (see below).
  if (payload.articleImageGaveUpAt) return "ready";
  let outcome: "ready" | "pending" = "ready";
  try {
    let bytes: Uint8Array;
    let mime = "image/jpeg";
    if (!aiConfigured(env) && env.DOC_AI_FIXTURE === "1") {
      bytes = fixturePng(1024, 576);
      mime = "image/png";
    } else {
      if (!env.AI) throw new Error("Workers AI not bound");
      const basePrompt = String(payload.article?.imagePrompt || payload.article?.title || "");
      // FLUX sometimes paints fake lettering on signs and packaging: a vision check rejects it,
      // one retry with a stricter prompt, then the cleaner of the two is kept.
      let first: Uint8Array | null = null;
      bytes = new Uint8Array();
      for (let attempt = 0; attempt < 2; attempt++) {
        const prompt = attempt === 0 ? basePrompt : `${basePrompt}. Plain background surfaces, no signs, no packaging, no labels, no writing of any kind.`;
        const image = await generateArticleImage(env, prompt);
        bytes = Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
        if (!(await imageHasVisibleText(env, bytes))) break;
        if (attempt === 0) first = bytes;
        else {
          payload.articleImageTextWarning = true;
          bytes = first ?? bytes;
        }
      }
    }
    // FLUX.2 may answer PNG or WebP; store the real type, not an assumed JPEG.
    mime = sniffImageMime(bytes);
    payload = await storeDocImage(env, sr.id, payload, bytes, mime, "article");
    delete payload.articleImageError;
  } catch (e) {
    console.error("[documents] article image failed", sr.id, e);
    payload.articleImageError = String(e).slice(0, 200);
    // Paid for an image: do not deliver without it on the first failures. The delivery stays pending and the
    // next run tries again; only after 3 failed runs does the article go out without the image, with a refund task for ops.
    const step = articleImageFailureStep(Number(payload.articleImageAttempts ?? 0));
    payload.articleImageAttempts = step.attempts;
    if (step.action === "retry") {
      outcome = "pending";
    } else {
      const refundIls = PRICES.doc_article_image - PRICES.doc_article;
      const gaveUpAt = new Date().toISOString();
      payload.articleImageGaveUpAt = gaveUpAt;
      payload.articleImageRefundDue = { amountIls: refundIls, createdAt: gaveUpAt, status: "open" };
      await notifyOpsRecipients(env, {
        subject: `החזר חלקי נדרש: מאמר נמסר בלי תמונה — ${sr.contact_name ?? sr.id}`,
        html: `<div dir="rtl">הזמנה ${escapeHtml(sr.id)}: יצירת התמונה נכשלה ${step.attempts} פעמים והמאמר נמסר בלי תמונה.<br>יש להחזיר ללקוח את ההפרש: ${refundIls} ₪ (מחיר מאמר עם תמונה פחות מאמר בלי תמונה).<br>ההחזר ידני בלבד, אין קריאה אוטומטית ל-PayPal.</div>`,
      }).catch(() => null);
      await logEvent(env.DB, { requestId: sr.id, serviceType: sr.service_type, eventType: "PARTIAL_REFUND_DUE", actorType: "system", metadata: { amountIls: refundIls, reason: "article_image_failed" } }).catch(() => undefined);
    }
  }
  await persistJobPayload(env, sr.id, payload, false);
  return outcome;
}

/**
 * Blog image, base64. FLUX.2 [klein] 9B (Workers AI, Jan 2026): sharper than flux-1-schnell and
 * sized for a blog header / link preview (1200x672, about 16:9). Falls back to flux-1-schnell
 * (square 1024) if the newer model fails, so an order never loses its image to a model outage.
 */
async function generateArticleImage(env: Env, prompt: string): Promise<string> {
  try {
    const form = new FormData();
    form.append("prompt", prompt);
    form.append("width", "1200");
    form.append("height", "672");
    const req = new Response(form);
    const out = (await env.AI!.run("@cf/black-forest-labs/flux-2-klein-9b" as any, {
      multipart: { body: req.body, contentType: req.headers.get("content-type") ?? "multipart/form-data" },
    } as any)) as { image?: string };
    if (out?.image) return out.image;
    throw new Error("flux-2-klein-9b returned no image");
  } catch (e) {
    console.warn("[documents] flux-2-klein-9b failed, falling back to flux-1-schnell", e);
    const out = (await env.AI!.run("@cf/black-forest-labs/flux-1-schnell", { prompt, steps: 4 })) as { image?: string };
    if (!out?.image) throw new Error("no image returned");
    return out.image;
  }
}

/** Vision check: true when the image shows lettering, signs or logos. Fails open (no check = false). */
async function imageHasVisibleText(env: Env, bytes: Uint8Array): Promise<boolean> {
  try {
    // Llama 3.2 vision (llava answered "yes" on clean images in the 31.10.2026 test; this one got all three right).
    const out = (await env.AI!.run("@cf/meta/llama-3.2-11b-vision-instruct", {
      image: Array.from(bytes),
      prompt: "Look carefully at signs, packaging, labels and screens. Is there any readable or pseudo text, letters or logos anywhere in this image? Reply with YES or NO first, then name where.",
      max_tokens: 20,
    } as any)) as { response?: string };
    return /^\W*yes\b/i.test(String(out?.response ?? ""));
  } catch (e) {
    console.error("[documents] image text check failed", e);
    return false;
  }
}

/**
 * Articles go out by themselves once paid (Oded, 31.10.2026: full automation): the
 * deferred job makes the image, checks it, and sends the secure link.
 */
async function finishArticleJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<void> {
  void p;
  const clearJob = () => env.DB!.prepare("UPDATE service_requests SET payload_json = json_remove(payload_json, '$.aiJob'), updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), sr.id).run();
  const fresh = await getServiceRequest(env.DB!, sr.id);
  // Being sent right now (Oded's link): try again on the next run.
  if (fresh?.status === "IN_PROGRESS") throw new Error("delivery in progress");
  // Already released (e.g. by hand) or no longer payable: nothing to send.
  if (!fresh || fresh.status !== "PAID") return void (await clearJob());
  // A failed send throws, so the runner retries (up to 3 times, then alerts ops).
  const res = await deliverDocument(env, fresh, new Request(job.origin || PUBLIC_SITE_ORIGIN), "system");
  if (!res.ok) throw new Error(res.error);
  await clearJob();
}

/**
 * Free revision of an article / proofreading (stage 10): writes the text again with the
 * customer's correction requests, then sends the same secure link. No manual step.
 */
async function finishDocRevisionJob(env: Env, sr: ServiceRequestRow, p: Record<string, any>, job: DeferredAiJob): Promise<void> {
  void p;
  const db = env.DB!;
  const clearJob = () => db.prepare("UPDATE service_requests SET payload_json = json_remove(payload_json, '$.aiJob'), updated_at = ? WHERE id = ?")
    .bind(new Date().toISOString(), sr.id).run();
  const fresh = await getServiceRequest(db, sr.id);
  // Being sent right now (Oded's link): try again on the next run.
  if (fresh?.status === "IN_PROGRESS") throw new Error("delivery in progress");
  if (!fresh || fresh.status !== "PAID") return void (await clearJob());
  let payload: Record<string, any> = {};
  try { payload = JSON.parse(fresh.payload_json || "{}"); } catch { return void (await clearJob()); }
  // Rolled back after the claim (quota refused): nothing to do, and nothing to clear.
  if (!payload.aiJob) return;
  if (!job.generated) {
    const next = await regenerateDocPayload(payload, (task, args, fixture) => docGenerate(env, task, args, fixture));
    if (!next) return void (await clearJob());
    // Keep the claimed job (startedAt / attempts) but mark the text as stored: a failed send retries the send only.
    next.aiJob = { ...(payload.aiJob ?? job), generated: true };
    await db.prepare("UPDATE service_requests SET payload_json = ?, updated_at = ? WHERE id = ?")
      .bind(JSON.stringify(next), new Date().toISOString(), sr.id).run();
  }
  const ready = await getServiceRequest(db, sr.id);
  if (!ready || ready.status !== "PAID") return void (await clearJob());
  const res = await deliverDocument(env, ready, new Request(job.origin || PUBLIC_SITE_ORIGIN), "system", { revisionJoinOnly: true });
  if (!res.ok) throw new Error(res.error);
  await clearJob();
  await logEvent(db, { requestId: sr.id, serviceType: sr.service_type, eventType: "FREE_REVISION_AUTO", actorType: "system", metadata: { docKind: payload.docKind } });
}

/** Oded's release (quick-approve link): sends the customer the secure link. */
async function handleAdminDocumentApprove(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return new Response("DB not configured", { status: 503 });
  const sr = await getServiceRequest(env.DB, id);
  if (!sr || sr.service_type !== DOC_SERVICE_TYPE) return new Response("לא נמצא.", { status: 404 });
  if (sr.status !== "PAID") return new Response("אי אפשר לשגר לפני שהתשלום אומת.", { status: 400 });
  // A pending automatic job (article release or free revision) sends by itself; a manual send now would race it.
  // TODO: תוכן ממתין לאישור עודד
  if ((sr.payload_json || "").includes('"aiJob"')) return new Response("המסמך בהכנה אוטומטית. נסו שוב בעוד כמה דקות.", { status: 409 });
  const res = await deliverDocument(env, sr, request, "admin");
  if (!res.ok) return new Response(res.error, { status: 502 });
  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

/** Makes the article image if one was ordered, emails the secure link, marks the order COMPLETED. */
async function deliverDocument(env: Env, sr: ServiceRequestRow, request: Request, actorType: "admin" | "system", opts: { revisionJoinOnly?: boolean } = {}): Promise<{ ok: true } | { ok: false; error: string }> {
  const id = sr.id;
  if (!env.DB) return { ok: false, error: "DB not configured" };
  // Claim first: the automatic job and Oded's quick-approve link can race; only one sends.
  const claim = await env.DB.prepare("UPDATE service_requests SET status = 'IN_PROGRESS', updated_at = ? WHERE id = ? AND status = 'PAID'")
    .bind(new Date().toISOString(), id).run();
  if ((claim.meta?.changes ?? 0) !== 1) return { ok: false, error: "ההזמנה כבר בטיפול או נשלחה." };
  const releaseClaim = () => updateServiceRequestStatus(env.DB!, id, "PAID");
  let imageState: "ready" | "pending";
  try {
    imageState = await ensureArticleImage(env, sr);
  } catch (e) {
    await releaseClaim();
    throw e;
  }
  if (imageState === "pending") {
    // The image could not be made yet: nothing is sent, the order stays PAID and the job runs again.
    await releaseClaim();
    return { ok: false, error: "תמונת המאמר עדיין בהכנה. ננסה שוב בקרוב." };
  }
  if (actorType === "system") {
    const after = JSON.parse((await getServiceRequest(env.DB, id))?.payload_json || "{}");
    if (after.articleImageError || after.articleImageTextWarning) {
      await notifyOpsRecipients(env, {
        subject: `מאמר נשלח אוטומטית ${after.articleImageError ? "בלי התמונה" : "עם תמונה שייתכן שיש בה טקסט"} — ${sr.contact_name ?? id}`,
        html: `<div dir="rtl">הזמנה ${escapeHtml(id)}. ${escapeHtml(String(after.articleImageError ?? "בדיקת הטקסט נכשלה פעמיים"))}</div>`,
      }).catch(() => null);
    }
  }
  let token = await getPortalTokenForRequest(env.DB, id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, id, token);
  }
  const viewUrl = new URL(`/documents/view/${token}`, request.url).toString();
  const delivery = buildBrandedDeliveryEmail({
    clientName: sr.contact_name,
    caseId: id,
    orderNo: await ensureOrderNo(env.DB, id),
    serviceType: DOC_SERVICE_TYPE,
    viewUrl,
    revisionBlockHtml: (await issueRevisionLink(env, request, id, "delivery", { joinOnly: opts.revisionJoinOnly }))?.html,
  });
  const emailResult = await sendEmail(env, { to: sr.contact_email, subject: delivery.subject, html: delivery.html });
  await logEvent(env.DB, {
    requestId: id,
    serviceType: DOC_SERVICE_TYPE,
    eventType: emailResult.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
    actorType,
    metadata: { action: actorType === "admin" ? "approve_document" : "auto_deliver_document", to: sr.contact_email },
  });
  if (!emailResult.ok) {
    await releaseClaim();
    return { ok: false, error: "שליחת המסמך נכשלה. אפשר לנסות שוב." };
  }
  // Proof of a real delivery (a secure link alone is not: the payment email carries one too).
  await env.DB.prepare("UPDATE service_requests SET payload_json = json_set(payload_json, '$.deliveredAt', ?) WHERE id = ?")
    .bind(new Date().toISOString(), id).run();
  await updateServiceRequestStatus(env.DB, id, "COMPLETED");
  return { ok: true };
}

async function handleBeforeSignDocumentView(documentId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const doc = await getBeforeSignDocument(env.DB, documentId);
  if (!doc) return new Response("לא נמצא.", { status: 404 });
  const object = await getCvFile(env.CV_FILES, doc.file_key);
  if (!object) return new Response("הקובץ לא נמצא באחסון.", { status: 404 });
  return new Response(object.body, {
    headers: {
      "Content-Type": doc.mime_type,
      "Content-Disposition": `inline; filename="${doc.original_filename.replace(/"/g, "")}"`,
    },
  });
}

async function handleAdminBeforeSignStatusChange(requestId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const bsRequest = await getBeforeSignRequest(env.DB, requestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });
  const form = await request.formData();
  const status = sanitizeHeaderField(form.get("status"), 30);
  if (status) {
    await updateBeforeSignStatus(env.DB, requestId, status);

    // "More information needed" - notify the client, per the product
    // brief's required email trigger set. Best-effort: a failed email here
    // never blocks the status change itself.
    if (status === "NEEDS_INFO") {
      const serviceRequest = await getServiceRequest(env.DB, bsRequest.service_request_id);
      if (serviceRequest?.contact_email) {
        const html = `
          <div dir="rtl" style="font-family: sans-serif;">
            <h2>נדרש מידע נוסף - לפני שחותמים</h2>
            <p>שלום ${escapeHtml(serviceRequest.contact_name)},</p>
            <p>אנחנו עוברים על הבקשה שלכם לגבי התפקיד ${bsRequest.employer_name ? `אצל ${escapeHtml(bsRequest.employer_name)}` : ""} ונדרש מעט מידע נוסף כדי להשלים את הבדיקה.</p>
            <p>צוות על האספלט ייצור איתכם קשר בטלפון או במייל לגבי הפרטים החסרים.</p>
          </div>`;
        const result = await sendEmail(env, {
          to: serviceRequest.contact_email,
          subject: "נדרש מידע נוסף - לפני שחותמים | על האספלט",
          html,
        });
        await logEvent(env.DB, {
          requestId: bsRequest.service_request_id,
          serviceType: "before_sign",
          eventType: result.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
          actorType: "admin",
          metadata: { to: serviceRequest.contact_email, resendId: result.id, error: result.error },
        });
      }
    }
  }
  return Response.redirect(new URL(`/admin/requests/${bsRequest.service_request_id}`, request.url).toString(), 302);
}

async function handleAdminCreateReviewItem(requestId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const bsRequest = await getBeforeSignRequest(env.DB, requestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });

  const form = await request.formData();
  const categoryRaw = sanitizeHeaderField(form.get("category"), 40);
  const category = VALID_REVIEW_CATEGORIES.has(categoryRaw) ? categoryRaw : "other";
  const title = sanitizeHeaderField(form.get("title"), 150);
  const summary = typeof form.get("summary") === "string" ? (form.get("summary") as string).slice(0, 3000) : "";
  const severityRaw = sanitizeHeaderField(form.get("severity"), 20);
  const severity = VALID_SEVERITIES.has(severityRaw) ? severityRaw : "INFO";
  const questionForEmployer = typeof form.get("question_for_employer") === "string" ? (form.get("question_for_employer") as string).slice(0, 1000) : "";
  const sourceReference = sanitizeHeaderField(form.get("source_reference"), 200);

  if (title && summary) {
    await createReviewItem(env.DB, {
      requestId,
      category,
      title,
      summary,
      severity,
      questionForEmployer: questionForEmployer || undefined,
      sourceReference: sourceReference || undefined,
    });
    await logEvent(env.DB, {
      requestId: bsRequest.service_request_id,
      serviceType: "before_sign",
      eventType: "ADMIN_ACTION",
      actorType: "admin",
      metadata: { action: "create_review_item", requestId, category },
    });
  }
  return Response.redirect(new URL(`/admin/requests/${bsRequest.service_request_id}`, request.url).toString(), 302);
}

async function handleAdminDeleteReviewItem(requestId: string, itemId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const bsRequest = await getBeforeSignRequest(env.DB, requestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });
  await deleteReviewItem(env.DB, itemId);
  return Response.redirect(new URL(`/admin/requests/${bsRequest.service_request_id}`, request.url).toString(), 302);
}

async function handleAdminUpdateReport(requestId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const bsRequest = await getBeforeSignRequest(env.DB, requestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });

  const form = await request.formData();
  const executiveSummary = typeof form.get("executive_summary") === "string" ? (form.get("executive_summary") as string).slice(0, 3000) : "";
  const questionsToAsk = typeof form.get("questions_to_ask") === "string" ? (form.get("questions_to_ask") as string).slice(0, 3000) : "";
  const decisionNotes = typeof form.get("decision_notes") === "string" ? (form.get("decision_notes") as string).slice(0, 3000) : "";

  const report = await getOrCreateReport(env.DB, requestId, DISCLAIMER_VERSION);
  await updateReportFields(env.DB, report.id, {
    executiveSummary: executiveSummary || undefined,
    questionsToAsk: questionsToAsk || undefined,
    decisionNotes: decisionNotes || undefined,
  });
  return Response.redirect(new URL(`/admin/requests/${bsRequest.service_request_id}`, request.url).toString(), 302);
}

async function handleAdminPublishReport(requestId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const bsRequest = await getBeforeSignRequest(env.DB, requestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });

  const report = await getOrCreateReport(env.DB, requestId, DISCLAIMER_VERSION);
  await publishReport(env.DB, report.id);
  await updateBeforeSignStatus(env.DB, requestId, "REPORT_READY");

  // secure_links is already service-request-scoped and generic - reused
  // as-is rather than adding a dedicated token column to before_sign_reports.
  let token = await getPortalTokenForRequest(env.DB, bsRequest.service_request_id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, bsRequest.service_request_id, token);
  }
  await logEvent(env.DB, {
    requestId: bsRequest.service_request_id,
    serviceType: "before_sign",
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: "publish_report", requestId },
  });

  const serviceRequest = await getServiceRequest(env.DB, bsRequest.service_request_id);
  if (serviceRequest?.contact_email) {
    const reportUrl = new URL(`/before-you-sign/report/${token}`, request.url).toString();
    const html = `
      <div dir="rtl" style="font-family: sans-serif;">
        <h2>הדוח שלך מוכן - לפני שחותמים</h2>
        <p>שלום ${escapeHtml(serviceRequest.contact_name)},</p>
        <p>הדוח שלך מוכן. הקישור פרטי ומיועד אליך בלבד:</p>
        <p><a href="${reportUrl}">צפייה בדוח והורדה (PDF / Word)</a></p>
        ${(await issueRevisionLink(env, request, serviceRequest.id, "delivery"))?.html ?? ""}
        <p style="color:#888; font-size:13px;">זהו שירות תמיכה בקבלת החלטה ולא ייעוץ משפטי.</p>
      </div>`;
    const bsOrderNo = await ensureOrderNo(env.DB, serviceRequest.id);
    const result = await sendEmail(env, { to: serviceRequest.contact_email, subject: `הדוח שלך מוכן - לפני שחותמים${bsOrderNo ? ` (הזמנה ${bsOrderNo})` : ""} | על האספלט`, html });
    await logEvent(env.DB, {
      requestId: bsRequest.service_request_id,
      serviceType: "before_sign",
      eventType: result.ok ? "EMAIL_SENT" : "EMAIL_FAILED",
      actorType: "system",
      metadata: { to: serviceRequest.contact_email, resendId: result.id, error: result.error },
    });
  }

  return Response.redirect(new URL(`/admin/requests/${bsRequest.service_request_id}`, request.url).toString(), 302);
}

// Real, grounded document Q&A ("NotebookLM-style" per Oded's request,
// since NotebookLM itself has no public API) - answers are grounded in
// the client's own uploaded documents' already-extracted text, never in
// Gemini's general legal knowledge. See before-sign-ai-qa.ts.
async function handleAdminBeforeSignAsk(requestId: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!aiConfigured(env)) return Response.json({ error: "ANTHROPIC_API_KEY לא מוגדר." }, { status: 503 });
  // This screen is Oded's own, so a failure should name the cause rather than
  // return a generic error he then has to investigate.
  const preflight = await explainMissingAiOutput(env, "לפני שחותמים — שאלות ותשובות", (args) =>
    notifyOpsRecipients(env, args),
  );
  if (preflight) return Response.json({ error: preflight }, { status: 503 });

  const bsRequest = await getBeforeSignRequest(env.DB, requestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "בקשה לא תקינה." }, { status: 400 });
  }
  const question = sanitizeHeaderField(body.question, 500);
  if (!question) return Response.json({ error: "יש להזין שאלה." }, { status: 400 });

  const documents = await listBeforeSignDocuments(env.DB, requestId);
  const groundedDocs = documents.map((d) => ({ filename: d.original_filename, text: d.extracted_text || "" }));

  try {
    const result = await askQuestionAboutDocuments(env, groundedDocs, question);
    await logEvent(env.DB, {
      requestId: bsRequest.service_request_id,
      serviceType: "before_sign",
      eventType: "ADMIN_ACTION",
      actorType: "admin",
      metadata: { action: "ai_document_question", question },
    });
    return Response.json({ ok: true, answer: result.answer, insufficientContext: result.insufficientContext });
  } catch (e: any) {
    console.warn("[before-sign-ask] Claude call failed", e);
    return Response.json({ error: "לא הצלחנו לענות על השאלה כרגע. נסו שוב בעוד מספר דקות." }, { status: 502 });
  }
}

/** Client-facing secure report - resolves via the existing generic secure_links table, never a predictable URL. */
async function handleBeforeSignReportPage(token: string, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const bsRequest = await getBeforeSignRequestByServiceRequestId(env.DB, serviceRequestId);
  if (!bsRequest) return new Response("לא נמצא.", { status: 404 });
  const report = await getReport(env.DB, bsRequest.id);
  if (!report || report.status !== "PUBLISHED") {
    return new Response(renderBeforeSignReportPendingPage(), { headers: HTML_HEADERS });
  }
  const sr = await getServiceRequest(env.DB, serviceRequestId);
  let srPayload: Record<string, any> = {};
  try { srPayload = JSON.parse(sr?.payload_json || "{}"); } catch { /* legacy */ }
  if (srPayload.compare?.kind === "contract-compare") {
    const title = `השוואת החוזה — ${bsRequest.role_title ?? "התפקיד"}${bsRequest.employer_name ? ` אצל ${bsRequest.employer_name}` : ""}`;
    const body = renderComparisonBody(srPayload.compare as ContractComparison, {
      title,
      generalInfoHtml: knowledgeAppendixHtml("before-you-sign"),
      legalNoticeHtml: formatLegalDisclaimerHtml(escapeHtml),
    });
    return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><title>${escapeHtml(title)}</title><style>${CONTRACT_COMPARE_CSS}</style></head><body style="background:#f8fafc;margin:0">${body}</body></html>`, { headers: HTML_HEADERS });
  }
  const reviewItems = await listReviewItems(env.DB, bsRequest.id);
  return new Response(renderBeforeSignReportPage({ request: bsRequest, report, reviewItems }), { headers: HTML_HEADERS });
}

async function handleGoReadyReportPage(token: string, env: Env): Promise<Response> {
  const serviceRequestId = await resolveSecureLink(env.DB, token);
  if (!serviceRequestId) return new Response("קישור לא תקין או שפג תוקפו.", { status: 404 });
  const req = await getServiceRequest(env.DB, serviceRequestId);
  if (!req) return new Response("הפנייה המבוקשת לא נמצאה.", { status: 404 });
  let payload: any = {};
  try {
    payload = JSON.parse(req.payload_json || "{}");
  } catch {
    payload = {};
  }
  // GoReady's own page promises the client only sees a verdict after Oded
  // reviews and approves it (handleAdminGoReadyApprove flips status to
  // COMPLETED). employer_claim follows the same rule.
  if ((req.service_type === "goready" || req.service_type === "employer_claim") && req.status !== "COMPLETED") {
    return new Response(
      `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>הפנייה בבדיקה</title></head><body style="font-family:sans-serif;max-width:640px;margin:60px auto;text-align:center;color:#1e293b">
        <h1>החומרים אצלנו</h1>
        <p>החומר עדיין בעיבוד במערכת. תקבל/י מייל ברגע שהמסמך מוכן.</p>
      </body></html>`,
      { headers: HTML_HEADERS, status: 202 },
    );
  }

  const files = await listCvFiles(env.DB, serviceRequestId);
  const analysis: GoReadyAnalysisResult = payload.analysis || generateRuleBasedGoReadyAnalysis(
    files.map((f) => ({ filename: f.original_filename, mimeType: f.mime_type })),
    payload.freeText || "",
  );

  const reportHtml = renderGoReadyReportPage({
    serviceRequestId: req.id,
    contactName: req.contact_name,
    contactEmail: req.contact_email,
    contactPhone: req.contact_phone,
    createdAt: req.created_at,
    freeText: payload.freeText || "",
    analysis,
    files: files.map((f) => ({
      filename: f.original_filename,
      mimeType: f.mime_type,
      size: f.file_size,
    })),
    legalDomain: payload.legalDomain || "",
    courtVenue: payload.courtVenueLabel || payload.courtVenue || "",
    courtLocation: payload.courtLocationLabel || payload.courtLocation || "",
    courtAddressee: payload.courtAddressee || "",
    claimAmount: payload.claimAmount,
    hearingSummary: payload.hearingSummary || "",
    documentKind: req.service_type === "employer_claim" ? "employer-claim" : "goready",
    analysisSource: payload.analysisSource || analysis.analysisSource,
    sourcesScanned: payload.sourcesScanned,
  });
  return new Response(reportHtml, { headers: HTML_HEADERS });
}

/** Only action that emails a GoReady client their analysis - blocked until payment clears, same shape as handleAdminRightTimingApprove. */
async function handleAdminGoReadyApprove(id: string, request: Request, env: Env): Promise<Response> {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  const sr = await getServiceRequest(env.DB, id);
  if (!sr || (sr.service_type !== "goready" && sr.service_type !== "employer_claim")) return new Response("לא נמצא.", { status: 404 });
  if (sr.status !== "PAID") return new Response("לא ניתן לאשר לפני תשלום.", { status: 400 });
  const isEmployerClaim = sr.service_type === "employer_claim";
  // The analysis runs after payment; approving before it finished would send an empty file.
  if ((sr.payload_json || "").includes('"aiJob"')) {
    return new Response("הניתוח האוטומטי עדיין רץ. ייכנס מייל אישור כשהוא מוכן.", { status: 409 });
  }

  let token = await getPortalTokenForRequest(env.DB, id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, id, token);
  }
  const reportUrl = new URL(`/goready/report/${token}`, request.url).toString();

  let sent: SendEmailResult | null = null;
  if (sr.contact_email && isEmployerClaim) {
    const revision = await issueRevisionLink(env, request, id, "delivery");
    sent = await sendEmail(env, {
      to: sr.contact_email,
      subject: `כתב התביעה שלך מוכן — תביעה נגד מעסיק | על האספלט`,
      html: `<div dir="rtl" style="font-family:sans-serif;line-height:1.6;color:#1e293b;max-width:600px">
        <p>שלום ${escapeHtml(sr.contact_name)},</p>
        <p>כתב התביעה לבית הדין לעבודה מוכן. הוא נכתב לפי הפרטים והמסמכים ששלחת בלבד. שדה שמסומן "להשלים" — צריך למלא לפני ההגשה.</p>
        <p style="margin:24px 0"><a href="${reportUrl}" style="background:#d97706;color:#fff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:bold;display:inline-block">פתיחת כתב התביעה והנספחים</a></p>
        <p><strong>איך מגישים:</strong> בנט המשפט (הזדהות לאומית) או במזכירות בית הדין לעבודה.</p>
        ${revision?.html ?? ""}
        <p style="font-size:13px;color:#64748b">${formatLegalDisclaimerHtml(escapeHtml)} לא מרוצים? <a href="https://al-haasfalt.com/refund-policy">מדיניות ההחזרים</a>.</p>
      </div>`,
    });
  } else if (sr.contact_email) {
    sent = await sendEmail(env, {
      to: sr.contact_email,
      subject: `ריכוז הראיות והתחשיב שלך מוכן - מגיעים מוכנים | על האספלט`,
      html: `
        <div dir="rtl" style="font-family: sans-serif; line-height: 1.6; color: #1e293b;">
          <h2>שלום ${escapeHtml(sr.contact_name)}, ריכוז הראיות והתחשיב שלך מוכן!</h2>
          <p>המסמך מוכן. מערכת <strong>מגיעים מוכנים</strong> הצליבה את החומר שהעלית מול <strong>מאגר הידע השמור של השירות</strong> (חקיקה ציבורית ורשימת בדיקה — לא מנוי נבו).</p>
          <p style="margin: 24px 0;">
            <a href="${reportUrl}" style="background:#d97706; color:#ffffff; padding:12px 24px; text-decoration:none; border-radius:8px; font-weight:bold; display:inline-block;">
              📄 פתיחת ריכוז הראיות והתחשיב המלא (PDF)
            </a>
          </p>
          <p style="font-size: 13px; color: #64748b;">הקישור מאובטח ואישי עבורך. בדף יש הורדה כ-PDF וכ-Word.</p>
          ${(await issueRevisionLink(env, request, id, "delivery"))?.html ?? ""}
        </div>`,
    });
  }
  if (sent && !sent.ok) return new Response("שליחת המייל ללקוח נכשלה, וההזמנה נשארה פתוחה. אפשר ללחוץ שוב על אישור.", { status: 502 });

  await env.DB.prepare("UPDATE service_requests SET status = 'COMPLETED', updated_at = ?1, delivered_at = COALESCE(delivered_at, ?1) WHERE id = ?2")
    .bind(new Date().toISOString(), id)
    .run();
  await logEvent(env.DB, {
    requestId: id,
    serviceType: sr.service_type,
    eventType: "ADMIN_ACTION",
    actorType: "admin",
    metadata: { action: isEmployerClaim ? "approve_employer_claim" : "approve_goready" },
  });

  return Response.redirect(new URL(`/admin/requests/${id}`, request.url).toString(), 302);
}

import {
  analyzeGoReadySubmission,
  generateRuleBasedGoReadyAnalysis,
  type GoReadyAnalysisFile,
  type GoReadyAnalysisResult,
} from './lib/goready-ai-analysis';
import { renderGoReadyReportPage } from './lib/goready-report-html';
import { generateRuleBasedSmallClaimsDraft, type SmallClaimsCaseFacts } from './lib/small-claims-ai-draft';
import { generateAppealSessionId, validateAppealLookup } from "./lib/appeal-lookup";
import { compareContract, renderComparisonBody, CONTRACT_COMPARE_CSS, type ContractComparison } from "./lib/contract-compare";
import { generateSelfAuthoredDraft, renderSelfAuthoredBody, ruleBasedSelfAuthoredDraft, SELF_AUTHORED_CSS, type SelfAuthoredDraft } from "./lib/self-authored-claim";

// Called by ServicePaymentBox.astro's client-side script right after
// actions.order.capture() resolves - the client's own report that capture
// "succeeded" is never trusted alone; this independently re-fetches the
// order from PayPal's API and only persists a payment record if PayPal
// itself confirms status COMPLETED. This is the synchronous half of
// verification; handlePayPalWebhook below is the asynchronous half (covers
// the case where this call never fires - network drop, tab closed, etc).
/** Legal-tech payment: mark paid, tell Oded and Shelly, tell the customer the document is on its way. */
async function activatePaidLegalTechCaseWithNotices(
  env: Env,
  request: Request,
  caseId: string,
  channel: "paypal" | "test_bypass" | "free" | "bit",
): Promise<void> {
  if (!env.DB) return;
  const before = await env.DB.prepare("SELECT * FROM lt_cases WHERE id = ?").bind(caseId).first<Record<string, any>>();
  if (!before || before.status === "PAID" || before.status === "READY" || before.status === "DELIVERED") return;
  await activatePaidLegalTechCase(env, request, caseId, channel);
  const name = String(before.customer_name || "");
  await notifyOpsRecipients(env, {
    subject: `תשלום אומת — מסמך משפטי — ${name || caseId}`,
    html: `<div dir="rtl" style="font-family:sans-serif"><h2>תשלום אומת — מסמך משפטי</h2>
      <p><strong>לקוח:</strong> ${escapeHtml(name || "—")} · ${escapeHtml(String(before.customer_email || "—"))} · ${escapeHtml(String(before.customer_phone || "—"))}</p>
      <p><strong>סוג הליך:</strong> ${escapeHtml(String(before.case_type || ""))} · <strong>תיק:</strong> ${escapeHtml(caseId)}</p>
      <p><strong>אמצעי תשלום:</strong> ${channel === "test_bypass" ? "בדיקת מערכת" : channel === "bit" ? "Bit (אושר ידנית על ידי עודד)" : "כרטיס אשראי או PayPal"}</p>
      <p>המסמך נכתב עכשיו ויישלח ללקוח אוטומטית.</p></div>`,
    replyTo: before.customer_email || undefined,
  }, OPS_ALERT_RECIPIENTS).catch(() => null);
  if (before.customer_email) {
    await sendEmail(env, {
      to: String(before.customer_email),
      subject: `על האספלט | התשלום התקבל — המסמך המשפטי שלך בהכנה (הזמנה ${(await ensureOrderNo(env.DB, caseId, "lt_cases")) ?? caseId.slice(-6)})`,
      html: `<div dir="rtl" style="font-family:sans-serif;max-width:600px">
        <p>שלום ${escapeHtml(name || "")},</p>
        <p>התשלום התקבל, תודה. אנחנו כותבים עכשיו את המסמך לפי הפרטים והמסמכים ששלחת, ורק לפיהם. פרט שלא מסרת יופיע במסמך כשדה מסומן להשלמה, ולא יומצא.</p>
        <p>תוך כמה דקות יגיע מייל נוסף עם קישור להורדה ועם הנחיות להגשה עצמאית.</p>
        <p style="font-size:12px;color:#64748b">על האספלט · al-haasfalt.com/contact/</p>
      </div>`,
    }).catch(() => null);
  }
}

/** GET: Oded reads the written legal-tech document. POST: release it to the customer. */
async function handleLegalTechApprove(caseId: string, token: string, request: Request, env: Env): Promise<Response> {
  if (!env.DB || !(await verifyExpiringToken(linkSigningKey(env), "lt-approve", caseId, token))) {
    return new Response("קישור לא תקין.", { status: 403 });
  }
  const c = await env.DB.prepare("SELECT * FROM lt_cases WHERE id = ?").bind(caseId).first<Record<string, any>>();
  const doc = await env.DB.prepare("SELECT * FROM lt_documents WHERE case_id = ? ORDER BY version DESC LIMIT 1").bind(caseId).first<Record<string, any>>();
  if (!c || !doc) return new Response("לא נמצא.", { status: 404 });
  if (request.method === "POST") {
    if (c.status !== "AWAITING_APPROVAL") {
      return new Response(`<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><body style="font-family:sans-serif;max-width:640px;margin:40px auto">כבר טופל (${escapeHtml(String(c.status))}).</body></html>`, { headers: HTML_HEADERS });
    }
    await env.DB.prepare(`UPDATE lt_documents SET is_final = 1 WHERE id = ?`).bind(doc.id).run();
    await env.DB.prepare(`UPDATE lt_cases SET status = 'READY', updated_at = datetime('now') WHERE id = ?`).bind(caseId).run();
    const dl = await signExpiringToken(linkSigningKey(env), "lt-download", caseId, LT_DOWNLOAD_TTL_MS);
    const downloadUrl = `${PUBLIC_SITE_ORIGIN}/api/legal-tech/download?case_id=${encodeURIComponent(caseId)}&t=${encodeURIComponent(dl)}`;
    if (c.customer_email) {
      const sent = await sendEmail(env, {
        to: String(c.customer_email),
        subject: `על האספלט | המסמך המשפטי שלך מוכן להורדה (הזמנה ${(await ensureOrderNo(env.DB, caseId, "lt_cases")) ?? caseId.slice(-6)})`,
        html: `<div dir="rtl" style="font-family:sans-serif;max-width:600px">
          <p>שלום ${escapeHtml(String(c.customer_name || ""))},</p>
          <p>המסמך מוכן. כדאי לקרוא אותו בעיון לפני ההגשה, ולהשלים כל שדה שמסומן "להשלים".</p>
          <p style="text-align:center;margin:24px 0"><a href="${downloadUrl}" style="background:#1F5FBF;color:#ffffff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:800">להורדת המסמך</a></p>
          <p>הקישור אישי. אל תעבירו אותו לאחרים.</p>
          <p><strong>איך מגישים:</strong> נכנסים לנט המשפט עם הזדהות לאומית, בוחרים את סוג ההליך ומעלים את הקובץ כמסמך הראשי.</p>
          <p style="font-size:12px;color:#64748b">המסמך נכתב בעזרת מערכת אוטומטית ואינו ייעוץ משפטי. לא מרוצים? <a href="${PUBLIC_SITE_ORIGIN}/refund-policy">מדיניות ההחזרים</a>. על האספלט · <a href="${PUBLIC_SITE_ORIGIN}/contact/">al-haasfalt.com/contact/</a></p>
        </div>`,
      });
      if (!sent.ok) {
        await env.DB.prepare(`UPDATE lt_documents SET is_final = 0 WHERE id = ?`).bind(doc.id).run();
        await env.DB.prepare(`UPDATE lt_cases SET status = 'AWAITING_APPROVAL', updated_at = datetime('now') WHERE id = ?`).bind(caseId).run();
        return new Response("שליחת המייל ללקוח נכשלה, וההזמנה נשארה פתוחה. אפשר ללחוץ שוב על אישור.", { status: 502 });
      }
    }
    return new Response(`<!doctype html><html lang="he" dir="rtl"><meta charset="utf-8"><body style="font-family:sans-serif;max-width:640px;margin:40px auto"><h2>נשלח ללקוח ✓</h2></body></html>`, { headers: HTML_HEADERS });
  }
  // GET never changes anything (mail scanners prefetch links).
  return new Response(`<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>אישור מסמך</title></head>
    <body style="font-family:sans-serif;max-width:860px;margin:24px auto;padding:0 16px">
      <p><strong>${escapeHtml(String(c.customer_name || ""))}</strong> · ${escapeHtml(String(c.customer_email || ""))} · ${escapeHtml(String(c.case_type || ""))} · סטטוס: ${escapeHtml(String(c.status))}</p>
      <iframe srcdoc="${escapeHtml(String(doc.html_content || ""))}" style="width:100%;height:65vh;border:1px solid #cbd5e1;border-radius:10px"></iframe>
      ${c.status === "AWAITING_APPROVAL" ? `<form method="POST" style="margin:16px 0"><button style="background:#1a2a4a;color:#fff;padding:14px 26px;border:0;border-radius:10px;font-weight:bold;font-size:16px">אשר ושלח ללקוח</button></form>` : ""}
    </body></html>`, { headers: HTML_HEADERS });
}

/** Every minute: write paid legal-tech documents and send them to Oded for approval. */
async function runPaidLegalTechDrafts(env: Env): Promise<void> {
  if (!env.DB) return;
  const { results } = await env.DB.prepare(
    `SELECT * FROM lt_cases c WHERE c.status = 'PAID'
       AND NOT EXISTS (SELECT 1 FROM lt_documents d WHERE d.case_id = c.id AND d.is_final = 1)
       AND (c.updated_at IS NULL OR c.updated_at < datetime('now', '-1 minute'))
     ORDER BY c.updated_at LIMIT 2`,
  ).all<Record<string, any>>();
  for (const c of results ?? []) {
    const caseId = String(c.id);
    // Claim it: bump updated_at so an overlapping run skips it for a minute.
    await env.DB.prepare(`UPDATE lt_cases SET updated_at = datetime('now', '+5 minutes') WHERE id = ?`).bind(caseId).run();
    try {
      const draft = await buildLegalTechDraft(env, caseId);
      // Written, not released: Oded reads it first (same rule as every other legal document).
      await env.DB.prepare(
        `INSERT INTO lt_documents (id, case_id, document_type, title, file_format, html_content, version, is_final) VALUES (?, ?, ?, ?, 'html', ?, 1, 0)`,
      ).bind(`lt_doc_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`, caseId, c.case_type, draft.title, draft.html).run();
      await env.DB.prepare(`UPDATE lt_cases SET status = 'AWAITING_APPROVAL', updated_at = datetime('now') WHERE id = ?`).bind(caseId).run();
      const token = await signExpiringToken(linkSigningKey(env), "lt-approve", caseId, LT_APPROVE_TTL_MS);
      const approveUrl = `${PUBLIC_SITE_ORIGIN}/admin/legal-tech/approve/${encodeURIComponent(caseId)}/${token}`;
      await notifyOpsRecipients(env, {
        subject: `מסמך משפטי ממתין לאישורך — ${String(c.customer_name || caseId)}`,
        html: `<div dir="rtl" style="font-family:sans-serif"><p>המסמך לתיק ${escapeHtml(caseId)} נכתב. הוא יישלח ללקוח רק אחרי שתאשר.</p>
          <p style="margin:20px 0"><a href="${approveUrl}" style="background:#1a2a4a;color:#fff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:bold">קריאה ואישור</a></p></div>`,
      }).catch(() => null);
    } catch (e) {
      console.error("[legal-tech] drafting after payment failed", caseId, e);
      // Stop retrying (no alert storm); Oded handles it from the alert.
      await env.DB.prepare(`UPDATE lt_cases SET status = 'DRAFT_FAILED', updated_at = datetime('now') WHERE id = ?`).bind(caseId).run();
      await notifyOpsRecipients(env, {
        subject: `מסמך משפטי לא נכתב — דרוש טיפול — ${String(c.customer_name || caseId)}`,
        html: `<div dir="rtl" style="font-family:sans-serif"><p>התיק ${escapeHtml(caseId)} שולם אבל כתיבת המסמך נכשלה. יש לטפל ידנית ולעדכן את הלקוח (${escapeHtml(String(c.customer_email || c.customer_phone || ""))}).</p><p>${escapeHtml(String(e).slice(0, 300))}</p><p>להפעלה מחדש: לשנות את הסטטוס של התיק ל-PAID.</p></div>`,
      }).catch(() => null);
    }
  }
}

/** Paid orders whose document waits for Oded's approval: one reminder a day for each, 08:00-21:00 Israel time. */
async function runApprovalReminders(env: Env, now = new Date()): Promise<void> {
  if (!env.DB) return;
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Jerusalem", hour: "2-digit", hour12: false }).format(now));
  if (hour < 8 || hour >= 21) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS app_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  const types = [...QUICK_APPROVABLE_TYPES, "before_sign"];
  const waiting = await env.DB.prepare(
    `SELECT sr.id, sr.service_type AS type, sr.contact_name AS name FROM service_requests sr
      WHERE sr.status = 'PAID' AND sr.delivered_at IS NULL AND sr.service_type IN (${types.map(() => "?").join(",")})
        AND json_extract(sr.payload_json, '$.aiJob.kind') IS NULL
        AND datetime(sr.updated_at) < datetime('now', '-2 hours')
        AND NOT EXISTS (SELECT 1 FROM before_sign_requests b WHERE b.service_request_id = sr.id AND b.status = 'REPORT_READY')
      ORDER BY sr.updated_at LIMIT 20`,
  ).bind(...types).all<{ id: string; type: string; name: string | null }>();
  const cases = await env.DB.prepare("SELECT id, 'legal_tech' AS type, customer_name AS name FROM lt_cases WHERE status = 'AWAITING_APPROVAL' AND datetime(updated_at) < datetime('now', '-2 hours') LIMIT 20")
    .all<{ id: string; type: string; name: string | null }>().catch(() => ({ results: [] as Array<{ id: string; type: string; name: string | null }> }));
  const lines: string[] = [];
  const claimed: string[] = [];
  for (const o of [...(waiting.results ?? []), ...(cases.results ?? [])]) {
    const key = `approve_reminder:${o.id}`;
    const claim = await env.DB.prepare("INSERT INTO app_flags (key, value, updated_at) VALUES (?, 'sent', ?) ON CONFLICT(key) DO UPDATE SET updated_at = excluded.updated_at WHERE datetime(app_flags.updated_at) < datetime('now', '-1 day')")
      .bind(key, now.toISOString()).run();
    if (!claim.meta?.changes) continue;
    claimed.push(key);
    const link = o.type === "legal_tech"
      ? `${PUBLIC_SITE_ORIGIN}/admin/legal-tech/approve/${encodeURIComponent(o.id)}/${await signExpiringToken(linkSigningKey(env), "lt-approve", o.id, LT_APPROVE_TTL_MS)}`
      : linkSigningKey(env) && isQuickApprovable(o.type)
        ? `${PUBLIC_SITE_ORIGIN}${await signQuickApprovePath(linkSigningKey(env), o.id)}`
        : crmRequestUrl(PUBLIC_SITE_ORIGIN, o.id);
    const service = o.type === "legal_tech" ? "מסמך משפטי" : SERVICE_DISPLAY_NAMES[serviceKeyFromType(o.type)];
    lines.push(`<li style="margin:0 0 10px"><strong>${escapeHtml(service)}</strong> · ${escapeHtml(o.name ?? "")} · <a href="${escapeHtml(link)}">פתיחה ואישור</a></li>`);
  }
  if (!lines.length) return;
  const sent = await notifyOpsRecipients(env, {
    subject: `${lines.length === 1 ? "הזמנה ששולמה מחכה" : `${lines.length} הזמנות ששולמו מחכות`} לאישור שלך`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>הלקוח שילם, והמסמך יישלח אליו רק אחרי שתאשר:</p><ul style="padding-right:20px">${lines.join("")}</ul></div>`,
  });
  if (!sent.ok) for (const key of claimed) await env.DB.prepare("DELETE FROM app_flags WHERE key = ?").bind(key).run().catch(() => null);
}

/** The paid labor letter, from the buyer's browser to the buyer's email (see lib/labor-letter.ts). */
async function handleLaborLetterEmail(request: Request, env: Env): Promise<Response> {
  const no = (error: string, status = 400) => Response.json({ ok: false, error }, { status });
  if (!env.DB) return no("השליחה למייל לא זמינה כרגע.", 503);
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if ((await checkRateLimit(env.DB, `labor-letter:${ip}`, 12, 3600, () => isRateLimited(ip))).limited) return no("יותר מדי בקשות. נסו שוב בעוד כמה דקות.", 429);
  const b = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const orderId = typeof b?.orderId === "string" ? b.orderId.trim() : "";
  if (!b || !/^[A-Z0-9]{8,40}$/.test(orderId)) return no("בקשה לא תקינה.");
  const serviceId = String(b.serviceId ?? "");
  const clean = cleanLetterHtml(typeof b.html === "string" ? b.html : "");
  const title = escapeHtml(String(b.title ?? "").replace(/\s+/g, " ").trim().slice(0, 120)) || "המכתב שלך";
  const row = await env.DB.prepare("SELECT status, raw_event_json, created_at FROM payments WHERE paypal_order_id = ?").bind(orderId).first<LaborPaymentRow>();
  const refusal = laborLetterRefusal(row, serviceId, clean);
  if (refusal) return no(refusal);
  let to = validEmail(b.email);
  if (!to) {
    const cleared = await env.DB.prepare("SELECT email FROM clearing_orders WHERE id = ? AND charged_at IS NOT NULL").bind(orderId).first<{ email: string | null }>().catch(() => null);
    let payer = "";
    try { payer = String(JSON.parse(row?.raw_event_json || "{}").payerEmail ?? ""); } catch { }
    to = validEmail(cleared?.email) || validEmail(payer);
  }
  if (!to) return no("כתבו כאן את כתובת המייל שלכם, ונשלח את המכתב.");
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS app_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  let key = "";
  for (let n = 1; n <= MAX_LABOR_SENDS && !key; n++) {
    const k = `labor_letter:${orderId}:${n}`;
    const claim = await env.DB.prepare("INSERT OR IGNORE INTO app_flags (key, value, updated_at) VALUES (?, 'sent', ?)").bind(k, new Date().toISOString()).run();
    if (claim.meta?.changes) key = k;
  }
  if (!key) return no("המכתב כבר נשלח שלוש פעמים. אפשר להוריד אותו כאן, או לכתוב לנו בטופס יצירת הקשר.", 429);
  const sent = await sendEmail(env, {
    to,
    subject: `${serviceLabelHe(serviceId) ?? "המכתב שלך"} — המכתב מוכן | על האספלט`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:640px"><p>שלום,</p><p>המכתב מצורף כקובץ Word, וגם מופיע כאן למטה. כדאי לקרוא אותו ולבדוק את הפרטים לפני החתימה והמסירה.</p><hr/><h2>${title}</h2>${clean}<hr/><p style="font-size:13px;color:#64748b">המכתב הופק לפי הפרטים שמילאתם. זהו כלי לשירות עצמי ואינו ייעוץ משפטי.</p></div>`,
    attachments: [wordAttachment("letter.doc", wordDocument(title, clean))],
  });
  if (!sent.ok) {
    await env.DB.prepare("DELETE FROM app_flags WHERE key = ?").bind(key).run().catch(() => null);
    return no("השליחה למייל נכשלה. אפשר להוריד את המכתב כאן, או לנסות שוב.", 502);
  }
  return Response.json({ ok: true, to: maskEmail(to) });
}

const wordAttachment = (filename: string, html: string) => ({ filename, content: base64FromBuffer(new TextEncoder().encode(html).buffer as ArrayBuffer) });

/** Documents that are ready the moment they are paid for: the page shows them, and they are emailed as well. */
async function emailInstantDocument(env: Env, sr: ServiceRequestRow): Promise<void> {
  let docHtml = "";
  try { docHtml = String(JSON.parse(sr.payload_json || "{}").docHtml ?? ""); } catch { }
  if (!docHtml || !sr.contact_email) {
    await notifyOpsRecipients(env, {
      subject: `שולם, והמסמך לא נשלח במייל — ${sr.contact_name ?? sr.id}`,
      html: `<div dir="rtl">הזמנה ${escapeHtml(sr.id)}: ${sr.contact_email ? "תוכן המסמך חסר" : "אין כתובת מייל"}. המסמך פתוח ללקוח בעמוד.</div>`,
    });
    return;
  }
  let token = await getPortalTokenForRequest(env.DB, sr.id);
  if (!token) {
    token = generateSecureToken();
    await insertSecureLink(env.DB, sr.id, token);
  }
  const name = SERVICE_DISPLAY_NAMES[serviceKeyFromType(sr.service_type)];
  const orderNo = await ensureOrderNo(env.DB, sr.id);
  await sendEmail(env, {
    to: sr.contact_email,
    subject: `המסמך שלך מוכן — ${name}${orderNo ? ` (הזמנה ${orderNo})` : ""} | על האספלט`,
    html: `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px"><p>שלום ${escapeHtml(sr.contact_name ?? "")},</p><p>המסמך מוכן, והוא מצורף למייל הזה כקובץ Word.</p>
      <p style="margin:20px 0"><a href="${PUBLIC_SITE_ORIGIN}${documentPathFor(sr.service_type, token)}" style="background:#1F5FBF;color:#ffffff;padding:12px 24px;border-radius:10px;text-decoration:none;font-weight:800">לפתיחת המסמך</a></p>
      <p>הקישור אישי. כדאי לקרוא את המסמך ולבדוק את הפרטים לפני השליחה.</p></div>`,
    attachments: [wordAttachment("document.doc", `\ufeff${docHtml}`)],
  });
}

async function activatePaidServiceRequest(
  env: Env,
  request: Request,
  serviceRequestId: string,
  channel: "paypal" | "test_bypass" | "free" | "bit" = "paypal",
  ctx?: ExecutionContext,
): Promise<void> {
  if (!env.DB) return;
  if (serviceRequestId.startsWith("lt_case_")) {
    return activatePaidLegalTechCaseWithNotices(env, request, serviceRequestId, channel);
  }
  const sr = await getServiceRequest(env.DB, serviceRequestId);
  if (!sr) return;

  if (sr.service_type === "cv_interview_pack" && sr.status !== "COMPLETED") {
    try {
      const p = JSON.parse(sr.payload_json || "{}") as Record<string, any>;
      const pack = buildInterviewPack({
        fullName: sr.contact_name || p.fullName,
        targetRole: p.targetRole || "",
        companyName: p.companyName || "",
        experienceSummary: p.experienceSummary || "",
        jobHighlights: p.jobHighlights || "",
      });
      const mail = renderInterviewPackEmailHtml({ contactName: sr.contact_name || "", pack });
      const sent = sr.contact_email
        ? await sendEmail(env, { to: sr.contact_email, subject: mail.subject, html: mail.html }).catch(() => null)
        : null;
      // Paid but not delivered: never marked as completed, and Oded is told (28.12.2026).
      if (!sent?.ok) throw new Error("the email with the pack was not sent");
      const nowIso = new Date().toISOString();
      await env.DB.prepare("UPDATE service_requests SET status = 'COMPLETED', delivered_at = ?, updated_at = ? WHERE id = ?")
        .bind(nowIso, nowIso, sr.id).run();
      await notifyOpsRecipients(env, {
        subject: `ערכת הכנה לראיון והפנייה למגייס — הופקה ונשלחה — ${sr.contact_name}`,
        html: `<div dir="rtl">הערכה עבור <strong>${escapeHtml(pack.roleLabel)}</strong> נשלחה אל ${escapeHtml(sr.contact_email)}.</div>`,
      }).catch(() => null);
    } catch (e) {
      console.error("[cv_interview_pack] auto-delivery failed", e);
      await notifyOpsRecipients(env, {
        subject: `שולם ולא נמסר: ערכת הכנה לראיון — ${sr.contact_name}`,
        html: `<div dir="rtl">הלקוח/ה ${escapeHtml(sr.contact_name || "")} (${escapeHtml(sr.contact_email || "")}) שילם/ה והערכה לא נשלחה. מספר בקשה: ${escapeHtml(sr.id)}. צריך לשלוח ידנית.</div>`,
      }).catch(() => null);
    }
    return;
  }

  try {
    const agent = await getMatchAgentByServiceRequestId(env.DB, serviceRequestId);
    if (agent && agent.status === "AWAITING_PAYMENT") {
      await activateMatchAgentProfile(env.DB, agent.id);
      await runMatchScoringForAgent(env, agent.id);
    }
  } catch (e) {
    console.error("[Match] activation on payment failed", e);
  }

  let specialNotice = false;
  try {
    const rightTiming = await getRightTimingByServiceRequestId(env.DB, serviceRequestId);
    if (rightTiming && rightTiming.status === "AWAITING_PAYMENT") {
      await markRightTimingPaid(env.DB, rightTiming.id);
      const freshRow = (await getRightTimingByServiceRequestId(env.DB, serviceRequestId)) || { ...rightTiming, status: "PAID" as const };
      // The every-minute cron writes the report. Work left to ctx.waitUntil is cut about 30 seconds after the response:
      // it died in the middle and kept the order locked. On Shabbat the cron rests, so there the old way stays.
      if (ctx && isShabbatInIsrael(new Date())) {
        ctx.waitUntil(autoDeliverRightTiming(env, new URL(request.url).origin, freshRow, request).catch((e) =>
          console.warn("[RightTiming] immediate auto-delivery failed (cron will retry)", e),
        ));
      }
      const adminUrl = new URL(`/admin/right-timing/${rightTiming.id}`, request.url).toString();
      const rightTimingPaidSubject = `תשלום התקבל - בצומת החלטות - ${rightTiming.customer_full_name}`;
      const rightTimingPaidResult = await notifyOpsRecipients(env, {
        subject: rightTimingPaidSubject,
        html: `<div dir="rtl" style="font-family: sans-serif;"><h2>תשלום אומת - בצומת החלטות</h2><p>${escapeHtml(rightTiming.customer_full_name)} שילם/ה והפקת הדוח הופעלה אוטומטית.</p><p><a href="${adminUrl}">פתיחת התיק</a></p></div>`,
      }, OPS_ALERT_RECIPIENTS);
      if (rightTimingPaidResult.ok) await applyServiceGmailLabel(env, "right_timing", rightTimingPaidSubject);
      specialNotice = true;
    }
  } catch (e) {
    console.error("[RightTiming] activation on payment failed", e);
  }

  const skipStatusFlip = sr.status === "PAID" || sr.status === "COMPLETED" || sr.status === "CLOSED" || sr.status === "IN_PROGRESS" || sr.status === "WAITING_FOR_CLIENT";
  if (!skipStatusFlip) {
    await updateServiceRequestStatus(env.DB, serviceRequestId, "PAID");
  }
  if (sr.service_type === "flight_compensation" || sr.service_type === "demand_letter_response") {
    // The document is available right after payment, so the order page can show it at once.
    await markServiceRequestDelivered(env.DB, serviceRequestId).catch((e) => console.warn(`[${sr.service_type}] mark delivered failed`, e));
  }
  // On weekdays the every-minute cron runs it: a run started here is cut 30 seconds after the response and then blocks the order for ten minutes.
  if ((sr.service_type === "cv_polish" || sr.service_type === "cv_executive") && isShabbatInIsrael(new Date())) {
    const jobTask = runDeferredAiJobs(env).catch((e) => console.warn("[cv_polish] immediate run failed (cron will retry)", e));
    if (ctx) ctx.waitUntil(jobTask);
    else await jobTask;
  }

  if (sr.status === "PAID" || sr.status === "COMPLETED" || sr.status === "CLOSED") {
    return;
  }

  await logEvent(env.DB, {
    requestId: serviceRequestId,
    serviceType: sr.service_type,
    eventType: "PAYMENT_COMPLETED",
    actorType: "system",
    metadata: { previousStatus: sr.status },
  });

  if (sr.service_type === "candidate_screening") {
    try {
      await dispatchScreeningInvitesAfterPayment(env, request, serviceRequestId);
    } catch (e) {
      console.error("[Screening] invite dispatch after payment failed", e);
    }
  }

  if (sr.status !== "PAID") {
    const origin = new URL(request.url).origin;
    const crmUrl = crmRequestUrl(origin, serviceRequestId);
    const files = await listCvFiles(env.DB, serviceRequestId);
    const fileLinks = files.map((f) => `${origin}/admin/files/${f.id}`);
    const serviceName = SERVICE_DISPLAY_NAMES[serviceKeyFromType(sr.service_type)];
    const alert = buildOpsPaymentAlertEmail({
      clientName: sr.contact_name,
      phone: sr.contact_phone,
      email: sr.contact_email,
      serviceName,
      amountLabel:
        channel === "test_bypass" ? "תשלום אומת (בדיקת מערכת)" : channel === "free" ? "הצטרפות חינם (תקופת השקה)" : channel === "bit" ? "תשלום ב-Bit (אושר ידנית)" : "תשלום אומת (כרטיס / PayPal)",
      transactionId: `${(await ensureOrderNo(env.DB, serviceRequestId)) ?? ""} · ${serviceRequestId}`,
      paymentChannel: channel === "test_bypass" ? "בדיקת מערכת" : channel === "free" ? "ללא תשלום (השקה)" : channel === "bit" ? "Bit (אושר ידנית על ידי עודד)" : "כרטיס אשראי או PayPal",
      fileLinks,
      crmUrl,
      quickApproveUrl:
        linkSigningKey(env) && isQuickApprovable(sr.service_type)
          ? new URL(await signQuickApprovePath(linkSigningKey(env), serviceRequestId), origin).toString()
          : undefined,
    });
    await notifyOpsRecipients(env, {
      subject: alert.subject,
      html: alert.html,
      replyTo: sr.contact_email || undefined,
    }, OPS_ALERT_RECIPIENTS);
    if (sr.contact_email) {
      const revision = channel === "free" ? undefined : await issueRevisionLink(env, request, serviceRequestId, "payment");
      const branded = buildBrandedCaseEmail({
        clientName: sr.contact_name,
        caseId: serviceRequestId,
        orderNo: await ensureOrderNo(env.DB, serviceRequestId),
        orderUrl: await orderPageUrl(env, serviceRequestId),
        serviceType: sr.service_type,
        phone: sr.contact_phone,
        revisionBlockHtml: revision?.html,
        paidNote:
          channel === "test_bypass"
            ? "התשלום אומת במסלול בדיקה. זה מכתב רשמי ממותג «על האספלט»."
            : channel === "free"
              ? "ההצטרפות ל-MATCH חינם בתקופת ההשקה. זה מכתב רשמי ממותג «על האספלט»."
              : "התשלום אומת. זה מכתב רשמי ממותג «על האספלט».",
      });
      await sendEmail(env, { to: sr.contact_email, subject: branded.subject, html: branded.html });
    }
    if (sr.service_type === "flight_compensation" || sr.service_type === "demand_letter_response") {
      await emailInstantDocument(env, sr).catch((e) => console.error("[instant-doc] email failed", sr.id, e));
    }
    await applyServiceGmailLabel(env, sr.service_type, alert.subject);
  }
}

/** Link into the order's 72h free-revision window (reuses an unexpired one) as email blocks, or undefined if D1 is unavailable. */
async function issueRevisionLink(
  env: Env,
  request: Request,
  serviceRequestId: string,
  openedBy: "payment" | "delivery",
  opts: { joinOnly?: boolean } = {},
): Promise<{ html: string; text: string } | undefined> {
  if (!env.DB) return undefined;
  try {
    const { token, expiresAt, closed } = await openRevisionWindow(env.DB, serviceRequestId, openedBy, Date.now(), opts);
    if (closed) return undefined;
    const url = revisionUrl(new URL(request.url).origin, token);
    const serviceType = (await getServiceRequest(env.DB, serviceRequestId))?.service_type;
    return { html: revisionEmailBlockHtml(url, expiresAt, serviceType), text: revisionEmailBlockText(url, serviceType) };
  } catch (e) {
    console.error("[revision-window] open failed", e);
    return undefined;
  }
}

async function loadRevisionContext(token: string, env: Env) {
  if (!env.DB) return null;
  const win = await resolveRevisionWindow(env.DB, token);
  if (!win) return null;
  const sr = await getServiceRequest(env.DB, win.service_request_id);
  if (!sr) return null;
  return { win, sr, serviceName: SERVICE_DISPLAY_NAMES[serviceKeyFromType(sr.service_type)] };
}

interface RevisionContext { win: RevisionWindowRow; sr: ServiceRequestRow; serviceName: string }

/** The download page's entry: the delivery token proves the customer; the order's current window is used. */
async function loadDocRevisionContext(docToken: string, env: Env): Promise<RevisionContext | null> {
  if (!env.DB || !/^[a-f0-9]{64}$/.test(docToken)) return null;
  const id = await resolveSecureLink(env.DB, docToken).catch(() => null);
  if (!id) return null;
  const sr = await getServiceRequest(env.DB, id);
  if (!sr || sr.service_type !== DOC_SERVICE_TYPE) return null;
  const win = await findRevisionWindowForRequest(env.DB, id);
  if (!win) return null;
  return { win, sr, serviceName: SERVICE_DISPLAY_NAMES[serviceKeyFromType(sr.service_type)] };
}

type RevisionMessages = { errorMessage?: string; successMessage?: string };

function revisionPageResponse(ctx: RevisionContext | null, token: string, action: string | undefined, messages: RevisionMessages): Response {
  if (!ctx) return new Response("קישור לא תקין.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  return new Response(
    renderRevisionPage({
      token,
      state: revisionWindowState(ctx.win),
      contactName: ctx.sr.contact_name,
      serviceName: ctx.serviceName,
      caseId: ctx.sr.id,
      expiresAt: ctx.win.expires_at,
      submissionsLeft: Math.max(0, MAX_REVISION_SUBMISSIONS - ctx.win.submission_count),
      action,
      ...messages,
    }),
    { headers: HTML_HEADERS },
  );
}

async function handleRevisionPage(token: string, env: Env, messages: RevisionMessages = {}): Promise<Response> {
  return revisionPageResponse(await loadRevisionContext(token, env), token, undefined, messages);
}

async function handleDocRevisionPage(docToken: string, env: Env, messages: RevisionMessages = {}): Promise<Response> {
  return revisionPageResponse(await loadDocRevisionContext(docToken, env), docToken, `/documents/view/${docToken}/revise`, messages);
}

async function handleRevisionSubmit(token: string, request: Request, env: Env): Promise<Response> {
  return submitRevision(request, env, () => loadRevisionContext(token, env), (m) => handleRevisionPage(token, env, m));
}

async function handleDocRevisionSubmit(docToken: string, request: Request, env: Env): Promise<Response> {
  return submitRevision(request, env, () => loadDocRevisionContext(docToken, env), (m) => handleDocRevisionPage(docToken, env, m));
}

/** One submit path for /revise/<token> and /documents/view/<token>/revise; `page` renders the form with a message. */
async function submitRevision(
  request: Request,
  env: Env,
  load: () => Promise<RevisionContext | null>,
  page: (messages: RevisionMessages) => Promise<Response>,
): Promise<Response> {
  const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
  if (isRateLimited(ip)) return page({ errorMessage: "יותר מדי ניסיונות. נסו שוב בעוד כמה דקות." });
  const ctx = await load();
  if (!ctx || !env.DB) return new Response("קישור לא תקין.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  if (revisionWindowState(ctx.win) !== "open") return page({});

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return page({ errorMessage: "הטופס לא נקלט. נסו שוב." });
  }
  const message = String(form.get("message") ?? "").trim().slice(0, 4000);
  if (!message) return page({ errorMessage: "כתבו מה לתקן או להוסיף." });

  let storageKey: string | null = null;
  let fileName: string | null = null;
  let upload: { buffer: ArrayBuffer; contentType: string } | null = null;
  const file = form.get("file");
  if (file && typeof file !== "string" && file.size > 0) {
    const buffer = await file.arrayBuffer();
    const check = inspectUpload({ filename: file.name, declaredType: file.type, bytes: new Uint8Array(buffer), maxBytes: REVISION_MAX_FILE_BYTES });
    if (check.decision === "REJECT") {
      return page({ errorMessage: "הקובץ לא התקבל. PDF, תמונה או Word עד 10MB." });
    }
    if (!env.EVIDENCE_FILES) {
      return page({ errorMessage: "העלאת קבצים לא זמינה כרגע. שלחו את העדכון בלי קובץ." });
    }
    storageKey = generateEvidenceStorageKey(file.name);
    fileName = check.normalizedFilename || file.name;
    upload = { buffer, contentType: file.type };
  }

  const sr = ctx.sr;
  // Articles and proofreading that were already delivered once are re-made by themselves (deferred job
  // "doc_revision"). Not with an uploaded file (the rewrite cannot use it) and not for agreements / letters:
  // those stay with Oded's one-tap link. A job still pending refuses the submission before any quota is used.
  // TODO: תוכן ממתין לאישור עודד (the "previous revision still in preparation" line)
  const busyMessage = "תיקון קודם עדיין בהכנה. נסו שוב בעוד כמה דקות.";
  let claim: Awaited<ReturnType<typeof claimDocRevision>> = null;
  if (sr.service_type === DOC_SERVICE_TYPE && !upload) {
    const latest = await getServiceRequest(env.DB, sr.id);
    let payload: Record<string, any> = {};
    try { payload = JSON.parse(latest?.payload_json || "{}"); } catch { }
    if (latest && canAutoRevise(payload) && (await wasDocumentDelivered(env.DB, sr.id, latest.payload_json))) {
      // Any pending job refuses the submission, whatever the status (also IN_PROGRESS while it is being sent).
      if (payload.aiJob) return page({ errorMessage: busyMessage });
      if (latest.status === "COMPLETED" || latest.status === "WAITING_FOR_CLIENT" || latest.status === "PAID") {
        claim = await claimDocRevision(env.DB, sr.id, message, new URL(request.url).origin);
        if (!claim) return page({ errorMessage: busyMessage });
      }
    }
  }
  const auto = !!claim;

  // Quota first: a closed or exhausted window never gets to write to R2.
  if (!(await recordRevisionSubmission(env.DB, ctx.win.id))) {
    if (claim) await rollbackDocRevision(env.DB, sr.id, sr.status, claim.previousNotes);
    return page({});
  }
  if (upload && storageKey && env.EVIDENCE_FILES) {
    await env.EVIDENCE_FILES.put(storageKey, upload.buffer, { httpMetadata: { contentType: upload.contentType } });
  }

  // Document-release services go back to PAID so the approve handlers (and the
  // one-tap link) can re-send the corrected version; CV-style flows use IN_PROGRESS.
  const reopenStatus = isQuickApprovable(sr.service_type) ? "PAID" : "IN_PROGRESS";
  const reopen = sr.status === "COMPLETED" || sr.status === "WAITING_FOR_CLIENT" || sr.status === "PAID";
  if (reopen && sr.status !== reopenStatus && !claim) await updateServiceRequestStatus(env.DB, sr.id, reopenStatus);
  await logEvent(env.DB, {
    requestId: sr.id,
    serviceType: sr.service_type,
    eventType: "FREE_REVISION_72H",
    actorType: "client",
    metadata: { from: sr.status, to: reopen ? reopenStatus : sr.status, message, storageKey, fileName, auto },
  });

  const crmUrl = crmRequestUrl(new URL(request.url).origin, sr.id);
  const subject = `תיקון בחינם (72 שעות) - ${sr.contact_name} - ${ctx.serviceName}`;
  const alert = await notifyOpsRecipients(env, {
    subject,
    html: `<div dir="rtl" style="font-family:sans-serif"><h2>הלקוח עדכן פרטים בחלון 72 השעות</h2>
      <p><strong>תיק:</strong> ${escapeHtml(sr.id)} · ${escapeHtml(ctx.serviceName)}</p>
      <p><strong>מה לתקן:</strong></p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>
      ${fileName ? `<p><strong>קובץ ראיה:</strong> ${escapeHtml(fileName)} (R2: ${escapeHtml(storageKey ?? "")})</p>` : ""}
      <p>${auto ? "התיקון רץ אוטומטית ויישלח ללקוח." : reopen ? `התיק חזר לסטטוס ${reopenStatus} וממתין לאישורך.` : "סטטוס התיק לא שונה."}</p>
      <p><a href="${crmUrl}">פתיחת התיק</a></p>
      ${!auto && linkSigningKey(env) && isQuickApprovable(sr.service_type)
        ? `<p><a href="${new URL(await signQuickApprovePath(linkSigningKey(env), sr.id), new URL(request.url).origin).toString()}" style="background:#1F5FBF;color:#ffffff;padding:10px 16px;border-radius:8px;text-decoration:none;font-weight:800;">[ אשר ושגר ללקוח בקליק אחד ]</a></p>`
        : ""
      }</div>`,
    replyTo: sr.contact_email || undefined,
  });
  if (alert.ok) await applyServiceGmailLabel(env, sr.service_type, subject);

  // TODO: תוכן ממתין לאישור עודד (the automatic-revision success line)
  return page({
    successMessage: auto
      ? "העדכון נקלט. הגרסה המתוקנת תיכתב מחדש ותישלח אליכם במייל בדקות הקרובות."
      : "העדכון נקלט. עודד יעבור עליו ויחזור אליכם עם הגרסה המתוקנת.",
  });
}

/**
 * Who issues the receipt of a verified payment. Card and Bit: Invoice4U already did, so nobody may issue a second one.
 * PayPal: Shelly, by hand. Oded is an exempt dealer (עוסק פטור): receipts only.
 */
async function receiptStatusOf(env: Env, order: Pick<PayPalOrderDetails, "id" | "captureId">): Promise<InvoiceNoticeStatus> {
  if (!env.DB || !order.captureId?.startsWith("I4U-")) return "manual";
  const row = await env.DB.prepare("SELECT note FROM clearing_orders WHERE id = ?").bind(order.id).first<{ note: string | null }>().catch(() => null);
  return (env as { I4U_DOCS?: string }).I4U_DOCS === "on" && row && !(row.note ?? "").includes("לא הופקה קבלה") ? "invoice4u" : "manual";
}

/**
 * Business rule (Oded, 27.11.2026): every successful real payment emails Shelly once so she can issue the
 * customer invoice. A claim row in app_flags makes it once per capture across confirm-capture, the PayPal
 * webhook, the /order/success return and Bit; a failed send releases the claim so the next path retries.
 * Test bypass and free joins are refused by shouldNotifyBookkeeper. Never throws into the payment path.
 */
async function notifyBookkeeperOfPayment(
  env: Env,
  args: {
    channel: PaymentNoticeChannel;
    orderRef: string;
    amount: string | number | null | undefined;
    currency: string | null | undefined;
    serviceName: string;
    captureId?: string | null;
    customerName?: string | null;
    customerEmail?: string | null;
    invoice: InvoiceNoticeStatus;
    caseRef?: string | null;
    note?: string | null;
  },
): Promise<boolean> {
  try {
    if (!shouldNotifyBookkeeper({ channel: args.channel, status: "COMPLETED", amount: args.amount, orderRef: args.orderRef })) return false;
    const key = bookkeeperNoticeKey(args.orderRef);
    let claimed = false;
    if (env.DB) {
      await env.DB.prepare("CREATE TABLE IF NOT EXISTS app_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
      const claim = await env.DB.prepare("INSERT OR IGNORE INTO app_flags (key, value, updated_at) VALUES (?, 'sent', ?)").bind(key, new Date().toISOString()).run();
      if (!claim.meta?.changes) return false;
      claimed = true;
    }
    const notice = buildBookkeeperPaymentNotice({ ...args, paidAt: new Date() });
    const result = await notifyOpsRecipients(env, { subject: notice.subject, html: notice.html }, OPS_PAYMENT_RECIPIENTS);
    if (!result.ok) {
      if (claimed && env.DB) await env.DB.prepare("DELETE FROM app_flags WHERE key = ?").bind(key).run().catch(() => null);
      console.error("[payment-notice] bookkeeper email failed", args.orderRef, result.error);
      return false;
    }
    return true;
  } catch (e) {
    console.error("[payment-notice] failed", e);
    return false;
  }
}

/** Re-sends a missed bookkeeper notice for a recent real capture (webhook redelivery). No-op when already sent. */
async function recoverBookkeeperNotice(env: Env, orderId: string): Promise<void> {
  if (!env.DB) return;
  try {
    const row = await env.DB
      .prepare("SELECT service_request_id, paypal_capture_id, status, amount, currency, item_name, raw_event_json, created_at FROM payments WHERE paypal_order_id = ?")
      .bind(orderId)
      .first<Record<string, any>>();
    if (!row || row.status !== "COMPLETED") return;
    const created = Date.parse(String(row.created_at ?? ""));
    if (!Number.isFinite(created) || Date.now() - created > 48 * 3600_000) return;
    let raw: Record<string, any> = {};
    try { raw = JSON.parse(String(row.raw_event_json ?? "{}")); } catch { raw = {}; }
    if (raw.kind === "test_bypass") return;
    const linked = row.service_request_id ? String(row.service_request_id) : null;
    const asOrder = { id: orderId, status: "COMPLETED", customId: raw.customId, payerName: raw.payerName, payerEmail: raw.payerEmail } as PayPalOrderDetails;
    const who = await paymentNoticeCustomer(env, asOrder, linked);
    await notifyBookkeeperOfPayment(env, {
      channel: "paypal",
      orderRef: orderId,
      amount: row.amount,
      currency: row.currency,
      serviceName: who.serviceName ?? (row.item_name ? String(row.item_name) : "שירות"),
      captureId: row.paypal_capture_id ? String(row.paypal_capture_id) : null,
      customerName: who.name,
      customerEmail: who.email,
      invoice: await receiptStatusOf(env, { id: orderId, captureId: row.paypal_capture_id ? String(row.paypal_capture_id) : undefined }),
      caseRef: linked,
    });
  } catch (e) {
    console.error("[payment-notice] recovery failed", e);
  }
}

/** Customer shown in the bookkeeper notice: the site's own request first, PayPal's payer second. */
async function paymentNoticeCustomer(
  env: Env,
  order: PayPalOrderDetails,
  linkedRequestId: string | null,
): Promise<{ name: string | null; email: string | null; serviceName: string | null }> {
  let sr: ServiceRequestRow | null = null;
  let ltName: string | null = null;
  let ltEmail: string | null = null;
  if (env.DB && linkedRequestId) {
    if (linkedRequestId.startsWith("lt_case_")) {
      const c = await env.DB.prepare("SELECT customer_name, customer_email FROM lt_cases WHERE id = ?").bind(linkedRequestId).first<Record<string, any>>().catch(() => null);
      ltName = c?.customer_name ? String(c.customer_name) : null;
      ltEmail = c?.customer_email ? String(c.customer_email) : null;
    } else {
      sr = await getServiceRequest(env.DB, linkedRequestId).catch(() => null);
    }
  }
  const serviceId = (order.customId ?? "").split(":")[0] ?? "";
  return {
    name: sr?.contact_name || ltName || order.payerName || null,
    email: sr?.contact_email || ltEmail || order.payerEmail || null,
    serviceName: (sr ? SERVICE_DISPLAY_NAMES[serviceKeyFromType(sr.service_type)] : null) ?? serviceLabelHe(serviceId) ?? null,
  };
}

/** Requests already authorized by a verified quick-approve signature (see quick-approve.ts). */
const preAuthorizedAdminRequests = new WeakSet<Request>();

async function loadQuickApprove(
  id: string,
  exp: string,
  sig: string,
  env: Env,
): Promise<{ error: string } | { sr: ServiceRequestRow }> {
  if (!env.DB || !linkSigningKey(env)) return { error: "אזור הניהול לא מוגדר." };
  const check = await verifyQuickApprove(linkSigningKey(env), id, exp, sig);
  if (check === "invalid") return { error: "קישור לא תקין." };
  if (check === "expired") return { error: "הקישור פג תוקף. אשר מתוך אזור הניהול." };
  const sr = await getServiceRequest(env.DB, id);
  if (!sr || !isQuickApprovable(sr.service_type)) return { error: "לא נמצא." };
  return { sr };
}

function quickApprovePage(title: string, body: string, status = 200): Response {
  return new Response(renderQuickApproveShell(title, body), { status, headers: HTML_HEADERS });
}

async function handleQuickApprovePage(id: string, exp: string, sig: string, request: Request, env: Env): Promise<Response> {
  const loaded = await loadQuickApprove(id, exp, sig, env);
  if ("error" in loaded) return quickApprovePage("אישור מהיר", `<div class="card"><h2>${escapeHtml(loaded.error)}</h2></div>`, 403);
  const sr = loaded.sr;
  const serviceName = SERVICE_DISPLAY_NAMES[serviceKeyFromType(sr.service_type)];
  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(sr.payload_json || "{}");
  } catch {
    payload = {};
  }
  const detailUrl = new URL(`/admin/requests/${sr.id}`, request.url).toString();
  const ready = sr.status === "PAID";
  const body = `<div class="card">
    <h2>${escapeHtml(serviceName)} · ${escapeHtml(sr.contact_name)}</h2>
    <p class="muted">תיק ${escapeHtml(sr.id)} · סטטוס ${escapeHtml(sr.status)}</p>
    ${formatScalarPayloadRows(payload)}
    <p><a href="${detailUrl}">לפתוח את התיק המלא (דורש כניסה)</a></p>
    ${ready
      ? `<form method="POST"><button type="submit" style="width:100%;padding:1rem;font-size:1.1rem;font-weight:800">אשר ושגר ללקוח</button></form>`
      : `<p><strong>${sr.status === "COMPLETED" ? "התוצר כבר נשלח ללקוח." : "אי אפשר לשגר לפני שהתשלום אומת."}</strong></p>`
    }
  </div>`;
  return quickApprovePage("אישור מהיר", body);
}

async function handleQuickApproveSubmit(id: string, exp: string, sig: string, request: Request, env: Env): Promise<Response> {
  const loaded = await loadQuickApprove(id, exp, sig, env);
  if ("error" in loaded) return quickApprovePage("אישור מהיר", `<div class="card"><h2>${escapeHtml(loaded.error)}</h2></div>`, 403);
  const sr = loaded.sr;
  preAuthorizedAdminRequests.add(request);
  let res: Response;
  switch (sr.service_type) {
    case "goready":
    case "employer_claim":
      res = await handleAdminGoReadyApprove(id, request, env);
      break;
    case "driver_shield":
      res = await handleAdminDriverShieldApprove(id, request, env);
      break;
    case "small_claim_filing":
      res = await handleAdminSmallClaimsApprove(id, request, env, "plaintiff");
      break;
    case "statement_of_defense":
      res = await handleAdminSmallClaimsApprove(id, request, env, "defendant");
      break;
    case "doc_document":
      res = await handleAdminDocumentApprove(id, request, env);
      break;
    default:
      res = await handleAdminLegalDemandApprove(id, request, env);
  }
  if (res.status >= 300 && res.status < 400) {
    await logEvent(env.DB, { requestId: id, serviceType: sr.service_type, eventType: "ADMIN_ACTION", actorType: "admin", metadata: { action: "quick_approve" } });
    return quickApprovePage("נשלח", `<div class="card"><h2>נשלח ללקוח ✓</h2><p>${escapeHtml(sr.contact_name)} קיבל/ה את התוצר במייל. התיק סומן COMPLETED.</p></div>`);
  }
  const reason = await res.text().catch(() => "");
  return quickApprovePage("לא נשלח", `<div class="card"><h2>לא נשלח</h2><p>${escapeHtml(reason.slice(0, 300))}</p></div>`, res.status);
}

/**
 * Candidate screening is ordered against a tax invoice (Net+30), not paid by
 * card. Confirming the order books the receivable (day 20/30/35 reminders),
 * asks bookkeeping for the invoice, and activates the case - candidate
 * invitations go out immediately, like a paid order.
 */

/** True when the request carries a paymentRef of a COMPLETED GoReady payment row. */
async function hasVerifiedGoReadyPayment(request: Request, env: Env): Promise<boolean> {
  if (!env.DB) return false;
  let ref = "";
  try {
    const body = (await request.json()) as { paymentRef?: unknown };
    ref = typeof body.paymentRef === "string" ? body.paymentRef.trim().slice(0, 120) : "";
  } catch {
    return false;
  }
  if (!ref) return false;
  const row = await env.DB
    .prepare(`SELECT status, item_name, raw_event_json FROM payments WHERE paypal_order_id = ?`)
    .bind(ref)
    .first<{ status: string; item_name: string | null; raw_event_json: string | null }>()
    .catch(() => null);
  if (!isGoReadyPaymentRow(row)) return false;
  // The report request carries no case id the payment could be bound to, so one verified payment can only be
  // redeemed a few times (5 per 30 days) instead of unlocking unlimited reports for anyone who learns the ref.
  const use = await checkRateLimit(env.DB, `goready-unlock:${ref}`, 5, 30 * 86400);
  return !use.limited;
}

/** Candidate screening's own expected total (payload), minus the order's coupon. */
function candidateScreeningExpectedIls(env: Env, sr: ServiceRequestRow, orderCoupon: string): number {
  let expected = 199;
  try {
    const payload = JSON.parse(sr.payload_json || "{}") as { expectedAmountIls?: string; candidateCount?: string };
    if (payload.expectedAmountIls) expected = Number(payload.expectedAmountIls);
    else if (payload.candidateCount) expected = 199 * Number(payload.candidateCount);
  } catch {
    expected = 199;
  }
  if (orderCoupon) {
    const discounted = calculateDiscount(expected, orderCoupon, parseCoupons(env.TEST_COUPONS));
    if (discounted.isValid) expected = discounted.finalAmount;
  }
  return expected;
}

/**
 * Shared gate for confirm-capture and the webhook (lib/payment-verify.ts):
 * the expected amount is re-derived server-side from the order's custom_id
 * (catalog / LAUNCH_TEST_PRICE_ILS × quantity − coupon, via quoteCheckout),
 * or from the screening request's own total.
 */
async function verifyOrderForActivation(
  env: Env,
  order: PayPalOrderDetails,
  linkedRequestId: string | null,
): Promise<{ verdict: PaymentVerdict; sr: ServiceRequestRow | null }> {
  const sr = env.DB && linkedRequestId && !linkedRequestId.startsWith("lt_case_") ? await getServiceRequest(env.DB, linkedRequestId) : null;
  const custom = parseCheckoutCustomId(order.customId);
  let expected: number | null = null;
  if (sr?.service_type === "candidate_screening") {
    expected = candidateScreeningExpectedIls(env, sr, custom?.coupon ?? "");
  } else if (custom) {
    // The order's own approved price (stored at create-order) first; today's catalog only for a
    // current-version order without a record; anything else → manual review (expected null).
    const stored = env.DB ? await getCheckoutQuote(env.DB, order.id).catch(() => null) : null;
    let currentTotal: number | null = null;
    if (!stored && custom.priceVersion === PRICE_LIST_VERSION) {
      const quote = await quoteCheckout(env, {
        serviceId: custom.serviceId,
        quantity: custom.quantity,
        region: custom.region,
        coupon: custom.coupon || undefined,
        category: custom.category,
      });
      currentTotal = "error" in quote ? null : quote.total;
    }
    const decided = expectedAmountForCapture({ custom, stored, linkedRequestId, currentQuoteTotal: currentTotal });
    if (decided.source === "review") console.warn("[PayPal] capture needs manual review:", decided.reason, order.id);
    expected = decided.expected;
  }
  // Documents: the exact product (article with/without image, proofreading) comes from the request.
  const requestType = sr?.service_type === DOC_SERVICE_TYPE
    ? await requiredPaymentTypeForRequest(env, linkedRequestId)
    : requestTypeForPayment(linkedRequestId, sr?.service_type ?? null);
  // Orders from before 19.11.2026 paid the shared doc_document id for every document kind.
  const legacyDoc = sr?.service_type === DOC_SERVICE_TYPE && custom && !custom.priceVersion && custom.serviceId === "doc_document";
  const verdict = verifyCapturedPayment({ order, requestType: legacyDoc ? "doc_document" : requestType, expectedAmountIls: expected });
  return { verdict, sr };
}

/** Captured but not activated: Oded must hear about it (manual activation or refund). */
async function alertPaymentMismatch(
  env: Env,
  request: Request,
  order: PayPalOrderDetails,
  linkedRequestId: string | null,
  sr: ServiceRequestRow | null,
  verdict: PaymentVerdict,
  source: "confirm-capture" | "webhook" | "order-return",
): Promise<void> {
  if (verdict.ok) return;
  console.error("[PayPal] capture not activated", source, verdict.reason, order.id, order.customId, linkedRequestId);
  const caseLink = linkedRequestId && !linkedRequestId.startsWith("lt_case_")
    ? `<p><a href="${escapeHtml(crmRequestUrl(new URL(request.url).origin, linkedRequestId))}">פתיחת התיק</a></p>`
    : "";
  if (sr?.service_type === "candidate_screening" && verdict.reason === "amount_mismatch") {
    await notifyOpsRecipients(env, {
      subject: `⚠️ תשלום סינון בסכום לא תואם — ${sr.contact_name}`,
      html: `<div dir="rtl" style="font-family:sans-serif"><p>PayPal גבה <strong>${escapeHtml(String(order.amount?.value ?? "?"))} ₪</strong>, והתיק מצפה ל-<strong>${verdict.expected} ₪</strong>. התיק לא הופעל אוטומטית — יש לבדוק ולהפעיל ידנית או להחזיר.</p><p>הזמנת PayPal: ${escapeHtml(order.id)}</p>${caseLink}</div>`,
    }, OPS_PAYMENT_RECIPIENTS).catch(() => null);
    return;
  }
  await notifyOpsRecipients(env, {
    subject: `⚠️ תשלום לא תואם להזמנה — לא הופעל${sr ? ` — ${sr.contact_name}` : ""}`,
    html: `<div dir="rtl" style="font-family:sans-serif">
      <p>${escapeHtml(paymentMismatchReasonHe(verdict.reason))} ${sr || linkedRequestId ? "התיק לא הופעל אוטומטית" : "לא הופעלה גישה"} — יש לבדוק ולהפעיל ידנית או להחזיר.</p>
      <p>נגבה: <strong>${escapeHtml(String(order.amount?.value ?? "?"))} ${escapeHtml(String(order.amount?.currencyCode ?? ""))}</strong> · צפוי: <strong>${verdict.expected ?? "?"} ₪</strong></p>
      <p>שירות בהזמנה (custom_id): ${escapeHtml(order.customId ?? "—")} · סוג התיק: ${escapeHtml(sr?.service_type ?? (linkedRequestId ?? "—"))}</p>
      <p>הזמנת PayPal: ${escapeHtml(order.id)} · מקור: ${source}</p>${caseLink}</div>`,
  }, OPS_PAYMENT_RECIPIENTS).catch(() => null);
}

/**
 * Redirect checkout return (/order/success?token=<order id>): capture the payment on the server,
 * record it, invoice it and email ops, and only then tell the buyer it went through. Before this,
 * the page only showed "paid" and nothing captured the order, so the money was never taken.
 */
async function handleOrderReturn(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const page = (title: string, body: string) =>
    new Response(renderQuickApproveShellBase(title, `<div class="max-w-xl mx-auto text-center space-y-4 py-8">${body}</div>`, "על האספלט — אישור תשלום"), {
      headers: HTML_HEADERS,
    });
  const failed = (why: string) =>
    page(
      "התשלום לא הושלם",
      `<div class="w-16 h-16 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">!</div>
       <h1 class="text-2xl font-black text-slate-900">התשלום לא הושלם</h1>
       <p class="text-slate-600 text-sm leading-relaxed">${why} לא חויבתם. אפשר לנסות שוב, או לכתוב לנו בטופס יצירת קשר ונסדר את זה.</p>
       <div class="pt-4"><a href="/contact/" class="inline-block bg-[#0A192F] text-white font-bold px-6 py-3 rounded-xl text-sm">טופס יצירת קשר &larr;</a></div>`,
    );

  const successPage = async (orderRef: string) => {
    const paid = env.DB
      ? await env.DB.prepare("SELECT sr.service_type AS t, p.paypal_capture_id AS c FROM payments p LEFT JOIN service_requests sr ON sr.id = p.service_request_id WHERE p.paypal_order_id = ?")
        .bind(orderRef).first<{ t: string | null; c: string | null }>().catch(() => null)
      : null;
    const promise = deliveryPromise(paid?.t ?? "");
    const from = paid?.c?.startsWith("I4U-") ? "אישור ההזמנה נשלח למייל שלך." : "אישור התשלום נשלח למייל שלך מ-PayPal.";
    return page(
      "תשלום הושלם בהצלחה",
      `<div class="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">✓</div>
     <h1 class="text-2xl font-black text-slate-900">התשלום התקבל בהצלחה!</h1>
     <p class="text-slate-600 text-sm leading-relaxed">${from} ${promise ?? "נחזור אליך בהקדם, ואפשר גם לכתוב לנו בטופס יצירת קשר."}</p>
     <p class="text-slate-500 text-xs">מספר אסמכתא: ${escapeHtml(orderRef)}</p>
     <div class="pt-4"><a href="/contact/" class="inline-block bg-[#0A192F] text-white font-bold px-6 py-3 rounded-xl text-sm">טופס יצירת קשר &larr;</a></div>`,
    );
  };

  const orderId = (new URL(request.url).searchParams.get("token") ?? "").trim();
  if (!/^[A-Z0-9]{8,40}$/.test(orderId)) return failed("לא נמצא תשלום לאישור.");
  // Idempotent: a refresh or a second visit to the same return link renders the success page and
  // touches nothing (no second capture call, no second payment record, invoice or ops email).
  if (env.DB) {
    const already = await findPaymentByOrderId(env.DB, orderId).catch(() => null);
    if (already?.status === "COMPLETED") return successPage(orderId);
  }
  const secret = (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET ?? "").trim();
  if (!env.PAYPAL_CLIENT_ID || !secret) return failed("מערכת התשלומים אינה זמינה כרגע.");

  let order: PayPalOrderDetails;
  try {
    order = await capturePayPalOrder(env, orderId);
  } catch (e) {
    console.error("[PayPal] return capture failed", orderId, e);
    await notifyOpsRecipients(env, {
      subject: `⚠️ לקוח חזר מ-PayPal והחיוב נכשל — ${orderId}`,
      html: `<div dir="rtl" style="font-family:sans-serif"><p>לקוח אישר תשלום ב-PayPal וחזר לאתר, אבל החיוב (capture) נכשל. הלקוח לא חויב וראה הודעה לפנות בוואטסאפ.</p><p>הזמנת PayPal: ${escapeHtml(orderId)}</p></div>`,
    }, OPS_PAYMENT_RECIPIENTS).catch(() => null);
    return failed("לא הצלחנו לאשר את התשלום מול PayPal.");
  }
  if (order.status !== "COMPLETED") return failed("PayPal לא אישר את התשלום.");

  // If this order is linked to a form request in checkout_quotes (e.g. clearing sweep or redirect return), activate it via confirm-capture.
  if (env.DB) {
    const linkedQuote = await getCheckoutQuote(env.DB, order.id).catch(() => null);
    if (linkedQuote?.requestId) {
      const confirmReq = new Request(new URL("/api/payments/confirm-capture", request.url), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId: order.id, serviceRequestId: linkedQuote.requestId }),
      });
      const confirmRes = await handleConfirmPayPalCapture(confirmReq, env, ctx);
      if (confirmRes.ok) return successPage(order.id);
    }
  }

  const existing = env.DB ? await findPaymentByOrderId(env.DB, order.id) : null;
  if (env.DB && existing?.status !== "COMPLETED") {
    const check = await verifyOrderForActivation(env, order, null);
    if (!check.verdict.ok) await alertPaymentMismatch(env, request, order, null, null, check.verdict, "order-return");
    const serviceId = (order.customId ?? "").split(":")[0] ?? "";
    const label = serviceLabelHe(serviceId) ?? serviceId ?? "שירות";
    await upsertPayment(
      env.DB,
      {
        id: crypto.randomUUID(),
        service_request_id: null,
        paypal_order_id: order.id,
        paypal_capture_id: order.captureId ?? null,
        status: "COMPLETED",
        amount: order.amount?.value ?? "unknown",
        currency: order.amount?.currencyCode ?? "unknown",
        item_name: label,
      },
      "order_return_capture",
      order,
    );
    const invoice = await receiptStatusOf(env, order);
    await notifyBookkeeperOfPayment(env, {
      channel: "paypal",
      orderRef: order.id,
      amount: order.amount?.value,
      currency: order.amount?.currencyCode,
      serviceName: label,
      captureId: order.captureId ?? null,
      customerName: order.payerName ?? null,
      customerEmail: order.payerEmail ?? null,
      invoice,
      note: `custom_id: ${order.customId ?? "—"}. הלקוח לא מילא טופס באתר: לחזור אליו לפי פרטי ה-PayPal.`,
    });
  }

  return successPage(order.id);
}

async function handleConfirmPayPalCapture(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  let body: { orderId?: string; serviceRequestId?: string; itemName?: string; region?: string; category?: string };
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Invalid request body" }, { status: 400 });
  }
  const orderId = typeof body.orderId === "string" ? body.orderId.trim() : "";
  if (!orderId) {
    return Response.json({ error: "Missing orderId" }, { status: 400 });
  }
  const secret = (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET ?? "").trim();
  if (!env.PAYPAL_CLIENT_ID || !secret) {
    return Response.json({ error: "Payment verification is not configured" }, { status: 503 });
  }

  let order;
  try {
    order = await fetchOrderDetails(env, orderId);
  } catch (err) {
    console.error("[PayPal] order lookup failed", err);
    return Response.json({ error: "Could not verify payment with PayPal" }, { status: 502 });
  }

  const verifiedCompleted = order.status === "COMPLETED";
  const requestedId = typeof body.serviceRequestId === "string" ? body.serviceRequestId.trim() : "";
  const existingPayment = env.DB ? await findPaymentByOrderId(env.DB, order.id) : null;
  const linkedRequestId = requestedId || existingPayment?.service_request_id || null;

  if (verifiedCompleted) {
    // Idempotent: a capture already handled must not re-run grants, emails or match payments,
    // and a paid order can never be replayed onto a second request.
    const replay = captureReplayState(existingPayment, linkedRequestId);
    if (replay === "bound_to_other_request") {
      console.error("[PayPal] order replayed onto another request", order.id, linkedRequestId, existingPayment?.service_request_id);
      return Response.json({ verified: false, error: "התשלום הזה כבר שויך להזמנה אחרת." }, { status: 400 });
    }
    if (replay === "already_processed") {
      const doneId = existingPayment?.service_request_id || null;
      let doneOrderNo: string | null = null;
      let doneOrderUrl: string | null = null;
      if (env.DB && doneId && !doneId.startsWith("lt_case_")) {
        doneOrderNo = await ensureOrderNo(env.DB, doneId).catch(() => null);
        doneOrderUrl = (await orderPageUrl(env, doneId).catch(() => undefined)) ?? null;
      }
      return Response.json({ verified: true, alreadyProcessed: true, databaseGrant: null, paymentRef: order.id, orderNo: doneOrderNo, orderUrl: doneOrderUrl });
    }

    // Bind the capture to what was bought: service (custom_id) and server-side amount.
    const check = await verifyOrderForActivation(env, order, linkedRequestId);
    if (!check.verdict.ok) {
      // The money is already captured - never let this fail silently.
      await alertPaymentMismatch(env, request, order, linkedRequestId, check.sr, check.verdict, "confirm-capture");
      const error =
        check.sr?.service_type === "candidate_screening"
          ? "סכום התשלום אינו תואם לתיק הסינון. קיבלנו התראה ונחזור אליכם."
          : "התשלום אינו תואם להזמנה. קיבלנו התראה ונחזור אליכם.";
      return Response.json({ verified: false, error }, { status: 400 });
    }
  }

  if (verifiedCompleted && linkedRequestId && env.DB) {
    try {
      await activatePaidServiceRequest(env, request, linkedRequestId, "paypal", ctx);
    } catch (e) {
      console.error("[PayPal] service activation failed", e);
    }
  }

  await upsertPayment(
    env.DB,
    {
      id: crypto.randomUUID(),
      service_request_id: linkedRequestId,
      paypal_order_id: order.id,
      paypal_capture_id: order.captureId ?? null,
      status: verifiedCompleted ? "COMPLETED" : "FAILED",
      amount: order.amount?.value ?? "unknown",
      currency: order.amount?.currencyCode ?? "unknown",
      item_name: typeof body.itemName === "string" ? body.itemName : null,
    },
    "order_capture_confirm",
    order,
  );
  if (verifiedCompleted) {
    const invoice = await receiptStatusOf(env, order);
    // Every real capture tells Shelly once (database access, legal-tech, GoReady, match and plain orders alike).
    const who = await paymentNoticeCustomer(env, order, linkedRequestId);
    await notifyBookkeeperOfPayment(env, {
      channel: "paypal",
      orderRef: order.id,
      amount: order.amount?.value,
      currency: order.amount?.currencyCode,
      serviceName: who.serviceName ?? (typeof body.itemName === "string" && body.itemName ? body.itemName.slice(0, 120) : "שירות"),
      captureId: order.captureId ?? null,
      customerName: who.name,
      customerEmail: who.email,
      invoice,
      caseRef: linkedRequestId,
    });
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  let databaseGrant: { region: string; expiresAt: string; accessDays: number } | null = null;
  if (verifiedCompleted && env.DB) {
    const fromCustom = (order.customId ?? "").split(":")[2] ?? "";
    const fromBody = typeof body.region === "string" ? body.region.trim() : "";
    const region = isDatabaseGrantRegion(fromCustom) ? fromCustom : fromBody;
    if ((order.customId ?? "").startsWith("database_access") && isDatabaseGrantRegion(region)) {
      // New orders: the categories come only from the server-built custom_id (comma list allowed).
      // Orders from before 19.11.2026 (no price version) keep the old single-category reading.
      const customParsed = parseCheckoutCustomId(order.customId);
      const fromOrder = customParsed?.priceVersion
        ? parseDatabaseCategories(customParsed.category, new Set(Object.keys(DATABASE_CATEGORY_TAGS)), true)
        : null;
      const category = fromOrder
        ? (fromOrder.ok ? fromOrder.categories.join(",") : "")
        : cleanCategoryId((order.customId ?? "").split(":")[4]) || cleanCategoryId(body.category);
      const grant = await createDatabaseAccessGrant(env.DB, { region, paypalOrderId: order.id, category: category || null });
      headers.set("Set-Cookie", databaseGrantCookieHeader(request.headers.get("Cookie"), grant.token));
      databaseGrant = { region: grant.region, expiresAt: grant.expiresAt, accessDays: 30 };
      await notifyOpsRecipients(env, {
        subject: `רכישת מאגר B2B — ${category ? `${categoryLabelHe(category)} · ` : ""}אזור ${region}`,
        html: `<div dir="rtl" style="font-family:sans-serif"><p>נרכשה גישת מאגר לאזור <strong>${escapeHtml(region)}</strong> (30 יום).</p><p>קטגוריה שנבחרה: <strong>${escapeHtml(category ? categoryLabelHe(category) : "לא צוינה")}</strong></p><p>מזהה הזמנת PayPal: ${escapeHtml(order.id)}</p><p>סכום: ${escapeHtml(String(order.amount?.value ?? ""))} ${escapeHtml(String(order.amount?.currencyCode ?? "ILS"))}</p></div>`,
      }).catch(() => null);
    }
  }

  if (verifiedCompleted && env.DB && linkedRequestId) {
    try {
      const sr = await getServiceRequest(env.DB, linkedRequestId);
      if (sr?.service_type === "match_candidate") {
        // The ledger row is kept; its own Shelly email is skipped because notifyBookkeeperOfPayment above
        // already sent the one notice for this capture (exactly once per payment).
        await recordMatchPlatformPayment(env.DB, async () => ({ ok: true }), {
          kind: "candidate_card",
          amountIls: Number(order.amount?.value) || CANDIDATE_FEE,
          serviceRequestId: linkedRequestId,
          paypalOrderId: order.id,
        });
      }
    } catch (e) {
      console.warn("[match-platform] payment overlay", e);
    }
  }

  // For the confirmation screen: the customer's order number and personal page.
  let orderNo: string | null = null;
  let orderUrl: string | null = null;
  if (verifiedCompleted && env.DB && linkedRequestId && !linkedRequestId.startsWith("lt_case_")) {
    orderNo = await ensureOrderNo(env.DB, linkedRequestId).catch(() => null);
    orderUrl = (await orderPageUrl(env, linkedRequestId).catch(() => undefined)) ?? null;
  }
  return new Response(JSON.stringify({ verified: verifiedCompleted, databaseGrant, paymentRef: verifiedCompleted ? order.id : null, orderNo, orderUrl }), { headers });
}

/** PayPal environment as the bypass gate sees it (see paymentBypassAllowed). Missing credentials give "unconfigured", which the gate refuses. */
async function payPalModeForBypass(env: Env): Promise<PayPalModeForBypass> {
  const secret = (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET ?? "").trim();
  const pinned = (env.PAYPAL_MODE ?? "").trim().toLowerCase();
  // Local e2e (no network to PayPal). paymentBypassAllowed still refuses every production host.
  if (env.E2E_LOCAL_PAYPAL_SANDBOX === "1" && pinned !== "live") return "sandbox";
  if (!env.PAYPAL_CLIENT_ID || !secret) return pinned === "live" ? "live" : "unconfigured";
  try {
    return await resolvePayPalMode(env);
  } catch (e) {
    console.error("[payment-test-bypass] PayPal mode unresolved", e);
    return "unknown";
  }
}

async function handlePaymentTestBypass(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const ip = clientIp(request);
  if ((await checkRateLimit(env.DB, `test-bypass:${ip}`, 8, 60, () => isBypassRateLimited(ip))).limited) {
    return Response.json({ verified: false, error: "יותר מדי ניסיונות. נסו שוב בעוד דקה." }, { status: 429 });
  }

  // Pre-flight environment check: never allow bypass if PayPal is live or cannot be verified as sandbox/test
  const bypassModeAllowed = paymentBypassAllowed(await payPalModeForBypass(env), request.url);
  if (!bypassModeAllowed) {
    console.warn("[payment-test-bypass] refused: PayPal is live or unverified");
    return Response.json({ verified: false, error: "עקיפת תשלום חסומה בסביבה פעילה." }, { status: 403 });
  }

  let body: { requestId?: unknown; code?: unknown; itemName?: unknown; region?: unknown; category?: unknown };
  try {
    body = await request.json();
  } catch {
    return Response.json({ verified: false, error: "בקשה לא תקינה." }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (code.length === 0 || code.length > 64) {
    return Response.json({ verified: false, error: "קוד לא תקין." }, { status: 400 });
  }

  const expected = expectedPaymentTestBypassCode(env);
  const freeCoupon = parseCoupons(env.TEST_COUPONS)[code] === 100;
  if (!freeCoupon && (!expected || !submittedCodeMatches(code, expected))) {
    return Response.json({ verified: false, error: "קוד לא אומת." }, { status: 403 });
  }

  const requestedId = typeof body.requestId === "string" ? body.requestId.trim() : "";
  if (requestedId && !isServiceRequestId(requestedId)) {
    return Response.json({ verified: false, error: "מזהה בקשה לא תקין." }, { status: 400 });
  }

  const itemName = typeof body.itemName === "string" ? body.itemName.slice(0, 200) : null;

  if (requestedId) {
    if (!env.DB) {
      return Response.json({ verified: false, error: "מסד הנתונים אינו מוגדר." }, { status: 503 });
    }
    let sr;
    try {
      sr = await getServiceRequest(env.DB, requestedId);
    } catch (e) {
      console.error("[payment-test-bypass] lookup failed");
      return Response.json({ verified: false, error: "לא ניתן לבדוק את הבקשה כרגע." }, { status: 503 });
    }
    if (!sr) {
      return Response.json({ verified: false, error: "לא נמצאה בקשה." }, { status: 404 });
    }
    try {
      await activatePaidServiceRequest(env, request, requestedId, "test_bypass", ctx);
    } catch (e) {
      console.error("[payment-test-bypass] activation failed");
      return Response.json({ verified: false, error: "הפעלת השירות נכשלה." }, { status: 500 });
    }
  }

  const bypassRef = `test-bypass-${crypto.randomUUID()}`;
  if (env.DB) {
    try {
      await upsertPayment(
        env.DB,
        {
          id: crypto.randomUUID(),
          service_request_id: requestedId || null,
          paypal_order_id: bypassRef,
          paypal_capture_id: null,
          status: "COMPLETED",
          amount: "0",
          currency: "ILS",
          item_name: itemName,
        },
        "test_bypass",
        { kind: "test_bypass" },
      );
    } catch (e) {
      console.error("[payment-test-bypass] payment row failed");
    }
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  let databaseGrant: { region: string; expiresAt: string; accessDays: number } | null = null;
  const bypassRegion = typeof body.region === "string" ? body.region.trim() : "";
  if (env.DB && isDatabaseGrantRegion(bypassRegion)) {
    try {
      const grant = await createDatabaseAccessGrant(env.DB, { region: bypassRegion, paypalOrderId: null, category: cleanCategoryId(body.category) || null });
      headers.set("Set-Cookie", databaseGrantCookieHeader(request.headers.get("Cookie"), grant.token));
      databaseGrant = { region: grant.region, expiresAt: grant.expiresAt, accessDays: 30 };
    } catch (e) {
      console.error("[payment-test-bypass] database grant failed");
    }
  }

  return new Response(JSON.stringify({ verified: true, databaseGrant, paymentRef: bypassRef }), { headers });
}

// Real PayPal webhook receiver. Verifies the request actually came from
// PayPal (via PayPal's own verify-webhook-signature API) before trusting
// anything in the body - previously there was no webhook handler at all,
// meaning a forged POST with a guessed payload shape could never have been
// distinguished from a real one anyway. Idempotent with the confirm-capture
// path above via upsertPayment.
/** The PayPal webhook id: the PAYPAL_WEBHOOK_ID secret if set, else the one the Worker registered itself. */
async function payPalWebhookId(env: Env): Promise<string | null> {
  if (env.PAYPAL_WEBHOOK_ID) return env.PAYPAL_WEBHOOK_ID;
  if (!env.DB) return null;
  const row = await env.DB.prepare("SELECT value FROM app_flags WHERE key = 'paypal_webhook_id'").first<{ value: string }>().catch(() => null);
  return row?.value && !row.value.startsWith("failed") ? row.value : null;
}

/**
 * Registers this site's webhook on the PayPal app once (no dashboard step for Oded) and stores its id.
 * A failure is retried an hour later, so the every-minute cron does not hammer PayPal.
 */
async function ensurePayPalWebhookRegistered(env: Env): Promise<void> {
  if (env.PAYPAL_WEBHOOK_ID || !env.DB || !env.PAYPAL_CLIENT_ID || !(env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET)) return;
  await env.DB.prepare("CREATE TABLE IF NOT EXISTS app_flags (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at TEXT NOT NULL)").run();
  const row = await env.DB.prepare("SELECT value, updated_at FROM app_flags WHERE key = 'paypal_webhook_id'").first<{ value: string; updated_at: string }>();
  if (row && (!row.value.startsWith("failed") || Date.now() - Date.parse(row.updated_at) < 3600_000)) return;
  const now = new Date().toISOString();
  try {
    const id = await ensurePayPalWebhook(env);
    await env.DB.prepare("INSERT OR REPLACE INTO app_flags (key, value, updated_at) VALUES ('paypal_webhook_id', ?, ?)").bind(id, now).run();
    console.log("[PayPal] webhook registered", id);
  } catch (e) {
    await env.DB.prepare("INSERT OR REPLACE INTO app_flags (key, value, updated_at) VALUES ('paypal_webhook_id', ?, ?)")
      .bind(`failed: ${e instanceof Error ? e.message.slice(0, 200) : String(e)}`, now).run();
    console.error("[PayPal] webhook registration failed", e);
  }
}

async function handlePayPalWebhook(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
  const secret = (env.PAYPAL_CLIENT_SECRET ?? env.PAYPAL_SECRET ?? "").trim();
  const webhookId = await payPalWebhookId(env);
  if (!webhookId || !env.PAYPAL_CLIENT_ID || !secret) {
    return Response.json({ error: "Webhook verification is not configured" }, { status: 503 });
  }

  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return Response.json({ error: "Invalid webhook body" }, { status: 400 });
  }

  let isValid: boolean;
  try {
    isValid = await verifyWebhookSignature({ ...env, PAYPAL_WEBHOOK_ID: webhookId }, {
      transmissionId: request.headers.get("PAYPAL-TRANSMISSION-ID"),
      transmissionTime: request.headers.get("PAYPAL-TRANSMISSION-TIME"),
      certUrl: request.headers.get("PAYPAL-CERT-URL"),
      authAlgo: request.headers.get("PAYPAL-AUTH-ALGO"),
      transmissionSig: request.headers.get("PAYPAL-TRANSMISSION-SIG"),
      webhookEventBody: rawBody,
    });
  } catch (err) {
    console.error("[PayPal] webhook signature verification failed", err);
    return Response.json({ error: "Signature verification failed" }, { status: 502 });
  }

  if (!isValid) {
    return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
  }

  const event = rawBody as { id?: string; event_type?: string; resource?: any };
  // Only a completed capture is money received. CHECKOUT.ORDER.APPROVED means the
  // buyer approved but nothing was captured yet - it must never mark COMPLETED or activate.
  if (event.event_type !== "PAYMENT.CAPTURE.COMPLETED") {
    return Response.json({ ignored: true });
  }

  const resource = event.resource ?? {};
  const orderId = resource.supplementary_data?.related_ids?.order_id ?? resource.id;
  if (!orderId) {
    return Response.json({ error: "Webhook event missing order id" }, { status: 400 });
  }

  const existingPayment = await findPaymentByOrderId(env.DB, orderId);
  // Idempotent: confirm-capture (or an earlier delivery of this event) already handled it.
  if (existingPayment?.status === "COMPLETED") {
    // Safety net: a capture recorded in the last 48h whose bookkeeper notice never went out (the first path
    // crashed or the email failed) is sent now; the once-per-capture claim keeps healthy captures silent.
    await recoverBookkeeperNotice(env, orderId);
    return Response.json({ received: true, duplicate: true });
  }
  const linkedRequestId = existingPayment?.service_request_id ?? null;

  let order: PayPalOrderDetails;
  try {
    order = await fetchOrderDetails(env, orderId);
  } catch (e) {
    // Non-2xx: PayPal redelivers the event later.
    console.error("[PayPal] webhook order lookup failed", e);
    return Response.json({ error: "Could not verify order with PayPal" }, { status: 502 });
  }

  // Same gate as confirm-capture: completed, ILS, service and amount match.
  const check = await verifyOrderForActivation(env, order, linkedRequestId);
  if (!check.verdict.ok) {
    await alertPaymentMismatch(env, request, order, linkedRequestId, check.sr, check.verdict, "webhook");
    // 2xx so PayPal does not redeliver into repeated alerts; Oded handles it from the alert.
    return Response.json({ received: true, verified: false });
  }

  await upsertPayment(
    env.DB,
    {
      id: crypto.randomUUID(),
      service_request_id: linkedRequestId,
      paypal_order_id: orderId,
      paypal_capture_id: order.captureId ?? resource.id ?? null,
      status: "COMPLETED",
      amount: order.amount?.value ?? "unknown",
      currency: order.amount?.currencyCode ?? "unknown",
      item_name: null,
    },
    "webhook",
    // Same shape confirm-capture stores (customId is read back, e.g. cvCustomPaidBilingual).
    { ...order, webhookEventId: event.id ?? null, webhookEventType: event.event_type },
  );

  const invoice = await receiptStatusOf(env, order);

  if (linkedRequestId) {
    try {
      await activatePaidServiceRequest(env, request, linkedRequestId, "paypal", ctx);
    } catch (e) {
      console.error("[PayPal] webhook activation failed", e);
    }
  }
  // Shelly hears about every real capture once, whichever path sees it first. When the site never heard of
  // the payment (the buyer closed the tab) the notice says so.
  const who = await paymentNoticeCustomer(env, order, linkedRequestId);
  await notifyBookkeeperOfPayment(env, {
    channel: "paypal",
    orderRef: order.id,
    amount: order.amount?.value,
    currency: order.amount?.currencyCode,
    serviceName: who.serviceName ?? order.customId ?? "שירות",
    captureId: order.captureId ?? resource.id ?? null,
    customerName: who.name,
    customerEmail: who.email,
    invoice,
    caseRef: linkedRequestId,
    note: linkedRequestId
      ? null
      : `PayPal דיווח על תשלום שהאתר לא קלט בזמן הקנייה (למשל הלקוח סגר את הדף). custom_id: ${order.customId ?? "—"}.`,
  });

  return Response.json({ received: true });
}

/**
 * Warns B2B database customers a few days before their territory locks.
 * Stamped per grant, so a grant is reminded once even though the cron runs
 * daily across the whole reminder window.
 */
async function runDatabaseExpiryReminderSweep(env: Env): Promise<void> {
  if (!env.DB) return;
  const now = Date.now();
  const rows = await listGrantsNeedingExpiryReminder(env.DB, now);
  const origin = "https://al-haasfalt.com";
  for (const row of rows) {
    const email = row.customer_email?.trim();
    if (!email) continue;
    const territory = DATABASE_TERRITORIES.find((t) => t.id === row.region);
    const mail = buildDatabaseExpiryReminder({
      territoryLabel: territory?.label ?? row.region,
      daysLeft: Math.max(1, daysLeft(row.expires_at, now)),
      expiresDateHe: formatDueDateHe(row.expires_at),
      renewUrl: new URL("/database/", origin).toString(),
      isEmployer: (row.billing_type ?? "agent_paypal") === "employer_net30",
    });
    await sendEmail(env, { to: email, subject: mail.subject, html: mail.html }).catch(() => null);
    await markGrantExpiryReminderSent(env.DB, row.id, now);
  }
}

async function runNet30ReminderSweep(env: Env): Promise<void> {
  if (!env.DB) return;
  const rows = await listOpenReceivables(env.DB);
  const now = Date.now();
  const origin = "https://al-haasfalt.com";
  for (const row of rows) {
    const kind = nextReceivableReminder(row, now);
    if (!kind) continue;
    const payUrl = new URL(row.pay_path || "/", origin).toString();
    const mail = buildEmployerReceivableReminder({
      kind,
      companyName: row.company_name,
      invoiceNo: row.invoice_no,
      dueDateHe: formatDueDateHe(row.due_at),
      amountIls: row.amount_ils,
      payUrl,
    });
    await sendEmail(env, { to: row.accounting_email, subject: mail.subject, html: mail.html }).catch(() => null);
    await notifyOpsRecipients(env, { subject: mail.subject, html: mail.html });
    if (kind === "lock_day35") {
      const locked = await lockDatabaseGrantsForServiceRequest(env.DB, row.service_request_id).catch(() => 0);
      await logEvent(env.DB, {
        requestId: row.service_request_id,
        serviceType: row.service_type,
        eventType: "NET30_ACCESS_LOCKED",
        actorType: "system",
        metadata: { invoiceNo: row.invoice_no, lockedDatabaseGrants: locked },
      }).catch(() => null);
      const ops = buildOverdueOpsAlert({
        companyName: row.company_name,
        invoiceNo: row.invoice_no,
        amountIls: row.amount_ils,
        crmUrl: crmRequestUrl(origin, row.service_request_id),
      });
      await notifyOpsRecipients(env, { subject: ops.subject, html: ops.html });
    }
    await markReceivableReminderSent(env.DB, row.id, kind);
  }
}

async function notifyCustomerAccountSignup(
  env: Env,
  request: Request,
  info: { userId: string; email: string; role: string; method: "password" | "google" },
): Promise<void> {
  const adminUrl = new URL("/admin?service=customer_account", request.url).toString();
  const methodLabel = info.method === "google" ? "Google" : "אימייל וסיסמה";
  const subject = "נרשם לקוח חדש";
  await notifyOpsRecipients(env, {
    subject,
    html: `<div dir="rtl" style="font-family:sans-serif"><p>נרשם לקוח חדש</p><p>${escapeHtml(info.email)}</p><p>${escapeHtml(methodLabel)}</p><p>אישר תנאי שימוש ומדיניות פרטיות</p><p><a href="${adminUrl}">/admin?service=customer_account</a></p></div>`,
    replyTo: info.email,
  });
  await applyServiceGmailLabel(env, CUSTOMER_ACCOUNT_SERVICE_TYPE, subject);
}

async function handleAdminFacebookPublish(request: Request, env: Env): Promise<Response> {
  const adminSecretHeader = request.headers.get("X-Admin-Secret") || "";
  const isSecretOk = isAcceptedAdminLoginSecret(adminSecretHeader, env.ADMIN_SECRET);
  if (!isSecretOk) {
    const denied = await requireAdmin(request, env);
    if (denied) return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const url = new URL(request.url);
    const body: any = request.method === "POST" ? await request.json().catch(() => ({})) : {};

    const action = (body?.action || url.searchParams.get("action") || "").toLowerCase();
    if (action === "scan-groups" || action === "scan") {
      if (!FB_GROUPS_ENABLED) return Response.json({ ok: false, error: "Facebook groups are turned off (page posts only)" }, { status: 409 });
      const scanResult = await scanAndDiscoverMarketingGroups(env);
      return Response.json({ ok: true, scanResult });
    }

    const slotParam = (body?.slot || url.searchParams.get("slot") || "").toLowerCase();
    const validSlots: MarketingSlot[] = ["morning", "noon", "evening"];
    const slot: MarketingSlot = validSlots.includes(slotParam as MarketingSlot)
      ? (slotParam as MarketingSlot)
      : (detectCurrentSlot() || "morning");

    const force = Boolean(body?.force || url.searchParams.has("force"));
    const dryRun = Boolean(body?.dryRun || url.searchParams.has("dryRun"));
    const templateIndex = typeof body?.templateIndex === "number"
      ? body.templateIndex
      : (url.searchParams.has("templateIndex") ? Number(url.searchParams.get("templateIndex")) : undefined);

    const assignedGroup = FB_GROUPS_ENABLED ? await getNextMarketingGroup(env?.DB, slot) : undefined;
    // Default: a random pool item, like the scheduled run. templateIndex picks an old fixed template.
    const pool = templateIndex === undefined ? await loadFbPool(env).catch(() => []) : [];
    // ?url=<pool item url> posts that exact article or service (paused topics stay out).
    const wantedUrl = String(body?.url || url.searchParams.get("url") || "").trim();
    const allowed = pool.filter((i) => !isPausedTopic(i));
    const item = wantedUrl ? allowed.find((i) => i.url === wantedUrl) : pickPoolItem(allowed, new Set(), null);
    if (wantedUrl && !item) return Response.json({ ok: false, error: "url is not in the content pool (or is a paused topic)" }, { status: 404 });
    const post = item ? generatePoolPost(slot, item, assignedGroup) : generateFacebookPost(slot, new Date(), templateIndex, assignedGroup);
    // A real manual post takes today's single slot, unless force is set.
    const { dateStr } = getIsraelTimeInfo();
    if (!dryRun && !force && !(await claimFacebookDay(env.DB, dateStr, new Date().toISOString()))) {
      return Response.json({ ok: false, error: `already posted today (${dateStr}); add force to post again` }, { status: 409 });
    }
    const result = await publishFacebookPost(env, post, { dryRun, force, renderImage: (p) => renderFbPostImage(env, p) });
    if (!dryRun && !force && (result.simulated || !result.ok)) await releaseFacebookDay(env.DB, dateStr);

    return Response.json({
      ok: true,
      result,
    });
  } catch (err: any) {
    console.error("[FacebookAgent] admin publish error", err);
    return Response.json({ error: err.message || "Failed to execute Facebook marketing publish" }, { status: 500 });
  }
}

const PERMANENT_ROUTER_REDIRECTS: Record<string, string> = {
  // Intent map (Oded, SEO 18.12.2026): the duplicate body-language article points to the main guide.
  "/blog/reading-body-language-field-sales": "/blog/body-language-field-sales-guide/",
  "/blog/reading-body-language-field-sales/": "/blog/body-language-field-sales-guide/",
  // Consolidated product-belief post (22.12.2026): old blog-post_67 -> expanded guide.
  "/blog/2024-11-29-blog-post_67": "/blog/believing-in-the-product-field-sales/",
  "/blog/2024-11-29-blog-post_67/": "/blog/believing-in-the-product-field-sales/",
  // Recruitment Pillar consolidation (22.12.2026): near-duplicate 2024 recruitment posts -> main pillar.
  "/blog/2024-11-18-blog-post_32": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-18-blog-post_32/": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-18-blog-post_55": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-18-blog-post_55/": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-15-blog-post_27": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-15-blog-post_27/": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-21-blog-post_37": "/blog/2024-11-13-blog-post_1/",
  "/blog/2024-11-21-blog-post_37/": "/blog/2024-11-13-blog-post_1/",
  // Stage 1.4 (21.12.2026): legacy 404 URLs -> 301
  // GSC 404 fixes (24.12.2026): old blog pagination & retired labor post -> direct 301
  "/blog/pension-and-study-fund-rights": "/services/labor/",
  "/blog/pension-and-study-fund-rights/": "/services/labor/",
  "/blog/12": "/blog/",
  "/blog/12/": "/blog/",
  "/blog/13": "/blog/",
  "/blog/13/": "/blog/",
  "/blog/14": "/blog/",
  "/blog/14/": "/blog/",
  "/blog/15": "/blog/",
  "/blog/15/": "/blog/",
  "/blog/16": "/blog/",
  "/blog/16/": "/blog/",
  "/lectures": "/services/lectures/",
  "/lectures/": "/services/lectures/",
  "/tools/commission": "/services/field-agent-calculator/",
  "/tools/commission/": "/services/field-agent-calculator/",
  "/blog/body-language-sales": "/blog/body-language-field-sales-guide/",
  "/blog/body-language-sales/": "/blog/body-language-field-sales-guide/",
  // Old small-claims alias: exact keys, with and without the slash (no wildcard). A real 301 instead of the
  // visible meta-refresh page that the static Astro.redirect in pages/services/small-claims.astro produces.
  "/services/small-claims": "/services/small-claim-filing/",
  "/services/small-claims/": "/services/small-claim-filing/",
  "/services/timing-analysis": "/services/right-timing/",
  "/services/timing-analysis/": "/services/right-timing/",
  "/services/contract-review": "/services/before-you-sign/",
  "/services/contract-review/": "/services/before-you-sign/",
  "/services/tviat-maavid": "/services/employer-claim/",
  "/services/tviat-maavid/": "/services/employer-claim/",
  "/services/contract-check": "/services/before-you-sign/",
  "/services/contract-check/": "/services/before-you-sign/",
  "/services/cv-executive": "/services/executive-resume/",
  "/services/cv-executive/": "/services/executive-resume/",
  "/services/cv-senior": "/services/executive-resume/",
  "/services/cv-senior/": "/services/executive-resume/",
  "/services/resume-builder": "/services/cv/",
  "/services/resume-builder/": "/services/cv/",
  "/services/cv-polish": "/services/cv/",
  "/services/cv-polish/": "/services/cv/",
  "/legal-ai": "/services/legal-tech/",
  "/legal-ai/": "/services/legal-tech/",
  "/cv-preview": "/services/cv/",
  "/cv-preview/": "/services/cv/",
  "/services/small-claims-claim": "/services/small-claim-filing/",
  "/services/small-claims-claim/": "/services/small-claim-filing/",
  "/ar": "/ar/services/",
  "/ar/": "/ar/services/",
  "/database": "/database/",
  "/sitemap.xml": "/sitemap-index.xml",
  // 17.12.2026: body-language article renamed (lecture wording removed from the title and URL). Old URL -> new, 301.
  "/blog/body-language-field-sales-lecture-guide": "/blog/body-language-field-sales-guide/",
  "/blog/body-language-field-sales-lecture-guide/": "/blog/body-language-field-sales-guide/",
  // Remaining static meta-refresh alias stubs: return a single-hop HTTP 301 before ASSETS.fetch
  // so Googlebot never sees a 308 -> 200 meta-refresh redirect chain (Google Search Console Redirect Error fix).
  "/b2b": "/services/",
  "/b2b/": "/services/",
  "/database/ceramics": "/database/ceramics_sanitary/",
  "/database/ceramics/": "/database/ceramics_sanitary/",
  "/database/cnc-machining": "/database/cnc_machining/",
  "/database/cnc-machining/": "/database/cnc_machining/",
  "/database/technical-supplies": "/database/work_tools/",
  "/database/technical-supplies/": "/database/work_tools/",
  "/refund": "/refund-policy/",
  "/refund/": "/refund-policy/",
  "/register": "/account/",
  "/register/": "/account/",
  "/services/goready": "/goready/",
  "/services/goready/": "/goready/",
  "/services/legal-tech/goready": "/goready/",
  "/services/legal-tech/goready/": "/goready/",
  "/services/candidate-assessment": "/services/",
  "/services/candidate-assessment/": "/services/",
  "/services/candidate-screening": "/services/",
  "/services/candidate-screening/": "/services/",
  "/services/circle": "/services/",
  "/services/circle/": "/services/",
  "/services/circles": "/services/",
  "/services/circles/": "/services/",
  "/services/consulting": "/services/",
  "/services/consulting/": "/services/",
  "/services/consumer/aviation": "/services/flight-compensation/",
  "/services/consumer/aviation/": "/services/flight-compensation/",
  "/services/contract-employee": "/services/contract-construction/?requestedBy=employee",
  "/services/contract-employee/": "/services/contract-construction/?requestedBy=employee",
  "/services/contract-employer": "/services/contract-construction/?requestedBy=employer",
  "/services/contract-employer/": "/services/contract-construction/?requestedBy=employer",
  "/services/course": "/blog/",
  "/services/course/": "/blog/",
  "/services/demand-letters": "/documents/letters/demand/",
  "/services/demand-letters/": "/documents/letters/demand/",
  "/services/driver-nomination": "/services/driver-shield/",
  "/services/driver-nomination/": "/services/driver-shield/",
  "/services/driver-report": "/services/driver-shield/",
  "/services/driver-report/": "/services/driver-shield/",
  "/services/employer-circles": "/services/",
  "/services/employer-circles/": "/services/",
  "/services/fine-transfer": "/services/driver-shield/",
  "/services/fine-transfer/": "/services/driver-shield/",
  "/services/labor/hearing-notice": "/documents/letters/hearing/",
  "/services/labor/hearing-notice/": "/documents/letters/hearing/",
  "/services/labor/terms-of-employment": "/documents/letters/conditions/",
  "/services/labor/terms-of-employment/": "/documents/letters/conditions/",
  "/services/labor-claim": "/services/employer-claim/",
  "/services/labor-claim/": "/services/employer-claim/",
  "/services/legal-tech/driver-shield": "/services/driver-shield/",
  "/services/legal-tech/driver-shield/": "/services/driver-shield/",
  "/services/onboarding": "/tools/onboarding-checklist/",
  "/services/onboarding/": "/tools/onboarding-checklist/",
  "/services/rent": "/services/deposit-recovery/",
  "/services/rent/": "/services/deposit-recovery/",
  "/services/report-transfer": "/services/driver-shield/",
  "/services/report-transfer/": "/services/driver-shield/",
  "/services/screening": "/services/",
  "/services/screening/": "/services/",
  "/services/traffic-report-conversion": "/services/driver-shield/",
  "/services/traffic-report-conversion/": "/services/driver-shield/",
  "/small-claims": "/services/small-claim-filing/",
  "/small-claims/": "/services/small-claim-filing/",
  "/trainings": "/blog/",
  "/trainings/": "/blog/",
  "/trainings/b2b-field-agents": "/blog/",
  "/trainings/b2b-field-agents/": "/blog/",
  "/trainings/ceramics": "/blog/",
  "/trainings/ceramics/": "/blog/",
};

function siteOrderDeps(env: Env): SiteOrdersDeps {
  return {
    send: async ({ to, subject, html }) => {
      const res =
        to === "oded"
          ? env.OPS_EMAIL?.trim()
            ? await sendEmail(env, { to: env.OPS_EMAIL.trim(), subject, html })
            : await notifyOpsRecipients(env, { subject, html })
          : await sendEmail(env, { to, subject, html });
      if (!res.ok) throw new Error(res.error || "email send failed");
      return res;
    },
  };
}

function clearingDeps(env: Env, ctx?: ExecutionContext): ClearingDeps {
  return {
    send: siteOrderDeps(env).send,
    next: (req) => worker.fetch(req, env, ctx),
  };
}

/** The Facebook and TikTok posting agents are switched off (Oded, 18.10.2026). Set to true to bring them back. */
const MARKETING_AGENTS_ENABLED: boolean = false;

const worker = {
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    // No agents on Shabbat (Oded's rule): every scheduled job waits for Sunday, Israel time.
    if (isShabbatInIsrael(new Date(event.scheduledTime))) return;
    if (event.cron === "* * * * *") {
      // Paid submissions waiting for their AI analysis (see runDeferredAiJobs).
      ctx.waitUntil(runDeferredAiJobs(env).catch((e) => console.error("[deferred-ai] run failed", e)));
      ctx.waitUntil(processGmailLabelQueue(env).catch((e) => console.error("[gmail-label] queue run failed", e)));
      ctx.waitUntil(runContactNotifyRetries(env).catch((e) => console.error("[contact] notify retry failed", e)));
      // Nothing is written on Shabbat, so for the first 20 minutes after it every waiting order would look late.
      if (env.DB && new Date(event.scheduledTime).getUTCMinutes() % 2 === 0 && !isShabbatInIsrael(new Date(event.scheduledTime - 20 * 60_000))) {
        ctx.waitUntil(alertUndelivered(env.DB, async (mail) => {
          const sent = await notifyOpsRecipients(env, mail);
          if (!sent?.ok) throw new Error("mail not sent");
        }, (t) => requestView(t, "PAID", null).service).catch((e) => console.error("[undelivered] check failed", e)));
      }
      if (new Date(event.scheduledTime).getUTCMinutes() % 10 === 5) ctx.waitUntil(runApprovalReminders(env).catch((e) => console.error("[approve-reminder] failed", e)));
      ctx.waitUntil(runPaidLegalTechDrafts(env).catch((e) => console.error("[legal-tech] draft run failed", e)));
      if (MARKETING_AGENTS_ENABLED) {
        ctx.waitUntil(
          runScheduledFacebookAgent(env, new Date(event.scheduledTime), (post) => renderFbPostImage(env, post), () => loadFbPool(env)).catch((e) =>
            console.error("[facebook-marketing] scheduled agent failed", e)
          )
        );
        ctx.waitUntil(maybeSendMakeSchemaTest(env).catch((e) => console.error("[facebook-make] schema test failed", e)));
      }
      ctx.waitUntil(ensurePayPalWebhookRegistered(env).catch((e) => console.error("[PayPal] webhook setup failed", e)));
      if (env.DB) {
        ctx.waitUntil(
          runClearingSweep(env as unknown as ClearingEnv, clearingDeps(env, ctx)).catch((e) =>
            console.warn("[clearing] sweep failed", e),
          ),
        );
      }
      return;
    }
    if (event.cron === "0 8 * * *") {
      ctx.waitUntil(runDailyHealthCheck(env).catch((e) => console.error("[health] daily check failed", e)));
      if (MARKETING_AGENTS_ENABLED) ctx.waitUntil(runDailyTikTokPack(env).catch((e) => console.error("[tiktok] daily pack failed", e)));
      ctx.waitUntil(runNet30ReminderSweep(env).catch((e) => console.error("[net30] reminder sweep failed", e)));
      ctx.waitUntil(runAccessEndingReminders(env).catch((e) => console.warn("[order-access] reminders", e)));
      if (env.DB && env.EVIDENCE_FILES) {
        ctx.waitUntil(
          runSiteOrdersDaily(env as unknown as SiteOrdersEnv, siteOrderDeps(env)).catch((e) =>
            console.warn("[site-orders] daily job failed", e),
          ),
        );
      }
      if (env.DB && linkSigningKey(env)) {
        ctx.waitUntil(
          runOrderFeedbackSweep(env.DB, {
            signingKey: linkSigningKey(env),
            baseUrl: "https://al-haasfalt.com",
            dryRun: env.FEEDBACK_EMAIL_LIVE !== "on",
            sendEmail: (args) => sendEmail(env, args),
          }).then((res) => {
            console.log("[order-feedback] daily sweep", JSON.stringify({ dryRun: res.dryRun, eligibleCount: res.eligibleCount, sentCount: res.sentCount }));
          }).catch((e) => console.warn("[order-feedback] daily sweep failed", e)),
        );
      }
      ctx.waitUntil(
        runDatabaseExpiryReminderSweep(env).catch((e) => {
          console.warn("[database-access] expiry reminders", e);
        }),
      );
      if (env.DB) {
        ctx.waitUntil(
          runMatchPlatformReminders(env.DB, (args) => sendEmail(env, args)).catch((e) => {
            console.warn("[match-platform] reminders", e);
          }),
        );
        // Daily knowledge refresh: stalest sources + missing law texts + core statute sections.
        ctx.waitUntil(
          (async () => {
            try {
              const sources = await syncSourceMirror(env.DB!, { limit: 12 });
              const laws = await prefetchCatalogLaws(env.DB!, 6);
              await ingestCanonicalLaws(env.DB!);
              console.log("[knowledge] daily refresh", JSON.stringify({ sources, laws }));
            } catch (e) {
              console.warn("[knowledge] daily refresh failed", e);
            }
            await pruneSourceFetchLog(env.DB!);
            // One alert email to the admin when mirrored sources have not loaded for N days.
            const staleDays = staleDaysFromEnv(env.SOURCE_STALE_DAYS);
            const stale = await findStaleSources(env.DB!, new Date(), staleDays);
            const mail = staleSourcesEmail(stale, staleDays);
            if (mail) await sendEmail(env, { to: TO_EMAIL, subject: mail.subject, html: mail.html });
          })().catch((e) => console.warn("[knowledge] daily refresh failed", e)),
        );
      }
      return;
    }
    if (event.cron === "30 8 * * *") {
      // Daily database agents in their own run: sharing the 08:00 run with the
      // knowledge refresh cut it off before the report (no report 20-22.10.2026).
      if (env.DB) ctx.waitUntil(runDailyDatabaseAgents(env).catch((e) => console.warn("[database-daily] run failed", e)));
      // Direct Make-free Meta Graph API publisher (FB Page + IG Business). Dormant unless META_DIRECT_LIVE === "on".
      if (env.META_DIRECT_LIVE === "on") {
        ctx.waitUntil(
          runMetaDirectPublish(env, { now: new Date(event.scheduledTime) }).catch((e) =>
            console.warn("[meta-direct] scheduled publish failed", e),
          ),
        );
      }
      return;
    }
    if (env.DB) {
      ctx.waitUntil(runWeeklyDatabaseAgent(env));
      if (FB_GROUPS_ENABLED) {
        ctx.waitUntil(
          scanAndDiscoverMarketingGroups(env).catch((e) => {
            console.warn("[marketing-groups] discovery failed", e);
          }),
        );
      }
      ctx.waitUntil(
        syncKolzchutMirror(env.DB).catch((e) => {
          console.warn("[kolzchut] mirror sync failed", e);
        }),
      );
      ctx.waitUntil(
        syncLawIndex(env.DB).catch((e) => {
          console.warn("[law-index] sync failed", e);
        }),
      );
      ctx.waitUntil(
        ingestCanonicalLaws(env.DB).catch((e) => {
          console.warn("[statutory-rag] scheduled sync failed", e);
        }),
      );
      ctx.waitUntil(runQuestionBankEnrichment(env.DB).catch((e) => console.error("[question-bank] enrichment failed", e)));
    }
    if (env.CV_FILES && env.DB) {
      ctx.waitUntil(cleanupExpiredTempFiles(env.CV_FILES, env.DB));
      ctx.waitUntil(runRetentionSweep(env).catch((e) => console.warn("[retention] sweep failed", e)));
    }
    if (env.DB) {
      ctx.waitUntil(runMatchNudges(env).catch((e) => console.error("[match-nudges] run failed", e)));
    }
  },

  async fetch(request: Request, env: Env, ctx?: ExecutionContext): Promise<Response> {
    const apexRedirect = wwwToApexRedirect(request);
    if (apexRedirect) return apexRedirect;

    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method;

    const permanentTarget = PERMANENT_ROUTER_REDIRECTS[path];
    if (permanentTarget) {
      const target = !MATCH_ENABLED && isMatchHref(permanentTarget) ? MATCH_FALLBACK_PATH : permanentTarget;
      const dest = new URL(target, request.url);
      // Keep the visitor's query string (e.g. ?track=, utm_*) unless the target sets its own.
      if (!dest.search && url.search) dest.search = url.search;
      return Response.redirect(dest.toString(), 301);
    }

    // MATCH is hidden until relaunch (src/lib/match-visibility.ts): its pages answer 301 to /services/.
    // Status/connect links already emailed to MATCH users keep working.
    if (!MATCH_ENABLED && isMatchHref(path) && !/^\/match\/(?:status|connect)\//.test(path)) {
      return Response.redirect(new URL(MATCH_FALLBACK_PATH, request.url).toString(), 301);
    }

    // AI engines read the mirrored source texts through getKnowledgeBrief(); load them (cached ~10 min).
    if (method === "POST" && path.startsWith("/api/")) await primeSourceMirror(env.DB);

    // ODEON removed from this release candidate: return 404 on /odeon* and /api/odeon/live-results.
    if (path === "/odeon" || path.startsWith("/odeon/") || path === "/api/odeon/live-results") {
      return new Response("Not found", { status: 404, headers: { "X-Robots-Tag": "noindex" } });
    }

    // Shared abuse gate (D1 limiter + text caps) for public forms, auth codes and unauthenticated AI/PDF routes.
    {
      const gate = classifyGate(path, method);
      if (gate) {
        const limited = await d1RateLimited(env, request, gate.route, gate.limits);
        if (limited) return limited;
        if (gate.maxField !== undefined || gate.fieldCaps) {
          const declared = Number(request.headers.get("content-length") || 0);
          if (declared > MAX_GATED_JSON_BYTES && /json/i.test(request.headers.get("content-type") || "")) {
            return Response.json({ ok: false, error: TEXT_TOO_LONG_MESSAGE }, { status: 413 });
          }
          if (/json/i.test(request.headers.get("content-type") || "")) {
            const parsed = await request.clone().json().catch(() => null);
            if (parsed && violatesTextCaps(gate, parsed)) {
              return Response.json({ ok: false, error: TEXT_TOO_LONG_MESSAGE }, { status: 413 });
            }
          }
        }
      }
    }

    // Website orders (business-website, stage 2): /api/site-orders* and /admin/site-orders*
    const siteOrderRes = await handleSiteOrders(request, env as unknown as SiteOrdersEnv, siteOrderDeps(env));
    if (siteOrderRes) return siteOrderRes;

    // Card & Bit clearing (stage 3): /api/clearing/* and /admin/clearing
    const clearingRes = await handleClearing(request, env as unknown as ClearingEnv, clearingDeps(env, ctx));
    if (clearingRes) return clearingRes;

    // Stage 4.5 (22.12.2026): Public health check — reports ok/missing/error per service without exposing any secret values.
    if ((path === "/api/health" || path === "/api/health/") && method === "GET") {
      let dbStatus: "ok" | "missing" | "error" = env.DB ? "ok" : "missing";
      if (env.DB) {
        try {
          await env.DB.prepare("SELECT 1 AS ok").first();
        } catch {
          dbStatus = "error";
        }
      }
      const services = {
        db: dbStatus,
        anthropic: Boolean(env.ANTHROPIC_API_KEY?.trim()) ? "ok" : "missing",
        paypal: Boolean(env.PAYPAL_CLIENT_ID?.trim() && (env.PAYPAL_CLIENT_SECRET?.trim() || env.PAYPAL_SECRET?.trim())) ? "ok" : "missing",
        resend: Boolean(env.RESEND_API_KEY?.trim()) ? "ok" : "missing",
        r2_cv: env.CV_FILES ? "ok" : "missing",
        r2_evidence: env.EVIDENCE_FILES ? "ok" : "missing",
        jobs_sheet: Boolean(env.JOBS_SHEET_CSV_URL?.trim()) ? "ok" : "missing",
        campaign_token: Boolean(env.CAMPAIGN_TOKEN?.trim()) ? "ok" : "missing",
      } as const;
      const ok = Object.values(services).every((v) => v === "ok");
      return Response.json(
        { ok, checkedAt: new Date().toISOString(), services },
        { status: ok ? 200 : 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } },
      );
    }

    // What each service's sources box may truthfully show.
    if (path === "/api/knowledge/sources" && method === "GET") {
      const service = parseServiceQuery(url.searchParams.get("service"));
      if (!env.DB || !service) return Response.json({ ok: false, sources: [] }, { status: 400 });
      const sources = await serviceSourceStatus(env.DB, service);
      return Response.json({ ok: true, service, sources }, { headers: { "Cache-Control": "public, max-age=300" } });
    }

    // Employer free job submission (/shetach/jobs/ -> POST /api/jobs/submit):
    // Saves as `pending` in D1 and sends a one-time HMAC-signed approval email to support@al-haasfalt.com.
    if ((path === "/api/jobs/submit" || path === "/api/jobs/submit/") && method === "POST") {
      if (!env.DB) {
        return Response.json({ ok: false, error: "מסד הנתונים אינו זמין כעת." }, { status: 503 });
      }
      let rawBody: Record<string, unknown> = {};
      try {
        rawBody = (await request.json()) as Record<string, unknown>;
      } catch {
        return Response.json({ ok: false, error: "בקשה לא תקינה." }, { status: 400 });
      }
      // Anti-spam: Honeypot + server-side validation + persistent D1 IP rate limit (max 3/hour per IP).
      const checked = validateEmployerJobInput(rawBody);
      if (!checked.ok) {
        return Response.json({ ok: false, error: checked.error }, { status: 400 });
      }
      const clientIp =
        request.headers.get("CF-Connecting-IP") ||
        request.headers.get("X-Forwarded-For")?.split(",")[0]?.trim() ||
        "unknown";
      const ipHash = await sha256Hex(`jobs:${clientIp}`);
      const rl = await checkEmployerJobRateLimit(env.DB, ipHash, 3);
      if (!rl.allowed) {
        return Response.json(
          { ok: false, error: "הגעתם למגבלת 3 שליחות בשעה מכתובת זו. נסו שוב מאוחר יותר." },
          { status: 429, headers: { "Retry-After": "3600", "Cache-Control": "no-store" } },
        );
      }
      const d = checked.data;
      const jobId = `emp-${crypto.randomUUID().slice(0, 12)}`;
      const nowIso = new Date().toISOString();
      await ensureEmployerJobsTable(env.DB);
      await env.DB.prepare(
        `INSERT INTO employer_jobs (id, company, role, region, sector, description, apply_contact, status, token_used, published_at, expires_at, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'pending', 0, '', '', ?)`,
      )
        .bind(jobId, d.company, d.role, d.region, d.sector, d.description, d.applyContact, nowIso)
        .run();

      const secret = env.ADMIN_API_KEY || env.RESEND_API_KEY || "al-haasfalt-employer-jobs-v1";
      const approveToken = await signEmployerJobToken(jobId, "approve", secret);
      const removeToken = await signEmployerJobToken(jobId, "remove", secret);
      const approveUrl = `https://al-haasfalt.com/api/jobs/approve?id=${encodeURIComponent(jobId)}&token=${encodeURIComponent(approveToken)}`;
      const removeUrl = `https://al-haasfalt.com/api/jobs/remove?id=${encodeURIComponent(jobId)}&token=${encodeURIComponent(removeToken)}`;
      const escH = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      const emailHtml = `<div dir="rtl" style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;color:#1b1d21;">
        <h2 style="color:#3F4A28;">משרה חדשה ממתינה לאישור — לוח משרות שטח</h2>
        <p><strong>חברה:</strong> ${escH(d.company)}</p>
        <p><strong>תפקיד:</strong> ${escH(d.role)}</p>
        <p><strong>אזור:</strong> ${escH(d.region)} · <strong>תחום:</strong> ${escH(d.sector)}</p>
        <p><strong>תיאור קצר:</strong> ${escH(d.description)}</p>
        <p><strong>קישור / מייל להגשה:</strong> ${escH(d.applyContact)}</p>
        <div style="margin:24px 0;display:flex;gap:12px;">
          <a href="${approveUrl}" style="display:inline-block;padding:12px 22px;background:#3F4A28;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">אישור ופרסום בלוח (30 יום)</a>
          <a href="${removeUrl}" style="display:inline-block;padding:12px 18px;background:#fff;color:#991b1b;border:2px solid #991b1b;text-decoration:none;border-radius:8px;font-weight:bold;margin-right:10px;">דחייה / מחיקה</a>
        </div>
        <p style="font-size:12px;color:#64748b;">מזהה משרה: ${escH(jobId)} · קישור חד-פעמי חתום.</p>
      </div>`;
      const emailRes = await sendEmail(env, {
        to: "support@al-haasfalt.com",
        subject: `אישור משרת שטח חדשה: ${d.role} — ${d.company}`,
        html: emailHtml,
      }).catch(() => null);
      return Response.json(
        {
          ok: true,
          id: jobId,
          status: "pending",
          emailSent: Boolean(emailRes?.ok),
          message: "המשרה התקבלה וממתינה לאישור קצר. לאחר אישור תופיע בלוח המשרות ל-30 יום.",
        },
        { headers: { "Cache-Control": "no-store" } },
      );
    }

    // One-time HMAC-signed approval link for employer jobs (GET /api/jobs/approve?id=...&token=...)
    if ((path === "/api/jobs/approve" || path === "/api/jobs/approve/") && method === "GET") {
      if (!env.DB) return new Response("DB unavailable", { status: 503 });
      const id = (url.searchParams.get("id") ?? "").trim();
      const token = (url.searchParams.get("token") ?? "").trim();
      const secret = env.ADMIN_API_KEY || env.RESEND_API_KEY || "al-haasfalt-employer-jobs-v1";
      const valid = await verifyEmployerJobToken(id, "approve", token, secret);
      if (!valid) {
        return new Response(`<html lang="he" dir="rtl"><body style="font-family:Arial;padding:32px;"><h2>קישור אישור לא תקין</h2></body></html>`, {
          status: 403,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      await ensureEmployerJobsTable(env.DB);
      const row = await env.DB.prepare("SELECT * FROM employer_jobs WHERE id = ?").bind(id).first<EmployerJobRow>();
      if (!row) {
        return new Response(`<html lang="he" dir="rtl"><body style="font-family:Arial;padding:32px;"><h2>המשרה לא נמצאה</h2></body></html>`, {
          status: 404,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      if (row.token_used && row.status === "approved") {
        return new Response(`<html lang="he" dir="rtl"><body style="font-family:Arial;padding:32px;"><h2>המשרה כבר אושרה ופורסמה</h2><p><a href="/shetach/jobs/">ללוח המשרות ←</a></p></body></html>`, {
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      const { publishedAt, expiresAt } = employerExpiryIso();
      await env.DB.prepare(
        "UPDATE employer_jobs SET status = 'approved', token_used = 1, published_at = ?, expires_at = ? WHERE id = ?",
      )
        .bind(publishedAt, expiresAt, id)
        .run();
      return new Response(
        `<html lang="he" dir="rtl"><body style="font-family:Arial;padding:32px;max-width:560px;margin:0 auto;">
          <h2 style="color:#3F4A28;">המשרה אושרה ופורסמה בלוח!</h2>
          <p><strong>${row.role}</strong> — ${row.company} (${row.region})</p>
          <p>תוקף הפרסום: 30 יום (עד ${expiresAt}).</p>
          <p><a href="/shetach/jobs/" style="display:inline-block;padding:10px 18px;background:#3F4A28;color:#fff;text-decoration:none;border-radius:8px;font-weight:bold;">לצפייה בלוח המשרות ←</a></p>
        </body></html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
      );
    }

    // Signed remove/reject link for employer jobs (GET /api/jobs/remove?id=...&token=...)
    if ((path === "/api/jobs/remove" || path === "/api/jobs/remove/") && method === "GET") {
      if (!env.DB) return new Response("DB unavailable", { status: 503 });
      const id = (url.searchParams.get("id") ?? "").trim();
      const token = (url.searchParams.get("token") ?? "").trim();
      const secret = env.ADMIN_API_KEY || env.RESEND_API_KEY || "al-haasfalt-employer-jobs-v1";
      const valid = await verifyEmployerJobToken(id, "remove", token, secret);
      if (!valid) {
        return new Response(`<html lang="he" dir="rtl"><body style="font-family:Arial;padding:32px;"><h2>קישור לא תקין</h2></body></html>`, {
          status: 403,
          headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" },
        });
      }
      await ensureEmployerJobsTable(env.DB);
      await env.DB.prepare("UPDATE employer_jobs SET status = 'deleted', token_used = 1 WHERE id = ?").bind(id).run();
      return new Response(
        `<html lang="he" dir="rtl"><body style="font-family:Arial;padding:32px;"><h2>המשרה הוסרה מהלוח</h2><p><a href="/shetach/jobs/">חזרה ללוח המשרות ←</a></p></body></html>`,
        { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
      );
    }

    // Field-sales jobs board (/shetach/jobs/): reads published CSV from secret JOBS_SHEET_CSV_URL,
    // follows 302 redirects to googleusercontent.com, filters expired / non-drushim rows, caches 3h,
    // and merges approved employer-submitted jobs from D1.
    if ((path === "/api/jobs" || path === "/api/jobs/") && method === "GET") {
      const sheetUrl = (env.JOBS_SHEET_CSV_URL ?? "").trim();
      if (!sheetUrl) {
        return Response.json(
          { ok: false, error: "unavailable", jobs: [] },
          { status: 503, headers: { "Cache-Control": "no-store" } },
        );
      }
      type DefaultCache = { match(req: Request): Promise<Response | undefined>; put(req: Request, res: Response): Promise<void> };
      const cache = typeof caches !== "undefined" ? (caches as unknown as { default?: DefaultCache }).default ?? null : null;
      const cacheKey = new Request("https://al-haasfalt.com/api/jobs?v=2", { method: "GET" });
      let listPayload: { ok: true; count: number; jobs: BoardJob[]; updated_at: string; latest_published_at: string } | null = null;

      if (cache) {
        try {
          const cached = await cache.match(cacheKey);
          if (cached && cached.ok) {
            listPayload = (await cached.json()) as { ok: true; count: number; jobs: BoardJob[]; updated_at: string; latest_published_at: string };
          }
        } catch {}
      }

      if (!listPayload) {
        try {
          const res = await fetch(sheetUrl, {
            method: "GET",
            redirect: "follow",
            headers: { Accept: "text/csv,text/plain,*/*" },
          });
          if (!res.ok) {
            return Response.json(
              { ok: false, error: "upstream_error", jobs: [] },
              { status: 503, headers: { "Cache-Control": "no-store" } },
            );
          }
          const jobs = parseJobsCsv(await res.text());
          const latest_published_at = jobs.reduce((max, j) => (j.published_at > max ? j.published_at : max), "");
          listPayload = { ok: true, count: jobs.length, jobs, updated_at: new Date().toISOString(), latest_published_at };
          if (cache) {
            const toCache = new Response(JSON.stringify(listPayload), {
              headers: {
                "Content-Type": "application/json; charset=utf-8",
                "Cache-Control": "public, max-age=3600",
              },
            });
            ctx?.waitUntil?.(cache.put(cacheKey, toCache));
          }
        } catch {
          return Response.json(
            { ok: false, error: "fetch_failed", jobs: [] },
            { status: 503, headers: { "Cache-Control": "no-store" } },
          );
        }
      }

      const employerJobs = env.DB ? await listApprovedEmployerJobs(env.DB) : [];
      const mergedJobs = [...employerJobs, ...listPayload.jobs].sort((a, b) =>
        (b.published_at || "").localeCompare(a.published_at || ""),
      );
      const mergedLatest = mergedJobs.reduce((max, j) => (j.published_at > max ? j.published_at : max), listPayload.latest_published_at);
      const finalPayload = {
        ...listPayload,
        count: mergedJobs.length,
        jobs: mergedJobs,
        latest_published_at: mergedLatest,
      };

      const id = (url.searchParams.get("id") ?? "").trim();
      if (id) {
        const job = mergedJobs.find((j) => j.id === id) ?? null;
        return Response.json(
          { ok: Boolean(job), job, count: finalPayload.count, jobs: mergedJobs, updated_at: finalPayload.updated_at },
          { headers: { "Cache-Control": "public, max-age=60" } },
        );
      }

      return Response.json(finalPayload, {
        headers: { "Cache-Control": "public, max-age=60" },
      });
    }

    // Make.com social feeds:
    // - ?kind=lecture|service|article -> D1-backed non-repeating 3x/day Facebook + Instagram feed (skips Shabbat).
    // - default (no kind) -> legacy 14-slot Make queue.
    if ((path === "/api/social/next" || path === "/api/social/facebook-next") && method === "GET") {
      const providedKey = url.searchParams.get("key") || request.headers.get("x-campaign-token");
      const auth = isAuthorizedFacebookNextKey(
        providedKey,
        env.SOCIAL_NEXT_SECRET,
        env.FACEBOOK_NEXT_SECRET,
        env.CAMPAIGN_TOKEN,
      );
      if (!auth.ok) {
        return Response.json(
          { error: auth.error },
          {
            status: auth.status,
            headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
          },
        );
      }
      if (!env.DB) {
        return Response.json(
          { error: "D1 database binding is unavailable." },
          { status: 503, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
        );
      }
      const dryRun = url.searchParams.get("dry") === "1";
      const kindParam = (url.searchParams.get("kind") || "").trim().toLowerCase();
      if (kindParam === "lecture" || kindParam === "service" || kindParam === "article") {
        const pool = await loadSocialPool(env);
        const payload = await consumeSocialPost({
          db: env.DB,
          pool,
          kind: kindParam as SocialFeedKind,
          isShabbat: isShabbatInIsrael(),
          dryRun,
          ignoreShabbat: url.searchParams.get("ignore_shabbat") === "1",
        });
        return Response.json(payload, {
          status: 200,
          headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
        });
      }
      const payload = await consumeNextFacebookPost(env.DB, { dryRun });
      return Response.json(payload, {
        status: 200,
        headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
      });
    }

    // Legal refresh agent (every 4 days via GitHub Actions, or on demand):
    // every mirrored source, every law text older than 4 days, the statute
    // sections, then a summary email to Oded.
    if (path === "/api/admin/legal/refresh" && method === "POST") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      const startedAt = new Date().toISOString();
      const sources = await syncSourceMirror(env.DB, { limit: 200 }).catch((e) => ({ attempted: 0, loaded: 0, failed: [{ url: "-", error: String(e) }] }));
      const laws = await prefetchCatalogLaws(env.DB, Math.min(120, Number(url.searchParams.get("laws")) || 80)).catch((e) => ({ held: 0, catalog: 0, fetched: [], failed: [String(e)] }));
      const chunks = await ingestCanonicalLaws(env.DB).catch((e) => ({ error: String(e) }));
      await primeSourceMirror(env.DB, true);
      const verdicts = await env.DB.prepare("SELECT COUNT(*) AS n FROM case_law").first<{ n: number }>().catch(() => null);
      const mirror = await env.DB.prepare("SELECT SUM(ok) AS ok, COUNT(*) AS n FROM knowledge_source_mirror").first<{ ok: number; n: number }>().catch(() => null);
      const html = `<div dir="rtl" style="font-family:Arial,sans-serif">
        <h2>סוכן עדכון המאגר המשפטי — סיכום ריצה</h2>
        <p>התחלה: ${escapeHtml(startedAt)}</p>
        <ul>
          <li>מקורות שנבדקו בריצה: ${sources.attempted}, נטענו בהצלחה: ${sources.loaded}, נכשלו: ${sources.failed.length}</li>
          <li>סה״כ מקורות טעונים במערכת: ${Number(mirror?.ok ?? 0)} מתוך ${Number(mirror?.n ?? 0)}</li>
          <li>נוסחי חוק במאגר: ${laws.held} · עודכנו בריצה: ${laws.fetched.length}${laws.failed.length ? ` · נכשלו: ${laws.failed.length}` : ""}</li>
          <li>פסקי דין במאגר: ${Number(verdicts?.n ?? 0)}</li>
        </ul>
        ${sources.failed.length ? `<p><strong>מקורות שלא נטענו:</strong></p><ul>${sources.failed.slice(0, 15).map((f) => `<li>${escapeHtml(f.url)} — ${escapeHtml(f.error)}</li>`).join("")}</ul>` : ""}
      </div>`;
      await sendEmail(env, { to: TO_EMAIL, subject: "עדכון המאגר המשפטי הושלם | על האספלט", html }).catch(() => null);
      return Response.json({ ok: true, sources, laws, statutoryChunks: chunks, verdicts: Number(verdicts?.n ?? 0) });
    }

    // GitHub relay for sources that refuse Cloudflare's network (gov.il,
    // Wikimedia): the runner asks which sources failed, fetches them itself
    // with the same extraction code, and posts the text back.
    // Early deletion on request (privacy policy, section 6). Dry run unless {"confirm": true}.
    // Keeps payments, invoices and consent records; a paid case keeps name/contact as the financial record.
    if (path === "/api/admin/privacy/purge-case" && method === "POST") {
      const headerOk = secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"));
      if (!headerOk && !(env.DB && (await isAdminAuthorized(env.DB, request)))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      const body: any = await request.json().catch(() => null);
      const id = typeof body?.id === "string" ? body.id.trim().slice(0, 80) : "";
      if (!id) return Response.json({ error: "id required" }, { status: 400 });
      if (body?.confirm !== true) {
        const plan = await planCasePurge(env.DB, id);
        return Response.json({ ok: true, dryRun: true, found: plan.found, alreadyPurged: plan.alreadyPurged, files: plan.fileKeys.length, paid: plan.paid, clearsContact: plan.clearsContact });
      }
      // Deleting through this tool waits for Oded's decision (PENDING_APPROVAL.earlyDeletionTool).
      if (!PENDING_APPROVAL.earlyDeletionTool) {
        return Response.json({ ok: false, error: "early_deletion_disabled_pending_approval" }, { status: 403 });
      }
      const res = await purgeCase(env.DB, [env.CV_FILES, env.EVIDENCE_FILES], id, "request");
      if (res.purged) {
        await env.DB.prepare(
          `INSERT INTO audit_logs (user_email, action_type, entity_type, entity_id, description, ip_address) VALUES ('ADMIN', 'PRIVACY_PURGE', 'service_request', ?, ?, NULL)`,
        ).bind(id, `files=${res.fileKeys.length}; pending=${res.pendingKeys.length}; contactCleared=${res.clearsContact}`).run().catch(() => null);
      }
      return Response.json({ ok: res.purged, dryRun: false, found: res.found, alreadyPurged: res.alreadyPurged, conflict: res.conflict, storageUnavailable: res.storageUnavailable, files: res.fileKeys.length, pending: res.pendingKeys.length, clearsContact: res.clearsContact });
    }

    if (path === "/api/admin/sources/failing" && method === "GET") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      return Response.json({ ok: true, sources: await listFailingSources(env.DB) });
    }

    if (path === "/api/admin/sources/relay" && method === "POST") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      const body: any = await request.json().catch(() => null);
      if (!Array.isArray(body?.items)) return Response.json({ error: "items[] required" }, { status: 400 });
      const summary = await relayMirrorText(env.DB, body.items);
      await primeSourceMirror(env.DB, true);
      return Response.json({ ok: true, ...summary });
    }

    if (path === "/api/admin/sources/sync" && method === "POST") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      const limit = Math.min(60, Math.max(1, Number(url.searchParams.get("limit")) || 20));
      const summary = await syncSourceMirror(env.DB, { limit });
      const laws = await prefetchCatalogLaws(env.DB, Number(url.searchParams.get("laws")) || 8);
      const chunks = await ingestCanonicalLaws(env.DB).catch((e) => ({ error: String(e) }));
      await primeSourceMirror(env.DB, true);
      return Response.json({ ok: true, sources: summary, laws, statutoryChunks: chunks });
    }

    const fbImage = path.match(/^\/api\/marketing\/fb-image\/([a-z0-9-]+)\.png$/);
    if (fbImage && method === "GET") {
      if (!isFbImageKey(fbImage[1]) || !env.CV_FILES) return new Response("Not found", { status: 404 });
      const obj = await env.CV_FILES.get(`${FB_IMAGE_PREFIX}${fbImage[1]}.png`);
      if (!obj) return new Response("Not found", { status: 404 });
      return new Response(obj.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=604800, immutable" } });
    }
    const ttImage = path.match(/^\/api\/marketing\/tt-image\/([a-z0-9-]+)\.png$/);
    if (ttImage && method === "GET") {
      if (!isTtImageKey(ttImage[1]) || !env.CV_FILES) return new Response("Not found", { status: 404 });
      const obj = await env.CV_FILES.get(`${TT_IMAGE_PREFIX}${ttImage[1]}.png`);
      if (!obj) return new Response("Not found", { status: 404 });
      return new Response(obj.body, { headers: { "Content-Type": "image/png", "Cache-Control": "public, max-age=604800, immutable", "X-Robots-Tag": "noindex" } });
    }
    if ((path === "/admin/tiktok" || path === "/admin/tiktok/") && (method === "GET" || method === "POST")) {
      return MARKETING_AGENTS_ENABLED ? handleAdminTikTok(request, env) : new Response("סוכן הטיקטוק מושבת.", { status: 410, headers: HTML_HEADERS });
    }
    if (path === "/api/admin/facebook-publish" && (method === "POST" || method === "GET")) {
      return MARKETING_AGENTS_ENABLED ? handleAdminFacebookPublish(request, env) : Response.json({ error: "סוכן הפייסבוק מושבת." }, { status: 410 });
    }
    if (path === "/api/admin/meta-direct/preview" && method === "GET") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      return Response.json({ ok: true, ...(await previewNextMetaPost(env)) });
    }
    if (path === "/api/admin/meta-direct/run" && method === "POST") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      const body = (await request.json().catch(() => ({}))) as { forceWindow?: boolean };
      const result = await runMetaDirectPublish(env, { forceWindow: Boolean(body?.forceWindow) });
      return Response.json(result, { status: result.ok ? 200 : 409 });
    }

    // Customer document pages: add the print/PDF + Word bar, or serve ?format=word.
    if (method === "GET" && DELIVERY_DOC_PATH.test(path) && !url.searchParams.has(RAW_DOC_PARAM)) {
      // Documents stay open 30 days after delivery (personal-area rule).
      let docRequestId: string | null = null;
      let orderedLang: DocumentLanguage = "he";
      let keepNames: string[] = [];
      if (env.DB) {
        docRequestId = await resolveSecureLink(env.DB, path.split("/").pop() ?? "").catch(() => null);
        const docRequest = docRequestId ? await getServiceRequest(env.DB, docRequestId) : null;
        if (docRequest && !accessState(docRequest.delivered_at).open) {
          return new Response(renderAccessEndedPage(docRequest.order_no ?? null), { status: 410, headers: HTML_HEADERS });
        }
        try {
          const docPayload = JSON.parse(docRequest?.payload_json || "{}");
          orderedLang = parseDocumentLanguage(docPayload.documentLanguage);
          keepNames = [docRequest?.contact_name, docPayload.opposingPartyName, docPayload.defendantName, docPayload.plaintiffName, docPayload.employerName]
            .filter((v): v is string => typeof v === "string" && v.trim().length > 1);
        } catch { }
      }
      // The document comes in the language the customer chose. Someone who ordered Arabic or both can
      // switch between the three versions (?lang=he|ar|bi); Hebrew orders stay Hebrew.
      const offerLanguages = orderedLang !== "he";
      const docLang: DocumentLanguage = offerLanguages && url.searchParams.has("lang") ? parseDocumentLanguage(url.searchParams.get("lang")) : orderedLang;
      const inner = new URL(request.url);
      inner.searchParams.delete("format");
      inner.searchParams.delete("lang");
      inner.searchParams.set(RAW_DOC_PARAM, "1");
      // The free-revision panel is for the screen only: Word / PDF are built from the page without it.
      if (requestedFileFormat(url.searchParams.get("format"))) inner.searchParams.set(NO_REVISION_PANEL_PARAM, "1");
      let res = await worker.fetch(new Request(inner.toString(), request), env, ctx);
      if (docLang !== "he" && docRequestId) res = await localizeDeliveryResponse(res, docLang, docRequestId, path, env, ctx, keepNames);
      const fileFormat = requestedFileFormat(url.searchParams.get("format"));
      if (fileFormat) return renderDeliveryFile(res, fileFormat, path, request, env, docLang);
      return decorateDeliveryDocument(res, false, path, { lang: docLang, offerLanguages });
    }

    // Service intake is guest checkout (owner decision, 2026-09-17): no account
    // is required before submitting a form or paying. Accounts stay optional.

    if (path === "/api/submit-resume" && method === "POST") {
      // This route only ever creates interview_prep requests (handleSubmitResume), so it is off with the service.
      if (!INTERVIEW_PREP_LIVE) {
        return Response.json({ ok: false, error: "service_unavailable", message: INTERVIEW_PREP_UNAVAILABLE_TEXT }, { status: 403 });
      }
      return handleSubmitResume(request, env);
    }
    if (path === "/api/submit-interview-prep" && method === "POST") {
      // Off for now (src/lib/interview-prep-availability.ts): no new requests are taken.
      if (!INTERVIEW_PREP_LIVE) {
        return Response.json({ ok: false, error: "service_unavailable", message: INTERVIEW_PREP_UNAVAILABLE_TEXT }, { status: 403 });
      }
      return handleSubmitInterviewPrep(request, env);
    }
    if (path === "/api/submit-home-lead" && method === "POST") {
      return handleSubmitHomeLead(request, env);
    }
    if (path === "/api/submit-contact" && method === "POST") {
      return handleSubmitContact(request, env);
    }
    if (path === "/api/submit-refund-request" && method === "POST") {
      return handleSubmitRefundRequest(request, env);
    }

    if (path.startsWith("/api/legal-tech/")) {
      const ltRes = await handleLegalTechApi(path, request, env);
      if (ltRes) return ltRes;
    }

    if ((path === "/api/lookup/company" || path === "/api/company/search") && method === "GET") {
      const q = (url.searchParams.get("q") ?? url.searchParams.get("query") ?? "").slice(0, 80);
      try {
        return Response.json({ ok: true, results: await searchCompanies(q) }, { headers: { "Cache-Control": "public, max-age=3600" } });
      } catch (e) {
        console.warn("[company] lookup failed", e);
        return Response.json({ ok: false, results: [], error: "מאגר רשם החברות לא זמין כרגע. אפשר להמשיך ולמלא ידנית." }, { status: 502 });
      }
    }

    if (path === "/api/lookup/vehicle" && method === "GET") {
      const plate = (url.searchParams.get("plate") ?? url.searchParams.get("q") ?? "").slice(0, 20);
      try {
        const vehicle = await lookupVehicle(plate);
        if (!vehicle) {
          return Response.json({ ok: false, vehicle: null, error: "מספר רכב לא נמצא במאגר משרד התחבורה." }, { status: 404 });
        }
        return Response.json({ ok: true, vehicle }, { headers: { "Cache-Control": "public, max-age=86400" } });
      } catch (e) {
        console.warn("[vehicle] lookup failed", e);
        return Response.json({ ok: false, vehicle: null, error: "מאגר משרד התחבורה לא זמין כרגע." }, { status: 502 });
      }
    }

    if (path === "/api/ask/topics" && method === "GET") {
      return handleAskTopics();
    }

    if (path === "/api/ask" && method === "POST") {
      return handleAsk(request, env as any);
    }

    if (path === "/api/concierge/route" && method === "POST") {
      return handleConciergeRouteEndpoint(request, env);
    }
    if (path === "/api/assistant/chat" && method === "POST") {
      try {
        const b = (await request.json()) as { message?: string; history?: Array<{ role: "user" | "assistant"; text: string }>; path?: string };
        const msg = String(b.message || "").trim();
        if (!msg) return Response.json({ ok: false, error: "empty" }, { status: 400 });
        const out = await answerOdedAssistant(env, msg, Array.isArray(b.history) ? b.history : [], String(b.path || "/"));
        return Response.json({ ok: true, ...out }, { headers: { "Cache-Control": "no-store" } });
      } catch {
        return Response.json({ ok: false, error: "assistant_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
      }
    }

    // Q1 (26.12.2026): One price per agreement — free Lease/MOU templates redirect 301 to 35 ILS service
    if (path === "/templates/memorandum-of-understanding" || path === "/templates/memorandum-of-understanding/") {
      return Response.redirect(new URL("/documents/agreements/mou/", request.url).toString(), 301);
    }
    if (path === "/templates/residential-lease-agreement" || path === "/templates/residential-lease-agreement/") {
      return Response.redirect(new URL("/documents/agreements/lease/", request.url).toString(), 301);
    }
    // Item 10 (26.12.2026): 301 redirects for legacy 404 URLs from Google Search Console Coverage Drilldown
    const GSC_404_REDIRECTS: Record<string, string> = {
      "/blog/pension-and-study-fund-rights": "/services/labor/",
      "/blog/13": "/blog/",
      "/blog/14": "/blog/",
      "/blog/15": "/blog/",
      "/blog/16": "/blog/",
      "/services/contract-review": "/services/before-you-sign/",
      "/services/catalog": "/services/",
      "/tools/ceramics-list": "/database/ceramics_sanitary/",
      "/for-employers": "/services/lectures/",
      "/for-field-sales": "/shetach/",
    };
    const normGscPath = path.endsWith("/") && path.length > 1 ? path.slice(0, -1) : path;
    if (GSC_404_REDIRECTS[normGscPath]) {
      return Response.redirect(new URL(GSC_404_REDIRECTS[normGscPath], request.url).toString(), 301);
    }

    // 7.1 (26.12.2026): 301 redirect duplicate Blogger re-imports to original canonical post
    const DUP_BLOG_MAP: Record<string, string> = {
      "/blog/2026-08-06-blog-post_80": "/blog/2026-07-08-blog-post_80/",
      "/blog/2026-08-05-blog-post_532": "/blog/2026-07-20-blog-post_532/",
      "/blog/2026-08-05-blog-post_7": "/blog/2026-07-25-blog-post_7/",
      "/blog/reading-body-language-field-sales": "/blog/body-language-field-sales-guide/",
      "/blog/2024-11-29-blog-post_67": "/blog/believing-in-the-product-field-sales/",
      "/blog/2024-11-18-blog-post_32": "/blog/2024-11-13-blog-post_1/",
      "/blog/2024-11-18-blog-post_55": "/blog/2024-11-13-blog-post_1/",
      "/blog/2024-11-15-blog-post_27": "/blog/2024-11-13-blog-post_1/",
      "/blog/2024-11-21-blog-post_37": "/blog/2024-11-13-blog-post_1/",
    };
    const normBlogPath = path.endsWith("/") ? path.slice(0, -1) : path;
    if (DUP_BLOG_MAP[normBlogPath]) {
      return Response.redirect(new URL(DUP_BLOG_MAP[normBlogPath], request.url).toString(), 301);
    }

    // Item 6 (26.12.2026): NDA is 35 ILS everywhere, never free in /templates/
    if (path === "/templates/b2b-sales-nda-agreement" || path === "/templates/b2b-sales-nda-agreement/") {
      return Response.redirect(new URL("/documents/agreements/nda/", request.url).toString(), 301);
    }

    if (path === "/api/labor-letter/email" && method === "POST") return handleLaborLetterEmail(request, env);

    if (path === "/api/konus/polish" && method === "POST") {
      try {
        const b = (await request.json()) as { text?: string; fieldLabel?: string; pagePath?: string; mode?: "cv" | "legal"; alt?: boolean };
        const txt = String(b.text || "").trim();
        if (txt.length < 8) return Response.json({ ok: false, error: "too_short" }, { status: 400 });
        const out = await polishKonusDraft(env, {
          text: txt,
          fieldLabel: b.fieldLabel,
          pagePath: b.pagePath,
          mode: b.mode,
          alt: Boolean(b.alt),
        });
        return Response.json({ ok: true, ...out }, { headers: { "Cache-Control": "no-store" } });
      } catch {
        return Response.json({ ok: false, error: "polish_unavailable" }, { status: 503, headers: { "Cache-Control": "no-store" } });
      }
    }

    if (path === "/api/documents/draft-pdf" && method === "POST") {
      return handleDraftPdf(request, env);
    }

    if (path === "/api/services/small-claim/process" && method === "POST") {
      return handleSmallClaimProcessEndpoint(request, env);
    }

    if (path === "/api/services/insolvency/triage" && method === "POST") {
      return handleInsolvencyTriageRequest(request, env);
    }

    if (path === "/api/services/goready/process-advanced" && method === "POST") {
      return handleGoReadyAdvancedEndpoint(request, env);
    }

    if (path === "/api/goready/analyze") {
      return handleGoReadyAnalyze(request, env);
    }

    if (path === "/api/goready/compile-report") {
      // The evidence report is the paid deliverable: require a verified payment
      // (PayPal capture or internal test-bypass row) recorded for GoReady.
      const paid = await hasVerifiedGoReadyPayment(request.clone() as unknown as Request, env);
      if (!paid) {
        return Response.json(
          { ok: false, needsPayment: true, error: "להפקת ריכוז הראיות יש להשלים קודם את תשלום הבדיקה באתר." },
          { status: 402 },
        );
      }
      return handleGoReadyCompileReport(request, env);
    }

    if (path === "/api/cv/achievement-variants" && method === "POST") {
      return handleCvAchievementVariants(request, env);
    }

    if (path === "/api/submit-cv-polish" && method === "POST") {
      return handleSubmitCvPolish(request, env);
    }

    if (path === "/api/paypal/config" && method === "GET") {
      return handlePayPalPublicConfig(env);
    }

    if (path === "/api/paypal/create-order" && method === "POST") {
      return handleCreatePayPalOrder(request, env);
    }

    if (path === "/api/paypal/confirm-capture" && method === "POST") {
      return handleConfirmPayPalCapture(request, env, ctx);
    }

    // Golden cases (QA): 404 unless the GOLDEN_RUN_TOKEN secret is set and sent. Stores nothing.
    if (path === "/api/qa/golden-run" && method === "POST") {
      const { handleGoldenRun } = await import("./lib/golden-run");
      return handleGoldenRun(request, env);
    }

    if (path === "/api/payment/coupon" && method === "POST") {
      return handleCouponCheck(request, env);
    }
    if (path === "/api/payment/quote" && method === "POST") {
      return handlePaymentQuote(request, env);
    }

    if (path === "/api/payment/test-bypass" && method === "POST") {
      return handlePaymentTestBypass(request, env, ctx);
    }

    if (path === "/api/paypal/webhook" && method === "POST") {
      return handlePayPalWebhook(request, env, ctx);
    }

    if ((path === "/api/daily-field-sales-post" || path === "/api/daily-field-sales-post/") && method === "GET") {
      const pool = await loadSocialPool(env);
      const payload = await consumeDailyLinkedInPost({
        db: env.DB,
        pool,
        isShabbat: isShabbatInIsrael(),
        next: url.searchParams.get("next") === "1",
        dryRun: url.searchParams.get("dry") === "1",
        skipShabbat: url.searchParams.get("shabbat") === "skip",
      });
      if (!payload.post && payload.reason === "No field-sales posts available") {
        return Response.json(
          { error: "No field-sales posts available" },
          { status: 404, headers: { "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" } },
        );
      }
      return Response.json(payload, {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
          "X-Robots-Tag": "noindex, nofollow",
        },
      });
    }

    if (path === "/api/marketing-events" && method === "POST") {
      return handleMarketingEvents(request, env);
    }

    if (path === "/api/marketing/campaign-brief" && method === "POST") {
      return handleCampaignBrief(request, env);
    }

    if (path === "/api/marketing/campaign-check" && method === "POST") {
      return handleCampaignCheck(request, env);
    }

    const portalMatch = path.match(/^\/cv-polish\/portal\/([a-f0-9]{64})$/);
    if (portalMatch && method === "GET") return handlePortalPage(portalMatch[1], env);

    const portalDownloadMatch = path.match(/^\/cv-polish\/portal\/([a-f0-9]{64})\/download$/);
    if (portalDownloadMatch && method === "GET") return handlePortalDownload(portalDownloadMatch[1], request, env);

    const portalRevisionMatch = path.match(/^\/cv-polish\/portal\/([a-f0-9]{64})\/revision$/);
    if (portalRevisionMatch && method === "POST") return handlePortalRevision(portalRevisionMatch[1], request, env);

    const portalRetryMatch = path.match(/^\/cv-polish\/portal\/([a-f0-9]{64})\/retry$/);
    if (portalRetryMatch && method === "POST") return handlePortalRetry(portalRetryMatch[1], request, env);

    if (path === "/api/prices" || path === "/api/prices/") {
      if (method === "GET") return handlePublicPrices(env);
    }
    if (path === "/lecture-deck" || path.startsWith("/lecture-deck/")) return handleLectureDeck(request, env);
    // Encoded or doubled-slash forms (/lecture%2Ddeck/, //lecture-deck/) go through the same gate, never the public asset path.
    {
      let norm = path;
      try { norm = decodeURIComponent(path); } catch { /* malformed: keep raw */ }
      norm = norm.replace(/\/{2,}/g, "/").toLowerCase();
      if (norm === "/lecture-deck" || norm.startsWith("/lecture-deck/") || norm.startsWith("/lecture-deck%")) return handleLectureDeck(request, env);
    }
    if ((path === "/admin/login" || path === "/admin/login/") && method === "GET") return handleAdminLoginPage();
    if ((path === "/admin/login" || path === "/admin/login/") && method === "POST") return handleAdminLoginSubmit(request, env);
    if (path === "/admin/logout" && method === "POST") return handleAdminLogout(request, env);
    if (path === "/admin/change-password" && method === "GET") return handleAdminChangePasswordPage(request, env);
    if (path === "/admin/change-password" && method === "POST") return handleAdminChangePasswordSubmit(request, env);
    if (path === "/admin/google/connect" && method === "GET") return handleGoogleConnectStart(request, env);
    if (path === "/admin/google/callback" && method === "GET") return handleGoogleConnectCallback(request, env);
    if (path === "/admin/google/setup-labels" && method === "POST") return handleGoogleSetupServiceLabels(request, env);
    if (path === "/editor/login" || path === "/editor/login/") return handleEditorLogin(request, env);
    if ((path === "/admin/article-studio" || path === "/admin/article-studio/") && method === "GET") return handleAdminArticleStudioPage(request, env);
    if (path === "/admin/article-studio/outline" && method === "POST") return handleAdminArticleStudioStep("outline", request, env);
    if (path === "/admin/article-studio/write" && method === "POST") return handleAdminArticleStudioStep("write", request, env);
    if (path === "/admin/article-studio/articles" && method === "GET") {
      const denied = await requireEditorOrAdmin(request, env);
      if (denied) return denied;
      if (!env.DB) return Response.json({ error: "DB unavailable" }, { status: 503 });
      return Response.json({ ok: true, articles: await listStudioArticles(env.DB) }, { headers: { "Cache-Control": "no-store" } });
    }
    if (path === "/admin/article-studio/articles" && method === "POST") {
      const denied = await requireEditorOrAdmin(request, env);
      if (denied) return denied;
      if (!env.DB) return Response.json({ error: "DB unavailable" }, { status: 503 });
      try {
        const b = (await request.json()) as Record<string, unknown>;
        const article = await upsertStudioArticle(env.DB, { id: typeof b.id === "string" ? b.id : undefined, slug: String(b.slug || ""), title: String(b.title || ""), excerpt: String(b.excerpt || ""), body: String(b.body || ""), image: String(b.image || ""), category: String(b.category || "מכירות שטח"), seoTitle: String(b.seoTitle || ""), seoDescription: String(b.seoDescription || ""), serviceLink: String(b.serviceLink || "/services/") });
        return Response.json({ ok: true, article }, { headers: { "Cache-Control": "no-store" } });
      } catch (e) {
        return Response.json({ error: e instanceof Error ? e.message : "שמירה נכשלה" }, { status: 400 });
      }
    }
    if ((path === "/admin/article-studio/articles/publish" || path === "/admin/article-studio/articles/unpublish") && method === "POST") {
      const denied = await requireEditorOrAdmin(request, env);
      if (denied) return denied;
      if (!env.DB) return Response.json({ error: "DB unavailable" }, { status: 503 });
      const b = (await request.json().catch(() => ({}))) as { id?: string };
      if (!b.id) return Response.json({ error: "חסר מזהה מאמר" }, { status: 400 });
      const article = await setStudioArticleStatus(env.DB, b.id, path.endsWith("/publish") ? "published" : "draft");
      return Response.json({ ok: Boolean(article), article }, { headers: { "Cache-Control": "no-store" } });
    }
    if (path === "/admin/article-studio/articles/delete" && method === "POST") {
      const denied = await requireEditorOrAdmin(request, env);
      if (denied) return denied;
      if (!env.DB) return Response.json({ error: "DB unavailable" }, { status: 503 });
      const b = (await request.json().catch(() => ({}))) as { id?: string };
      if (!b.id) return Response.json({ error: "חסר מזהה מאמר" }, { status: 400 });
      return Response.json({ ok: await deleteStudioArticle(env.DB, b.id) }, { headers: { "Cache-Control": "no-store" } });
    }
    if (path === "/admin/prices" && method === "GET") return handleAdminPricesPage(request, env);
    if (path === "/admin/prices" && method === "POST") return handleAdminPricesSave(request, env);
    if (path === "/admin/payments" && method === "GET") return handleAdminPaymentsPage(request, env);
    if ((path === "/admin/bit-confirm" || path === "/admin/bit-confirm/") && (method === "GET" || method === "POST")) return handleAdminBitConfirm(request, env);
    if (path === "/admin/crm-reset" && method === "GET") return handleAdminCrmReset(request, env);
    if ((path === "/admin/crm-reset/backup" || path === "/admin/crm-reset/delete") && method === "POST") return handleAdminCrmReset(request, env);
    if ((path === "/admin/launch-check" || path === "/admin/launch-check/") && method === "GET") return handleAdminLaunchCheck(request, env);
    if (path === "/admin/gmail" && method === "GET") return handleAdminGmailPage(request, env);
    if ((path === "/admin" || path === "/admin/") && method === "GET") return handleAdminDashboard(request, env);
    if ((path === "/admin/match" || path === "/admin/match/") && method === "GET") return handleAdminMatchDashboard(request, env);
    if ((path === "/admin/match-finance" || path === "/admin/match-finance/") && (method === "GET" || method === "POST")) {
      return handleAdminMatchFinance(request, env);
    }

    const adminDetailMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})$/);
    if (adminDetailMatch && method === "GET") return handleAdminRequestDetail(adminDetailMatch[1], request, env);

    const adminUploadMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/upload-revision$/);
    if (adminUploadMatch && method === "POST") return handleAdminUploadRevision(adminUploadMatch[1], request, env);

    const adminStatusMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/status$/);
    if (adminStatusMatch && method === "POST") return handleAdminStatusChange(adminStatusMatch[1], request, env);

    const adminFileMatch = path.match(/^\/admin\/files\/([a-f0-9-]{36})$/);
    if (adminFileMatch && method === "GET") return handleAdminFileView(adminFileMatch[1], request, env);

    const adminResendDocMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/resend-document$/);
    if (adminResendDocMatch && method === "POST") return handleAdminResendDocument(adminResendDocMatch[1], request, env);
    const adminMarkDeliveredMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/mark-delivered$/);
    if (adminMarkDeliveredMatch && method === "POST") return handleAdminMarkDelivered(adminMarkDeliveredMatch[1], request, env);

    if (path === "/admin/find" && method === "GET") return handleAdminFind(request, env);
    if (path === "/admin/flow" && method === "GET") return handleAdminFlow(request, env);
    if (path === "/order/success" && method === "GET") {
      return handleOrderReturn(request, env, ctx);
    }
    if (path === "/order/cancel" && method === "GET") {
      return new Response(
        renderQuickApproveShellBase(
          "התשלום בוטל",
          `<div class="max-w-xl mx-auto text-center space-y-4 py-8">
            <div class="w-16 h-16 bg-amber-100 text-amber-700 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">!</div>
            <h1 class="text-2xl font-black text-slate-900">התשלום בוטל — לא בוצע חיוב</h1>
            <p class="text-slate-600 text-sm leading-relaxed">תהליך התשלום נעצר ולא נגבה כל סכום. ניתן לחזור לאתר ולנסות שוב, או ליצור איתנו קשר לסיוע מהיר.</p>
            <div class="pt-4 flex justify-center gap-3">
              <a href="/services/" class="inline-block bg-[#0A192F] text-white font-bold px-6 py-3 rounded-xl text-sm hover:bg-[#1e293b] transition-colors">חזרה לשירותים</a>
              <a href="/contact/" class="inline-block bg-[#D4AF37] text-[#0A192F] font-bold px-6 py-3 rounded-xl text-sm hover:brightness-110 transition-colors">טופס יצירת קשר &larr;</a>
            </div>
          </div>`,
          "על האספלט — ביטול תשלום"
        ),
        { headers: HTML_HEADERS }
      );
    }
    const orderPageMatch = path.match(/^\/order\/([a-f0-9]{64})$/);
    if (orderPageMatch && method === "GET") return handleOrderPage(orderPageMatch[1], env);
    const ltApproveMatch = path.match(/^\/admin\/legal-tech\/approve\/(lt_case_[a-f0-9]{16})\/((?:\d{10,16}\.)?[a-f0-9]{40})$/);
    if (ltApproveMatch && (method === "GET" || method === "POST")) return handleLegalTechApprove(ltApproveMatch[1], ltApproveMatch[2], request, env);
    const adminApproveGoReadyMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/approve-goready$/);
    if (adminApproveGoReadyMatch && method === "POST") return handleAdminGoReadyApprove(adminApproveGoReadyMatch[1], request, env);

    const adminApproveDriverShieldMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/approve-driver-shield$/);
    if (adminApproveDriverShieldMatch && method === "POST") return handleAdminDriverShieldApprove(adminApproveDriverShieldMatch[1], request, env);

    if (path === "/admin/grounding-check" && method === "POST") return handleAdminGroundingCheck(request, env);
    if (path === "/admin/kolzchut-sync" && method === "POST") return handleAdminKolzchutSync(request, env);
    if (path === "/admin/law-sync" && method === "POST") return handleAdminLawSync(request, env);
    if (path === "/admin/law-chunks-sync" && method === "POST") return handleAdminLawChunksSync(request, env);
    if (path === "/admin/law-status" && method === "GET") return handleAdminLawStatus(request, env);
    if (path === "/admin/ai-models" && method === "GET") return handleAdminAiModels(request, env);
    if (path === "/admin/ai-test" && (method === "GET" || method === "POST")) return handleAdminAiTest(request, env);
    if (path === "/admin/kolzchut-status" && method === "GET") return handleAdminKolzchutStatus(request, env);

    const adminApproveSmallClaimFilingMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/approve-small-claim-filing$/);
    if (adminApproveSmallClaimFilingMatch && method === "POST") return handleAdminSmallClaimsApprove(adminApproveSmallClaimFilingMatch[1], request, env, "plaintiff");

    const adminApproveStatementOfDefenseMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/approve-statement-of-defense$/);
    if (adminApproveStatementOfDefenseMatch && method === "POST") return handleAdminSmallClaimsApprove(adminApproveStatementOfDefenseMatch[1], request, env, "defendant");

    const adminSendFollowUpMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/send-follow-up$/);
    if (adminSendFollowUpMatch && method === "POST") return handleAdminSendFollowUp(adminSendFollowUpMatch[1], request, env);

    const quickApproveMatch = path.match(/^\/admin\/quick-approve\/([a-f0-9-]{36})\/(\d{10,16})\/([a-f0-9]{64})$/);
    if (quickApproveMatch && method === "GET") return handleQuickApprovePage(quickApproveMatch[1], quickApproveMatch[2], quickApproveMatch[3], request, env);
    if (quickApproveMatch && method === "POST") return handleQuickApproveSubmit(quickApproveMatch[1], quickApproveMatch[2], quickApproveMatch[3], request, env);

    const reviseMatch = path.match(/^\/revise\/([a-f0-9]{64})$/);
    if (reviseMatch && method === "GET") return handleRevisionPage(reviseMatch[1], env);
    if (reviseMatch && method === "POST") return handleRevisionSubmit(reviseMatch[1], request, env);

    const followUpMatch = path.match(/^\/follow-up\/([a-f0-9]{64})$/);
    if (followUpMatch && method === "GET") return handleFollowUpPage(followUpMatch[1], env);

    const followUpRespondMatch = path.match(/^\/follow-up\/([a-f0-9]{64})\/respond$/);
    if (followUpRespondMatch && method === "POST") return handleFollowUpRespond(followUpRespondMatch[1], request, env);

    // "לפני שחותמים" (Before You Sign) MVP.
    if (path === "/api/submit-before-sign" && method === "POST") {
      return handleSubmitBeforeSign(request, env);
    }

    // GoReady evidence-file intake (real submission - see handleSubmitGoReady).
    if (path === "/api/submit-goready" && method === "POST") {
      return handleSubmitGoReady(request, env);
    }
    if (path === "/api/submit-employer-claim" && method === "POST") {
      return handleSubmitEmployerClaim(request, env);
    }
    if (path === "/api/submit-worsened-terms" && method === "POST") {
      return handleSubmitLegalDemand(request, env, "worsened_terms");
    }
    if (path === "/api/submit-deposit-recovery" && method === "POST") {
      return handleSubmitLegalDemand(request, env, "deposit_recovery");
    }
    if (path === "/api/submit-deal-cancellation" && method === "POST") {
      return handleSubmitLegalDemand(request, env, "deal_cancellation");
    }
    const legalLetterMatch = path.match(/^\/legal-demand\/letter\/([a-f0-9]{64})$/);
    if (legalLetterMatch && method === "GET") return handleLegalDemandLetterPage(legalLetterMatch[1], env);
    const adminEvidenceMatch = path.match(/^\/admin\/evidence\/(evidence\/[A-Za-z0-9._-]+)$/);
    if (adminEvidenceMatch && method === "GET") return handleAdminEvidenceFile(adminEvidenceMatch[1], request, env);
    const adminApproveLegalDemandMatch = path.match(/^\/admin\/requests\/([a-f0-9-]{36})\/approve-legal-demand$/);
    if (adminApproveLegalDemandMatch && method === "POST") {
      return handleAdminLegalDemandApprove(adminApproveLegalDemandMatch[1], request, env);
    }
    if (path === "/api/submit-small-claim-filing" && method === "POST") {
      return handleSubmitSmallClaimFiling(request, env);
    }
    if (path === "/api/submit-statement-of-defense" && method === "POST") {
      return handleSubmitStatementOfDefense(request, env);
    }
    if ((path === "/api/system/municipalities" || path === "/api/system/municipalities/") && method === "GET") {
      const muni = await fetchMunicipalAuthorities();
      return Response.json(muni);
    }

    const bsDocumentMatch = path.match(/^\/admin\/before-sign\/documents\/([a-f0-9-]{36})$/);
    if (bsDocumentMatch && method === "GET") return handleBeforeSignDocumentView(bsDocumentMatch[1], request, env);

    const bsStatusMatch = path.match(/^\/admin\/before-sign\/([a-f0-9-]{36})\/status$/);
    if (bsStatusMatch && method === "POST") return handleAdminBeforeSignStatusChange(bsStatusMatch[1], request, env);

    const bsCreateItemMatch = path.match(/^\/admin\/before-sign\/([a-f0-9-]{36})\/review-items$/);
    if (bsCreateItemMatch && method === "POST") return handleAdminCreateReviewItem(bsCreateItemMatch[1], request, env);

    const bsDeleteItemMatch = path.match(/^\/admin\/before-sign\/([a-f0-9-]{36})\/review-items\/([a-f0-9-]{36})\/delete$/);
    if (bsDeleteItemMatch && method === "POST") return handleAdminDeleteReviewItem(bsDeleteItemMatch[1], bsDeleteItemMatch[2], request, env);

    const bsReportMatch = path.match(/^\/admin\/before-sign\/([a-f0-9-]{36})\/report$/);
    if (bsReportMatch && method === "POST") return handleAdminUpdateReport(bsReportMatch[1], request, env);

    const bsPublishMatch = path.match(/^\/admin\/before-sign\/([a-f0-9-]{36})\/report\/publish$/);
    if (bsPublishMatch && method === "POST") return handleAdminPublishReport(bsPublishMatch[1], request, env);

    const bsAskMatch = path.match(/^\/admin\/before-sign\/([a-f0-9-]{36})\/ask$/);
    if (bsAskMatch && method === "POST") return handleAdminBeforeSignAsk(bsAskMatch[1], request, env);

    const bsReportPageMatch = path.match(/^\/before-you-sign\/report\/([a-f0-9]{64})$/);
    if (bsReportPageMatch && method === "GET") return handleBeforeSignReportPage(bsReportPageMatch[1], env);

    const goreadyReportMatch = path.match(/^\/goready\/report\/([a-f0-9]{64})$/);
    if (goreadyReportMatch && method === "GET") return handleGoReadyReportPage(goreadyReportMatch[1], env);

    const exhibitsMatch = path.match(/^\/(small-claim-filing|statement-of-defense)\/report\/([a-f0-9]{64})\/exhibits$/);
    if (exhibitsMatch && method === "GET") {
      return handleExhibitsBundle(exhibitsMatch[2], exhibitsMatch[1] === "small-claim-filing" ? "plaintiff" : "defendant", request, env);
    }
    const smallClaimFilingReportMatch = path.match(/^\/small-claim-filing\/report\/([a-f0-9]{64})$/);
    if (smallClaimFilingReportMatch && method === "GET") return handleSmallClaimsReportPage(smallClaimFilingReportMatch[1], env, "plaintiff");

    const statementOfDefenseReportMatch = path.match(/^\/statement-of-defense\/report\/([a-f0-9]{64})$/);
    if (statementOfDefenseReportMatch && method === "GET") return handleSmallClaimsReportPage(statementOfDefenseReportMatch[1], env, "defendant");

    // Candidate screening ("Last Mile") - employer intake, candidate video
    // recording, admin review/approval, employer report delivery.
    if (path === "/api/screening/net30-order" && method === "POST") {
      return Response.json(
        { ok: false, error: "הזמנה כנגד חשבונית אינה זמינה. התשלום מתבצע באתר בכרטיס אשראי או PayPal." },
        { status: 410 },
      );
    }
    // Candidate screening/assessment is retired (hidden 2026-10-05, removed 2026-11-06): no new orders.
    // Record/upload links of orders placed before that keep working so those candidates can finish.
    if (path === "/api/submit-screening" && method === "POST") {
      return Response.json({ ok: false, error: "השירות אינו זמין עוד." }, { status: 410 });
    }

    const screeningRecordMatch = path.match(/^\/screening\/record\/([a-f0-9]{64})$/);
    if (screeningRecordMatch && method === "GET") return handleScreeningRecordPage(screeningRecordMatch[1], env);

    const screeningAdminMatch = path.match(/^\/admin\/screening\/([a-f0-9-]{36})$/);
    if (screeningAdminMatch && method === "GET") return handleAdminScreeningDetail(screeningAdminMatch[1], request, env);

    const screeningReportSaveMatch = path.match(/^\/admin\/screening\/([a-f0-9-]{36})\/report$/);
    if (screeningReportSaveMatch && method === "POST") return handleAdminScreeningSaveReport(screeningReportSaveMatch[1], request, env);

    const databaseOrderApproveMatch = path.match(/^\/admin\/database-orders\/([a-f0-9-]{36})\/approve$/);
    if (databaseOrderApproveMatch && method === "POST") return handleAdminApproveDatabaseOrder(databaseOrderApproveMatch[1], request, env);

    const screeningPublishMatch = path.match(/^\/admin\/screening\/([a-f0-9-]{36})\/publish$/);
    if (screeningPublishMatch && method === "POST") return handleAdminScreeningPublish(screeningPublishMatch[1], request, env);

    const screeningCvMatch = path.match(/^\/admin\/screening\/([a-f0-9-]{36})\/cv\/([a-f0-9-]{36})$/);
    if (screeningCvMatch && method === "GET") return handleAdminScreeningCvView(screeningCvMatch[2], request, env);

    const screeningReportPageMatch = path.match(/^\/screening\/report\/([a-f0-9]{64})$/);
    if (screeningReportPageMatch && method === "GET") return handleScreeningReportPage(screeningReportPageMatch[1], env);

    // Driver Shield (מגן נהג) - ticket OCR & procedural flaw intake route
    if (path === "/api/driver-shield/ocr-preview" && method === "POST") {
      return handleDriverShieldOcrPreview(request, env);
    }

    if (path === "/api/evidence-transcript/prepare" && method === "POST") {
      return handleEvidenceTranscriptPrepare(request, env);
    }
    if (path === "/api/submit-evidence-transcript" && method === "POST") {
      return handleSubmitEvidenceTranscript(request, env);
    }
    if (path === "/api/submit-driver-shield" && method === "POST") {
      return handleSubmitDriverShield(request, env);
    }
    if ((path === "/api/send-appeal" || path === "/api/appeals/send") && method === "POST") {
      return handleSendAppeal(request, env);
    }
    if ((path === "/api/send-appeal" || path === "/api/appeals/send") && method === "GET") {
      return handleGetAppealStatus(request, env);
    }
    const driverLetterMatch = path.match(/^\/driver-shield\/letter\/([a-f0-9]{64})$/);
    if (driverLetterMatch && method === "GET") return handleDriverShieldLetterPage(driverLetterMatch[1], env);

    // ASPHALT MATCH - real two-sided intake.
    if (path === "/api/submit-match-candidate" && method === "POST") {
      return handleSubmitMatchCandidate(request, env);
    }
    if (path === "/api/submit-match-employer" && method === "POST") {
      return handleSubmitMatchEmployer(request, env);
    }
    if ((path === "/api/match/public-listings" || path === "/api/match/public-listings/") && method === "GET") {
      return handleMatchPublicListings(env);
    }
    const matchConnectMatch = path.match(/^\/match\/connect\/([a-f0-9]{64})$/);
    if (matchConnectMatch && method === "GET") return handleMatchConnectConfirm(matchConnectMatch[1], env);
    const matchStatusMatch = path.match(/^\/match\/status\/([a-f0-9]{64})$/);
    if (matchStatusMatch && method === "GET") return handleMatchStatusPage(matchStatusMatch[1], env);
    const matchStatusSubmitMatch = path.match(/^\/api\/match\/status\/([a-f0-9]{64})$/);
    if (matchStatusSubmitMatch && method === "POST") return handleMatchStatusSubmit(matchStatusSubmitMatch[1], request, env);
    // Personal area: the signed-in customer's service requests with a status badge.
    if (path === "/api/account/code" && method === "POST") return handleAccountCodeRequest(request, env);
    if (path === "/api/account/code/verify" && method === "POST") return handleAccountCodeVerify(request, env);
    if (path === "/api/drafts" && method === "POST") return handleFormDraftSave(request, env);
    if (path === "/api/submit-cv-custom" && method === "POST") return handleSubmitCvCustom(request, env);
    if (path === "/api/cv-custom/decision" && method === "POST") return handleCvCustomDecision(request, env);
    const cvCustomView = path.match(/^\/cv-custom\/view\/([a-f0-9]{64})$/);
    if (cvCustomView && method === "GET") return handleCvCustomView(cvCustomView[1], env);
    const cvCustomFile = path.match(/^\/cv-custom\/file\/([a-f0-9]{64})\/([a-z0-9.-]{4,40})$/);
    if (cvCustomFile && method === "GET") return handleCvCustomFile(cvCustomFile[1], cvCustomFile[2], env);
    if (path.startsWith("/api/drafts/") && method === "GET") return handleFormDraftLoad(path.slice("/api/drafts/".length), env);
    if (path === "/api/account/requests" && method === "GET") {
      if (!env.DB) return Response.json({ error: "unavailable" }, { status: 503 });
      // Either a password account (MATCH platform) or the emailed-code session.
      const sessionUser = await getMatchSessionUser(env.DB, request);
      const codeEmail = sessionUser?.email ? null : await emailFromSessionCookie(linkSigningKey(env), request.headers.get("Cookie"));
      const user = sessionUser?.email ? sessionUser : codeEmail ? { email: codeEmail } : null;
      if (!user?.email) return Response.json({ error: "unauthorized" }, { status: 401 });
      const { results } = await env.DB.prepare(`
        SELECT id, order_no, service_type, status, created_at, delivered_at,
          (SELECT token FROM secure_links l WHERE l.service_request_id = service_requests.id ORDER BY l.created_at LIMIT 1) AS token
        FROM service_requests
        WHERE contact_email = ? COLLATE NOCASE
        ORDER BY created_at DESC LIMIT 50
      `).bind(user.email).all<{ id: string; order_no: string | null; service_type: string; status: string; created_at: string; delivered_at: string | null; token: string | null }>();
      const requests = (results ?? [])
        .filter((r) => isCustomerVisible(r.service_type, r.status))
        .map((r) => ({
          ref: r.order_no || r.id.slice(0, 8).toUpperCase(),
          orderUrl: r.token ? `/order/${r.token}` : null,
          createdAt: r.created_at,
          deliveredAt: r.delivered_at,
          ...requestView(r.service_type, r.status, r.delivered_at),
        }));
      return Response.json({ ok: true, requests }, { headers: { "Cache-Control": "no-store" } });
    }

    if (!matchApiAllowed(path)) {
      return Response.json({ error: "השירות אינו פעיל כרגע." }, { status: 410 });
    }
    const matchPlatform = await handleMatchPlatformRequest(
      request,
      env,
      (args) => sendEmail(env, args),
      env.DB ? await isAdminAuthorized(env.DB, request) : false,
      async (info) => {
        if (!env.DB) return;
        await notifyCustomerAccountSignup(env, request, info).catch((e) => {
          console.error("[customer-account] admin signup", e);
        });
      },
    );
    if (matchPlatform) return matchPlatform;

    // Contract generation - real wizard replacing the old redirect stub.
    if (path === "/api/submit-lecture-inquiry" && method === "POST") {
      return handleSubmitLectureInquiry(request, env);
    }
    if (path === "/api/cv-interview-pack/context" && method === "GET") {
      if (!env.DB) return Response.json({ ok: false, error: "no_db" }, { status: 503 });
      const token = (url.searchParams.get("token") || "").trim();
      if (!token) return Response.json({ ok: false, error: "missing_token" }, { status: 400 });
      const reqId = await resolveSecureLink(env.DB, token);
      const sr = reqId ? await getServiceRequest(env.DB, reqId) : null;
      if (!sr || !sr.service_type.startsWith("cv_custom")) {
        return Response.json({ ok: false, error: "not_found" }, { status: 404 });
      }
      const p = JSON.parse(sr.payload_json || "{}") as Record<string, any>;
      const targetRole = String(p.cvTailored?.targetJob?.title || p.jobTitle || p.targetRole || "").slice(0, 120);
      const companyName = String(p.cvTailored?.targetJob?.company || p.companyName || "").slice(0, 100);
      const experienceSummary = String(p.cvTailored?.summary || p.cvBase?.summary || "").slice(0, 500);
      return Response.json({
        ok: true,
        fullName: sr.contact_name || "",
        contactEmail: sr.contact_email || "",
        targetRole,
        companyName,
        experienceSummary,
      });
    }
    if (path === "/api/submit-interview-pack" && method === "POST") {
      if (!env.DB) return Response.json({ ok: false, error: "המערכת לא זמינה כרגע." }, { status: 503 });
      const body = (await request.json().catch(() => null)) as Record<string, any> | null;
      const targetRole = String(body?.targetRole || "").trim().slice(0, 120);
      const companyName = String(body?.companyName || "").trim().slice(0, 100);
      const experienceSummary = String(body?.experienceSummary || "").trim().slice(0, 500);
      const fullName = String(body?.fullName || "").trim().slice(0, 80);
      const contactEmail = String(body?.contactEmail || "").trim().slice(0, 150);
      if (!targetRole || !fullName || !contactEmail || !contactEmail.includes("@")) {
        return Response.json({ ok: false, error: "נא למלא תפקיד, שם מלא וכתובת מייל תקינה." }, { status: 400 });
      }
      if (!body?.selfHelpAck) {
        return Response.json({ ok: false, error: "יש לאשר את תנאי השימוש לפני המשך לתשלום." }, { status: 400 });
      }
      const id = await createServiceRequest(env.DB, {
        serviceType: "cv_interview_pack",
        contactName: fullName,
        contactEmail,
        contactPhone: "",
        payload: {
          cvToken: body?.cvToken ? String(body.cvToken).slice(0, 120) : undefined,
          targetRole,
          companyName,
          experienceSummary,
          selfHelpAck: true,
        },
      });
      return Response.json({ ok: true, id });
    }
    if (path === "/api/feedback/status" && method === "GET") {
      if (!env.DB || !linkSigningKey(env)) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
      const orderId = (url.searchParams.get("order") || "").trim();
      const token = (url.searchParams.get("token") || "").trim();
      const valid = await verifyFeedbackToken(linkSigningKey(env), orderId, token);
      if (!valid) return Response.json({ ok: false, error: "invalid_token" }, { status: 403 });
      const st = await getFeedbackStatus(env.DB, orderId);
      if (!st.found) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
      return Response.json({ ok: true, ...st });
    }
    if (path === "/api/feedback/submit" && method === "POST") {
      if (!env.DB || !linkSigningKey(env)) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
      const body = (await request.json().catch(() => null)) as {
        orderId?: string;
        token?: string;
        rating?: number;
        comment?: string;
        canPublish?: boolean;
        displayMode?: "first_name" | "anonymous";
      } | null;
      const orderId = String(body?.orderId || "").trim();
      const token = String(body?.token || "").trim();
      const valid = await verifyFeedbackToken(linkSigningKey(env), orderId, token);
      if (!valid) return Response.json({ ok: false, error: "invalid_token" }, { status: 403 });
      const result = await submitOrderFeedback(env.DB, {
        orderId,
        rating: Number(body?.rating ?? 0),
        comment: body?.comment,
        canPublish: body?.canPublish === true,
        displayMode: body?.displayMode === "first_name" ? "first_name" : "anonymous",
      });
      if (!result.ok) {
        const status = result.error === "already_submitted" ? 409 : result.error === "order_not_found" ? 404 : 400;
        return Response.json(result, { status });
      }
      return Response.json({ ok: true });
    }
    if (path === "/api/feedback/unsubscribe" && method === "POST") {
      if (!env.DB || !linkSigningKey(env)) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
      const body = (await request.json().catch(() => null)) as { orderId?: string; token?: string } | null;
      const orderId = String(body?.orderId || "").trim();
      const token = String(body?.token || "").trim();
      const valid = await verifyFeedbackToken(linkSigningKey(env), orderId, token);
      if (!valid) return Response.json({ ok: false, error: "invalid_token" }, { status: 403 });
      const res = await unsubscribeOrderFeedback(env.DB, orderId);
      return Response.json({ ok: res.ok });
    }
    if (path === "/api/admin/feedback" && method === "GET") {
      const auth = await requireAdmin(request, env);
      if (auth) return auth;
      if (!env.DB) return Response.json({ ok: false, error: "no_db" }, { status: 503 });
      await ensureOrderFeedbackTable(env.DB);
      const { results } = await env.DB.prepare(
        `SELECT id, service_request_id, service_type, first_name, rating, comment, can_publish, display_mode, approved, unsubscribed, email_sent_at, submitted_at
         FROM order_feedback ORDER BY COALESCE(submitted_at, created_at) DESC LIMIT 100`,
      ).all();
      return Response.json({ ok: true, items: results ?? [] });
    }
    if (path === "/api/admin/feedback-sweep" && method === "POST") {
      const auth = await requireAdmin(request, env);
      if (auth) return auth;
      if (!env.DB || !linkSigningKey(env)) return Response.json({ ok: false, error: "unavailable" }, { status: 503 });
      const testEmail = (url.searchParams.get("testEmail") || "").trim();
      if (testEmail) {
        const demoOrderId = "TEST-ORDER-PREVIEW";
        const token = await signFeedbackToken(linkSigningKey(env), demoOrderId);
        const urls = buildFeedbackUrls(url.origin, demoOrderId, token);
        const mail = buildFeedbackEmail({
          firstName: "עודד",
          serviceType: "cv_polish",
          feedbackUrl: `${url.origin}/feedback/?demo=1`,
          unsubscribeUrl: `${url.origin}/feedback/?demo=1&action=unsubscribe`,
        });
        await sendEmail(env, { to: testEmail, subject: `[בדיקה] ${mail.subject}`, html: mail.html });
        return Response.json({ ok: true, mode: "test_email", to: testEmail, demoUrl: `${url.origin}/feedback/?demo=1`, signedExampleUrl: urls.feedbackUrl });
      }
      const dryRun = url.searchParams.get("live") !== "1";
      const res = await runOrderFeedbackSweep(env.DB, {
        signingKey: linkSigningKey(env),
        baseUrl: url.origin,
        dryRun,
        sendEmail: (args) => sendEmail(env, args),
      });
      return Response.json({ ok: true, ...res });
    }
    if (path === "/api/service-feedback" && method === "POST") {
      try {
        const body = (await request.json().catch(() => null)) as { serviceName?: string; servicePath?: string; rating?: number; comment?: string; submittedAt?: string } | null;
        const rating = Number(body?.rating ?? 0);
        if (!Number.isFinite(rating) || rating < 1 || rating > 5) {
          return Response.json({ ok: false, error: "invalid_rating" }, { status: 400 });
        }
        const escFb = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
        const serviceName = escFb(String(body?.serviceName || "שירות באתר").slice(0, 120));
        const servicePath = escFb(String(body?.servicePath || "/").slice(0, 160));
        const comment = escFb(String(body?.comment || "").trim().slice(0, 300));
        const submittedAt = escFb(String(body?.submittedAt || new Date().toISOString()).slice(0, 40));
        const html = `<div dir="rtl" style="font-family:sans-serif;line-height:1.6;">
                  <h2>משוב חדש על שירות באתר (פרטי, לא לפרסום)</h2>
                  <p><strong>שירות:</strong> ${serviceName} (${servicePath})</p>
                  <p><strong>דירוג:</strong> ${rating} מתוך 5 כוכבים</p>
                  <p><strong>תאריך:</strong> ${submittedAt}</p>
                  ${comment ? `<p><strong>הערה:</strong> ${comment}</p>` : ""}
                </div>`;
        await sendEmail(env, {
          to: TO_EMAIL,
          subject: `משוב שירות (${rating}/5): ${String(body?.serviceName || "שירות באתר").slice(0, 80)}`,
          html,
        }).catch(() => null);
        return Response.json({ ok: true });
      } catch {
        return Response.json({ ok: false, error: "feedback_error" }, { status: 500 });
      }
    }
    if (path === "/api/submit-consulting-inquiry" && method === "POST") {
      return handleSubmitConsultingInquiry(request, env);
    }
    if (path === "/api/submit-circle-inquiry" && method === "POST") {
      return handleSubmitCircleInquiry(request, env);
    }
    if (path === "/api/submit-right-timing" && method === "POST") {
      return handleSubmitRightTiming(request, env, ctx);
    }
    if (path === "/api/right-timing/analyze" && method === "POST") {
      return handleRightTimingAnalyze(request, env);
    }
    const rtAdminMatch = path.match(/^\/admin\/right-timing\/([a-f0-9-]{36})$/);
    if (rtAdminMatch && method === "GET") return handleAdminRightTimingDetail(rtAdminMatch[1], request, env);
    const rtApproveMatch = path.match(/^\/admin\/right-timing\/([a-f0-9-]{36})\/approve$/);
    if (rtApproveMatch && method === "POST") return handleAdminRightTimingApprove(rtApproveMatch[1], request, env);
    const rtViewMatch = path.match(/^\/right-timing\/view\/([a-f0-9]{64})$/);
    if (rtViewMatch && method === "GET") return handleRightTimingDeliveryPage(rtViewMatch[1], env, url.searchParams.get("format") === "pdf");
    if (path === "/api/submit-contract-generation" && method === "POST") {
      return handleSubmitContractGeneration(request, env);
    }
    const cgAdminMatch = path.match(/^\/admin\/contract-generation\/([a-f0-9-]{36})$/);
    if (cgAdminMatch && method === "GET") return handleAdminContractGenerationDetail(cgAdminMatch[1], request, env);
    const cgApproveMatch = path.match(/^\/admin\/contract-generation\/([a-f0-9-]{36})\/approve$/);
    if (cgApproveMatch && method === "POST") return handleAdminContractGenerationApprove(cgApproveMatch[1], request, env);
    const cgViewMatch = path.match(/^\/contract-generation\/view\/([a-f0-9]{64})$/);
    if (cgViewMatch && method === "GET") return handleContractGenerationDeliveryPage(cgViewMatch[1], env);
    if (path === "/api/documents/submit" && method === "POST") return handleSubmitDocument(request, env);
    if (path === "/api/documents/proofread" && method === "POST") return handleSubmitProofread(request, env);
    if (path === "/api/documents/article" && method === "POST") return handleSubmitArticle(request, env);
    const docImgMatch = path.match(/^\/documents\/view\/([a-f0-9]{64})\/img\/(\d{1,2})$/);
    if (docImgMatch && method === "GET") return handleDocumentImage(docImgMatch[1], Number(docImgMatch[2]), env);
    const docReviseMatch = path.match(/^\/documents\/view\/([a-f0-9]{64})\/revise$/);
    if (docReviseMatch && method === "GET") return handleDocRevisionPage(docReviseMatch[1], env);
    if (docReviseMatch && method === "POST") return handleDocRevisionSubmit(docReviseMatch[1], request, env);
    const docViewMatch = path.match(/^\/documents\/view\/([a-f0-9]{64})$/);
    if (docViewMatch && method === "GET") return handleDocumentDeliveryPage(docViewMatch[1], env, url.origin, url.searchParams.get(NO_REVISION_PANEL_PARAM) !== "1");

    // Reachability: HTTP ping is SITE_UP/SITE_DOWN, never CONNECTED.
    // Green LED only when D1 or a local engine we actually run is up.
    if ((path === "/api/system/sources-status" || path === "/api/system/sources-status/") && method === "GET") {
      let d1Connected = false;
      let d1BusinessCount: number | undefined;
      let d1LatencyMs: number | undefined;
      let googleGmailConnected = false;
      let googleCalendarConnected = false;
      if (env.DB) {
        const pingStarted = Date.now();
        try {
          await env.DB.prepare("SELECT 1").first();
          d1Connected = true;
          d1LatencyMs = Date.now() - pingStarted;
        } catch (e) {
          d1LatencyMs = Date.now() - pingStarted;
          console.warn("[sources-status] D1 ping failed", e);
        }
        if (d1Connected) {
          try {
            const row = await env.DB.prepare("SELECT COUNT(*) AS n FROM local_businesses").first<{ n: number | string }>();
            const n = Number(row?.n);
            if (Number.isFinite(n)) d1BusinessCount = n;
          } catch (e) {
            console.warn("[sources-status] D1 business count failed", e);
          }
          try {
            const gmail = await env.DB.prepare(
              `SELECT 1 AS n FROM google_connections WHERE provider = 'gmail' AND status = 'connected' LIMIT 1`,
            ).first();
            googleGmailConnected = Boolean(gmail);
            const calendar = await env.DB.prepare(
              `SELECT 1 AS n FROM google_connections WHERE provider = 'google-calendar' AND status = 'connected' LIMIT 1`,
            ).first();
            googleCalendarConnected = Boolean(calendar);
          } catch (e) {
            console.warn("[sources-status] Google ops status failed", e);
          }
        }
      }

      const payload = await assembleSourcesStatus({
        serviceParam: url.searchParams.get("service"),
        d1Connected,
        ping: checkUrlReachable,
        d1BusinessCount,
        d1LatencyMs,
        googleGmailConnected,
        googleCalendarConnected,
      });

      // Kol-Zchut pages we actually hold locally are reported as IN_SYSTEM
      // rather than as another reachability ping - this is the one class of
      // source where "saved with us" is literally true.
      if (env.DB) {
        const serviceParam = url.searchParams.get("service") ?? "";
        for (const spec of kolzchutPagesForService(serviceParam)) {
          try {
            const row = await getKolzchutMirrorRow(env.DB, spec.key);
            if (row?.text) {
              payload.sources_used.push({
                source_name: `כל-זכות: ${spec.titleHe} (שמור אצלנו, ${row.char_count.toLocaleString("he-IL")} תווים)`,
                source_url: spec.url,
                kind: "local",
                status: "IN_SYSTEM",
              });
            }
          } catch (e) {
            console.warn("[sources-status] kolzchut mirror read failed", e);
          }
        }
      }

      return Response.json(payload, {
        headers: { "Content-Type": "application/json" }
      });
    }

    // Candidate screening - get random 5 questions
    if ((path === "/api/screening/get-questions" || path === "/api/screening/get-questions/") && (method === "GET" || method === "POST")) {
      const questions = getRandomQuestions(5);
      return Response.json({
        ok: true,
        questions
      }, {
        headers: { "Content-Type": "application/json" }
      });
    }

    // Candidate screening - video interview upload
    if (path === "/api/screening/upload-video" && method === "POST") {
      try {
        const form = await request.formData();
        const video = form.get("video");
        const questionId = sanitizeHeaderField(form.get("questionId"), 50) || "q1";
        const questionText = sanitizeHeaderField(form.get("questionText"), 500);
        const candidateToken = sanitizeHeaderField(form.get("candidateToken"), 64);

        // candidateToken (real invite flow, /screening/record/{token}) links
        // the upload back to a real candidate row for the admin report.
        // candidateName (legacy, no linkage) is kept for backward
        // compatibility with any caller that only sends a display name.
        const candidateNameFallback = sanitizeHeaderField(form.get("candidateName"), 100) || "מועמד";
        const candidate = candidateToken ? await getScreeningCandidateByToken(env.DB, candidateToken) : null;
        if (candidateToken && candidate && !candidate.invite_sent_at) {
          return Response.json({ error: "ההקלטה נפתחת אחרי תשלום המעסיק." }, { status: 403 });
        }
        // Only an invited candidate (valid token from the invite link) may upload; anonymous uploads are closed.
        if (!candidate) {
          return Response.json({ error: "ההקלטה זמינה רק דרך קישור ההזמנה שנשלח אליכם." }, { status: 410 });
        }
        const candidateName = candidate?.full_name || candidateNameFallback;

        if (!(video instanceof File) || video.size === 0) {
          return Response.json({ error: "לא התקבל קובץ וידאו תקין" }, { status: 400 });
        }
        if (video.size > SCREENING_VIDEO_MAX_BYTES) {
          return Response.json({ error: "קובץ הווידאו גדול מדי (עד 50MB)." }, { status: 413 });
        }
        if (!SCREENING_VIDEO_TYPES.includes(String(video.type || "").split(";")[0].trim().toLowerCase())) {
          return Response.json({ error: "סוג הקובץ לא נתמך. אפשר להעלות MP4, WebM או QuickTime." }, { status: 415 });
        }

        const token = generateSecureToken();
        const storageKey = `screening_videos/${token}_${questionId}.webm`;
        const videoBuffer = await video.arrayBuffer();

        // Durable storage is mandatory: never report success for a video we
        // did not actually persist (previously a missing R2 binding silently
        // dropped the file while still returning ok:true and a dead stream URL).
        if (!env.CV_FILES) {
          console.error("[Screening] CV_FILES (R2) binding missing — refusing to accept video");
          return Response.json({ error: "אחסון הווידאו אינו זמין כרגע. נסו שוב מאוחר יותר." }, { status: 503 });
        }
        try {
          await putCvFile(env.CV_FILES, storageKey, videoBuffer, video.type || "video/webm");
        } catch (e) {
          console.error("[Screening] R2 putCvFile failed", e);
          return Response.json({ error: "שמירת הווידאו נכשלה. נסו שוב." }, { status: 502 });
        }

        const videoStreamUrl = new URL(`/api/screening/video-stream/${token}`, request.url).toString();

        // Gemini content summary of the video — not micro-expressions / Whisper.
        let aiSummaryHtml = "";
        let contentSummary = "";
        let notableObservations: string[] | undefined;
        if (env.AI && aiConfigured(env)) {
          try {
            const analysis = await analyzeScreeningVideo(env, videoBuffer, video.type || "video/webm", {
              questionText: questionText || questionId,
              knowledgeBrief: getKnowledgeBrief("candidate-screening"),
            });
            if (analysis) {
              contentSummary = analysis.contentSummary;
              notableObservations = analysis.notableObservations;
              aiSummaryHtml = `
                <div style="background:#f8fafc; border:1px solid #cbd5e1; border-radius:12px; padding:16px; margin-top:14px; font-family:sans-serif;">
                  <p style="margin:0 0 10px; font-weight:bold; color:#1a2a4a; font-size:15px;">סיכום תוכן התשובה (תמלול + Claude — לא ניתוח שפת גוף)</p>
                  <p style="margin:4px 0; white-space:pre-wrap">${escapeHtml(analysis.contentSummary)}</p>
                  ${analysis.transcript ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-size:13px">התמלול המלא</summary><p style="white-space:pre-wrap;font-size:13px">${escapeHtml(analysis.transcript)}</p></details>` : ""}
                  ${analysis.notableObservations.length ? `<ul>${analysis.notableObservations.map((o) => `<li>${escapeHtml(o)}</li>`).join("")}</ul>` : ""}
                </div>`;
            }
          } catch (e) {
            console.warn("[Screening] Gemini content summary failed", e);
            // Without a summary the report cannot auto-deliver, so a silent
            // failure here looks to the candidate like nothing happened. Alert
            // and record why.
            await noteGeminiFailure(env, e, "סינון מועמדים — סיכום וידאו", (args) => notifyOpsRecipients(env, args));
          }
        }

        // Real linkage: when this upload came from a real invite
        // (/screening/record/{token}), record it against the candidate and
        // check whether all of their assigned questions are now answered.
        let allQuestionsComplete = false;
        if (candidate && env.DB) {
          await insertScreeningVideo(env.DB, {
            candidateId: candidate.id,
            questionId,
            questionText: questionText || questionId,
            storageKey,
            aiContentSummary: contentSummary || undefined,
            aiNotableObservations: notableObservations,
          });
          const assignedIds: string[] = candidate.question_ids_json ? JSON.parse(candidate.question_ids_json) : [];
          const videosSoFar = await listScreeningVideosForCandidate(env.DB, candidate.id);
          const answeredIds = new Set(videosSoFar.map((v) => v.question_id));
          allQuestionsComplete = assignedIds.length > 0 && assignedIds.every((qid) => answeredIds.has(qid));
          if (allQuestionsComplete) {
            await markScreeningCandidateVideoComplete(env.DB, candidate.id);
            try {
              await maybeAutoDeliverScreeningReport(env, candidate.screening_request_id, new URL(request.url).origin);
            } catch (e) {
              console.warn("[Screening] auto delivery failed", e);
            }
          }
        }

        const screeningVideoSubject = `סרטון סינון חדש - ${candidateName} (שאלה ${questionId})`;
        const emailResult = await notifyOpsRecipients(env, {
          subject: screeningVideoSubject,
          html: `
            <div dir="rtl" style="font-family: sans-serif;">
              <h2>סרטון סינון מועמד חדש</h2>
              <p><strong>מועמד:</strong> ${escapeHtml(candidateName)}</p>
              <p><strong>שאלה:</strong> ${escapeHtml(questionId)}</p>
              <p><a href="${videoStreamUrl}">צפייה בסרטון</a></p>
              ${allQuestionsComplete ? `<p style="color:#059669; font-weight:bold;">✓ מועמד/ת זה/זו סיים/ה את כל השאלות שהוקצו.</p>` : ""}
              ${aiSummaryHtml}
            </div>`,
        });

        if (!emailResult.ok) {
          console.warn("[Screening] Notification email failed", emailResult.error);
        } else {
          await applyServiceGmailLabel(env, "candidate_screening", screeningVideoSubject);
        }

        return Response.json({
          ok: true,
          token,
          videoStreamUrl,
          message: "הסרטון הועלה בהצלחה."
        }, {
          headers: { "Content-Type": "application/json" }
        });
      } catch (err: any) {
        console.error("[Video Upload Error]", err);
        return Response.json({ error: err.message || "שגיאה בהעלאת סרטון" }, { status: 500 });
      }
    }

    // Candidate screening - video stream handler
    const videoStreamMatch = path.match(/^\/api\/screening\/video-stream\/([a-f0-9]{64})$/);
    if (videoStreamMatch && method === "GET") {
      const token = videoStreamMatch[1];
      const storageKeyPrefix = `screening_videos/${token}_`;
      // Check R2 if configured
      if (env.CV_FILES) {
        const list = await env.CV_FILES.list({ prefix: storageKeyPrefix });
        if (list.objects.length > 0) {
          const key = list.objects[0].key;
          const object = await getCvFile(env.CV_FILES, key);
          if (object) {
            return new Response(object.body, {
              headers: {
                "Content-Type": "video/webm",
                "Content-Disposition": `inline; filename="candidate_video_${token}.webm"`
              }
            });
          }
        }
      }
      return new Response("וידאו לא נמצא", { status: 404 });
    }

    // "להצטרפות לדאטה בייס" — רישום עסק בחינם (לא 8 ₪)
    // Manual/on-demand crawler trigger - shares auth with the admin panel
    // (X-Admin-Secret header, same as .github/workflows/database-crawler.yml
    // already sends weekly; that workflow has been POSTing here since
    // 2026-08-30 with nothing on the other end, since this route never
    // existed until now). Lets a real batch run be tested immediately after
    // GOOGLE_PLACES_API_KEY is configured, rather than waiting for Sunday.
    if (path === "/api/admin/crawler/run" && method === "POST") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      let category = "all";
      let regionId: string | undefined;
      let settlementType: "city" | "village" | "kibbutz" | "moshav" | undefined;
      try {
        const body: any = await request.json().catch(() => ({}));
        if (typeof body?.category === "string" && body.category) category = body.category;
        const regions = ["north", "center", "south", "jerusalem"];
        const types = ["city", "village", "kibbutz", "moshav"];
        if (typeof body?.region === "string" && regions.includes(body.region)) regionId = body.region;
        if (typeof body?.settlementType === "string" && types.includes(body.settlementType)) {
          settlementType = body.settlementType;
        }
      } catch { }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      const agent = new DatabaseCrawlerAgent(env.DB, env);
      const mode = new URL(request.url).searchParams.get("mode");
      if (mode === "fill") return Response.json({ ok: true, ...(await agent.runFillBatch()) });
      if (mode === "dedup") return Response.json({ ok: true, ...(await agent.runDedupPass()) });
      const result = await agent.runScheduledScan(category, { regionId, settlementType });
      return Response.json({ ok: true, ...result });
    }

    if (path === "/api/admin/crawler/questions-run" && method === "POST") {
      if (!env.ADMIN_SECRET || !secretMatches(env.ADMIN_SECRET, request.headers.get("X-Admin-Secret"))) {
        return Response.json({ error: "Unauthorized" }, { status: 401 });
      }
      if (!env.DB) return Response.json({ error: "DB not configured" }, { status: 503 });
      const result = await runQuestionBankEnrichment(env.DB);
      return Response.json({ ok: true, ...result });
    }

    // Anti-Scraping WAF Check for all public business database endpoints
    if (path.startsWith("/api/database/") || path.startsWith("/database/")) {
      const wafCheck = checkDatabaseAntiScrapingWaf(request, path);
      if (wafCheck.blocked) {
        return Response.json(
          { ok: false, error: wafCheck.reason || "Access blocked by Anti-Scraping WAF" },
          { status: wafCheck.status ?? 429, ...(wafCheck.retryAfterSec ? { headers: { "Retry-After": String(wafCheck.retryAfterSec) } } : {}) },
        );
      }
    }

    // Real live counts for the /database page - previously these numbers
    // (3,450 businesses, +38 this week, etc.) were hardcoded strings in the
    // Astro template, unrelated to any actual data. Now they reflect
    // whatever is genuinely in local_businesses.
    if ((path === "/api/database/stats" || path === "/api/database/stats/") && method === "GET") {
      try {
        if (!env.DB) return Response.json({ ok: false, error: "DB not configured" }, { status: 503 });
        const totals = await env.DB.prepare(
          `SELECT COUNT(*) as total, COUNT(DISTINCT category) as categories FROM local_businesses`,
        ).first<{ total: number; categories: number }>();
        const recent = await env.DB.prepare(
          `SELECT COUNT(*) as recent FROM local_businesses WHERE created_at >= datetime('now', '-7 days')`,
        ).first<{ recent: number }>();
        const lastScrape = await env.DB.prepare(
          `SELECT MAX(last_scraped_at) as last_scraped_at FROM local_businesses`,
        ).first<{ last_scraped_at: string | null }>();
        const { results: recentActivity } = await env.DB.prepare(
          `SELECT region, category, created_at FROM local_businesses ORDER BY created_at DESC LIMIT 5`,
        ).all<{ region: string; category: string; created_at: string }>();
        return Response.json({
          ok: true,
          total: totals?.total ?? 0,
          categories: totals?.categories ?? 0,
          addedLast7Days: recent?.recent ?? 0,
          lastScrapedAt: lastScrape?.last_scraped_at ?? null,
          recentActivity: recentActivity ?? [],
        }, { headers: { "Content-Type": "application/json" } });
      } catch (e: any) {
        return Response.json({ ok: false, error: e.message || String(e) }, { status: 500 });
      }
    }

    if ((path === "/api/database-stats" || path === "/api/database-stats/" || path === "/api/database/stats" || path === "/api/database/stats/") && method === "GET") {
      try {
        if (!env.DB) return Response.json({ ok: false, error: "DB not configured" }, { status: 503 });

        let total = 0;
        let recent = 0;

        try {
          const totalRow = await env.DB.prepare(
            "SELECT COUNT(*) as total FROM local_businesses WHERE is_active = 1"
          ).first<{ total: number | string }>();
          total = Number(totalRow?.total) || 0;
        } catch {
          const totalFallback = await env.DB.prepare(
            "SELECT COUNT(*) as total FROM local_businesses"
          ).first<{ total: number | string }>();
          total = Number(totalFallback?.total) || 0;
        }

        try {
          const recentRow = await env.DB.prepare(
            "SELECT COUNT(*) as recent FROM local_businesses WHERE created_at >= date('now', '-7 days')"
          ).first<{ recent: number | string }>();
          recent = Number(recentRow?.recent) || 0;
        } catch {
          recent = 0;
        }

        if (total === 0) {
          try {
            const bRow = await env.DB.prepare(
              "SELECT COUNT(*) as total FROM businesses WHERE is_active = 1"
            ).first<{ total: number | string }>();
            total = Number(bRow?.total) || 0;
          } catch {
            try {
              const bFallback = await env.DB.prepare(
                "SELECT COUNT(*) as total FROM businesses"
              ).first<{ total: number | string }>();
              total = Number(bFallback?.total) || 0;
            } catch { }
          }
        }

        // Canonical purchasable inventory per category -> sales_region (same EFFECTIVE_REGION_SQL used by checkout & grants).
        let counts: Record<string, number> | undefined;
        let saleCounts: Record<string, Record<string, number>> | undefined;
        try {
          const { results } = await env.DB.prepare(
            `SELECT category, (${EFFECTIVE_REGION_SQL}) AS sales_region, COUNT(*) as cnt FROM local_businesses WHERE is_active = 1 GROUP BY category, sales_region`,
          ).all<{ category: string; sales_region: string; cnt: number }>();
          counts = Object.fromEntries((results ?? []).map((r) => [`${r.category}|${r.sales_region}`, Number(r.cnt) || 0]));
          saleCounts = {};
          for (const r of results ?? []) {
            if (!saleCounts[r.category]) saleCounts[r.category] = {};
            saleCounts[r.category][r.sales_region] = (saleCounts[r.category][r.sales_region] ?? 0) + (Number(r.cnt) || 0);
          }
        } catch {
          counts = undefined;
          saleCounts = undefined;
        }

        // The real data date (newest scrape/creation), not the request time.
        let lastUpdatedAt: string | null = null;
        try {
          const lu = await env.DB.prepare(
            "SELECT MAX(COALESCE(last_scraped_at, created_at)) AS last_updated FROM local_businesses WHERE COALESCE(is_active, 1) = 1"
          ).first<{ last_updated: string | null }>();
          lastUpdatedAt = lu?.last_updated ?? null;
        } catch {
          lastUpdatedAt = null;
        }

        return Response.json({
          ok: true,
          total,
          recent,
          addedLast7Days: recent,
          counts,
          sale_counts: saleCounts,
          lastUpdatedAt,
          timestamp: lastUpdatedAt,
        }, {
          headers: {
            "Content-Type": "application/json",
            "Cache-Control": "public, max-age=60, s-maxage=300",
          },
        });
      } catch (e: any) {
        const errMsg = e?.message || String(e);
        await sendEmail(env, {
          to: TO_EMAIL,
          subject: "התראת אימות מאגר עסקים — /api/database-stats נכשל",
          html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>בקשת האימות <code>/api/database-stats</code> נכשלה בשרת.</p><p>שגיאה: ${escapeHtml(errMsg)}</p></div>`,
        }).catch(() => null);
        return Response.json({ ok: false, error: errMsg, userMessage: "לא הצלחנו לאמת את ספירת הרשומות מול השרת כרגע." }, { status: 500 });
      }
    }

    if ((path === "/api/database/territory-counts" || path === "/api/database/territory-counts/") && method === "GET") {
      try {
        if (!env.DB) return Response.json({ ok: false, error: "DB not configured" }, { status: 503 });
        const { results } = await env.DB.prepare(
          `SELECT category, ${EFFECTIVE_REGION_SQL} as region, count(*) as count,
                  MAX(COALESCE(last_scraped_at, created_at)) as last_updated
           FROM local_businesses WHERE COALESCE(is_active, 1) = 1 GROUP BY 1, 2`
        ).all<{ category: string; region: string; count: number; last_updated: string | null }>();
        const counts: Record<string, Record<string, number>> = {};
        const lastUpdated: Record<string, Record<string, string | null>> = {};
        for (const row of results || []) {
          if (!counts[row.category]) counts[row.category] = {};
          if (!lastUpdated[row.category]) lastUpdated[row.category] = {};
          counts[row.category][row.region] = row.count;
          lastUpdated[row.category][row.region] = row.last_updated ?? null;
        }
        return Response.json({ ok: true, counts, lastUpdated }, { headers: { "Content-Type": "application/json" } });
      } catch (e: any) {
        const errMsg = e?.message || String(e);
        await sendEmail(env, {
          to: TO_EMAIL,
          subject: "התראת אימות מאגר עסקים — /api/database/territory-counts נכשל",
          html: `<div dir="rtl" style="font-family:Arial,sans-serif"><p>בקשת האימות <code>/api/database/territory-counts</code> נכשלה בשרת.</p><p>שגיאה: ${escapeHtml(errMsg)}</p></div>`,
        }).catch(() => null);
        return Response.json({ ok: false, error: errMsg, userMessage: "לא הצלחנו לאמת את ספירת הרשומות מול השרת כרגע." }, { status: 500 });
      }
    }

    if ((path === "/api/database/listings" || path === "/api/database/listings/") && method === "GET") {
      try {
        if (!env.DB) return Response.json({ ok: false, error: "DB not configured" }, { status: 503 });
        let category = (url.searchParams.get("category") ?? "").trim();
        const categoryAliases: Record<string, string> = {
          cnc_industry: "cnc_machining",
          sheet_metal: "claddings",
          building_materials: "work_tools",
          technical_supplies: "work_tools",
          tools: "work_tools",
          ceramics: "ceramics_sanitary",
        };
        if (categoryAliases[category]) {
          category = categoryAliases[category];
        }
        const region = (url.searchParams.get("region") ?? "").trim();
        const allowed = [
          "ceramics_sanitary", "work_tools", "claddings", "cnc_machining", "fuels_oils",
          "spare_parts_automotive", "spare_parts_tractors", "spare_parts_motorcycles", "spare_parts_cranes",
          "storage_products", "medical_equipment", "dental_implants", "industrial_cleaning",
          "industrial_machines", "iron_metals", "dentists",
        ];
        if (!allowed.includes(category)) {
          return Response.json({ ok: false, error: "קטגוריה לא מוכרת" }, { status: 400 });
        }
        const regionOk = !region || (DATABASE_GRANT_REGIONS as readonly string[]).includes(region);
        if (!regionOk) return Response.json({ ok: false, error: "אזור לא מוכר" }, { status: 400 });
        const grants = await listActiveDatabaseGrants(env.DB, parseDatabaseGrantTokens(request.headers.get("Cookie")));
        const unlockedRegions = [...new Set(grants.filter((g) => grantCoversCategory(g.category, category)).map((g) => g.region))];
        const regionUnlocked = region ? grantCoversRegion(grants, region, category) : grants.some((g) => grantCoversRegion([g], g.region, category));
        const countStmt = region
          ? env.DB.prepare(`SELECT COUNT(*) AS n FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ? AND ${EFFECTIVE_REGION_SQL} = ?`).bind(category, region)
          : env.DB.prepare(`SELECT COUNT(*) AS n FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ?`).bind(category);
        const countRow = await countStmt.first<{ n: number | string }>();
        const total = Number(countRow?.n) || 0;
        const lastRow = region
          ? await env.DB.prepare(
            `SELECT MAX(COALESCE(last_scraped_at, created_at)) AS last_updated FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ? AND ${EFFECTIVE_REGION_SQL} = ?`,
          ).bind(category, region).first<{ last_updated: string | null }>()
          : await env.DB.prepare(
            `SELECT MAX(COALESCE(last_scraped_at, created_at)) AS last_updated FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ?`,
          ).bind(category).first<{ last_updated: string | null }>();
        // Avnei Sela template columns. opening_hours / lat / lon come from migration 0057
        // (OSM enrichment); until it is applied the same query runs without them.
        const listingSql = (extra: string) => {
          const cols = `business_name, city, ${EFFECTIVE_REGION_SQL} AS region, category, phone, mobile, address, website, last_scraped_at, created_at, is_verified${extra}`;
          const order = `ORDER BY (CASE WHEN (COALESCE(phone, '') <> '' OR COALESCE(mobile, '') <> '') AND COALESCE(is_verified, 0) = 1 THEN 0 WHEN COALESCE(phone, '') <> '' OR COALESCE(mobile, '') <> '' THEN 1 ELSE 2 END)`;
          return region
            ? env.DB!.prepare(
              `SELECT ${cols} FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ? AND ${EFFECTIVE_REGION_SQL} = ?
                 ${order}, city, business_name LIMIT 400`,
            ).bind(category, region)
            : env.DB!.prepare(
              `SELECT ${cols} FROM local_businesses WHERE COALESCE(is_active, 1) = 1 AND category = ?
                 ${order}, 3, city, business_name LIMIT 400`,
            ).bind(category);
        };
        const { results } = await listingSql(", opening_hours, lat, lon")
          .all<Record<string, unknown>>()
          .catch(() => listingSql("").all<Record<string, unknown>>());
        const rows = results ?? [];
        const businesses: Record<string, unknown>[] = [];
        for (const row of rows) {
          const rowRegion = String(row.region ?? "").trim();
          const unlocked = grantCoversRegion(grants, rowRegion, category);
          const isTeaser = !unlocked && businesses.filter((b) => !b.unlocked).length < 3;
          if (!unlocked && !isTeaser) {
            const lockedCount = businesses.filter((b) => !b.unlocked && !b.isTeaser).length;
            if (lockedCount >= 3) continue;
          }
          const businessName = String(row.business_name ?? "").trim();
          const city = String(row.city ?? "").trim();
          const address = String(row.address ?? "").trim();
          const item: Record<string, unknown> = {
            business_name: businessName,
            name: businessName,
            city,
            region: rowRegion,
            category: String(row.category ?? category).trim(),
            unlocked,
            isTeaser,
          };
          if (unlocked || isTeaser) {
            const phone = String(row.phone ?? "").trim();
            const mobile = String(row.mobile ?? "").trim();
            item.phone = phone || null;
            item.mobile = mobile || null;
            item.address = address || null;
            item.website = String(row.website ?? "").trim() || null;
            item.openingHours = String(row.opening_hours ?? "").trim() || null;
            item.updatedAt = row.last_scraped_at ?? row.created_at ?? null;
            const lat = Number(row.lat);
            const lon = Number(row.lon);
            item.wazeUrl = wazeNavigateUrl({ name: businessName, city, address, lat: row.lat == null ? null : lat, lon: row.lon == null ? null : lon });
          }
          businesses.push(item);
        }
        return Response.json({
          ok: true,
          category,
          region: region || null,
          businesses,
          total,
          previewLimit: 6,
          lockedRemaining: Math.max(0, total - (regionUnlocked && region ? businesses.length : 6)),
          contactsLocked: !regionUnlocked,
          unlockedRegions,
          lastUpdatedAt: lastRow?.last_updated ?? null,
          accessDays: 30,
        });
      } catch (e: any) {
        return Response.json({ ok: false, error: e.message || String(e) }, { status: 500 });
      }
    }

    if ((path === "/api/database/employer-order" || path === "/api/database/employer-order/") && method === "POST") {
      return Response.json(
        { ok: false, error: "הזמנה כנגד חשבונית אינה זמינה. התשלום מתבצע באתר בכרטיס אשראי או PayPal." },
        { status: 410 },
      );
    }

    if (path === "/api/database/join" && method === "POST") {
      try {
        // 5 requests per day per IP. Requests wait for review; nothing is published or overwritten from here.
        const joinLimited = await d1RateLimited(env, request, "database-join", [{ limit: 5, windowSec: 86400, tag: "d" }]);
        if (joinLimited) return joinLimited;
        const body: any = await request.json().catch(() => null);
        if (body?.listingKind !== "free_business") {
          return Response.json({ success: false, message: "רישום עסק למאגר הוא בחינם. אין מסלול 8 ₪." }, { status: 400 });
        }
        const joinCheck = validateJoinRequest(body);
        if (!joinCheck.ok) {
          return Response.json({ success: false, message: joinCheck.error }, { status: 400 });
        }
        const j = joinCheck.value;

        if (env.DB) {
          await env.DB.prepare(`CREATE TABLE IF NOT EXISTS database_join_requests (
            id TEXT PRIMARY KEY, business_name TEXT NOT NULL, contact_name TEXT, categories TEXT, regions TEXT, payload TEXT,
            status TEXT NOT NULL DEFAULT 'pending', ip_hash TEXT, created_at TEXT NOT NULL DEFAULT (datetime('now')), reviewed_at TEXT)`).run();
          const requestId = crypto.randomUUID();
          await env.DB.prepare(`
            INSERT INTO database_join_requests (id, business_name, contact_name, categories, regions, payload, status, ip_hash)
            VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)
          `).bind(
            requestId, j.bizName, j.contactName || null, JSON.stringify(j.categories), JSON.stringify(j.regions),
            JSON.stringify({ phone: j.phone, mobile: j.mobile, city: j.city, address: j.address, email: j.email }),
            await sha256Hex(clientIp(request)),
          ).run();

          await env.DB.prepare(`
            INSERT INTO audit_logs (user_email, action_type, entity_type, entity_id, description)
            VALUES (?, "DATABASE_JOIN_REQUEST", "database_join_requests", ?, ?)
          `).bind(
            j.email,
            requestId,
            `Business listing request ${j.bizName} (${j.categories.length} categories x ${j.regions.length} regions), pending review`
          ).run().catch(() => undefined);
          // Nothing sits unseen: every new request is mailed to ops with its details.
          await notifyOpsRecipients(env, {
            subject: `בקשת הצטרפות למאגר ממתינה לבדיקה — ${j.bizName}`,
            html: `<div dir="rtl" style="font-family:sans-serif"><p>התקבלה בקשת רישום עסק למאגר. היא לא פורסמה ומחכה לאישור.</p>
              <p><strong>עסק:</strong> ${escapeHtml(j.bizName)}<br><strong>איש קשר:</strong> ${escapeHtml(j.contactName || "—")}<br><strong>עיר:</strong> ${escapeHtml(j.city)}<br><strong>כתובת:</strong> ${escapeHtml(j.address || "—")}<br><strong>טלפון:</strong> ${escapeHtml(j.phone || j.mobile || "—")}<br><strong>מייל:</strong> ${escapeHtml(j.email)}</p>
              <p><strong>קטגוריות:</strong> ${escapeHtml(j.categories.join(", "))}<br><strong>אזורים:</strong> ${escapeHtml(j.regions.join(", "))}</p>
              <p>מספר בקשה: ${escapeHtml(requestId)}</p></div>`,
          }, OPS_ALERT_RECIPIENTS).catch(() => null);
        }

        return new Response(JSON.stringify({
          success: true,
          amount: 0,
          message: "הפרטים התקבלו ויעברו בדיקה לפני פרסום."
        }), {
          status: 200,
          headers: { "Content-Type": "application/json" }
        });
      } catch (error: any) {
        console.error("[JoinDB Error]", error);
        return new Response(JSON.stringify({ success: false, message: "אירעה שגיאה. נסו שוב." }), {
          status: 500,
          headers: { "Content-Type": "application/json" }
        });
      }
    }

    if (path === "/api/generate-appeal" && method === "POST") {
      try {
        const body: any = await request.json();
        const { department = "parking", city, doh_number, full_name, user_id, phone, address, reasons, doh_date } = body;
        if (!city || !doh_number || !full_name) {
          return Response.json({ error: "חסרים שדות חובה" }, { status: 400 });
        }
        let portalUrl = `https://www.google.com/search?q=${encodeURIComponent('ערעור דוח חניה ' + city)}`;
        let pikuahPhone: string | null = null;
        if (env.DB) {
          try {
            const pRec: any = await env.DB.prepare(`SELECT portal_url, pikuah_phone FROM municipal_portals WHERE city = ? AND department = ? LIMIT 1`).bind(city, department).first();
            if (pRec?.portal_url) {
              portalUrl = pRec.portal_url;
              pikuahPhone = pRec.pikuah_phone;
            }
          } catch (_) { }
        }
        const appealId = generateAppealSessionId();
        const letter = `לכבוד מחלקת ${department} עיריית ${city}\nהנדון: בקשה לביטול דוח מס' ${doh_number}\nסימוכין: ${appealId}\nתאריך: ${doh_date || new Date().toLocaleDateString("he-IL")}\n\nשם: ${full_name}\nת.ז.: ${user_id || ""}\nכתובת: ${address || ""}\nטלפון: ${phone || ""}\n\nנימוקים:\n${reasons || ""}\n\nבכבוד רב,\n${full_name}`;

        if (env.DB) {
          try {
            await env.DB.prepare(`
              INSERT INTO generated_appeals (appeal_id, city, department, doh_number, doh_date, user_name, user_id, phone, address, reasons, full_letter)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `).bind(appealId, city, department, doh_number, doh_date || null, full_name, user_id || null, phone || null, address || null, reasons || null, letter).run();
          } catch (_) { }
        }
        return Response.json({
          success: true,
          appealId,
          city,
          department,
          portalUrl,
          pikuahPhone,
          letter
        });
      } catch (err: any) {
        return Response.json({ error: err.message || "Error generating appeal" }, { status: 500 });
      }
    }

    if (path === "/api/find-email" && method === "GET") {
      try {
        const city = url.searchParams.get("city") || "";
        const department = url.searchParams.get("department") || "parking";
        let email: string | null = null;
        let portalUrl: string | null = null;
        let phone: string | null = null;
        let isVerified = false;

        if (env.DB) {
          try {
            const eRec: any = await env.DB.prepare(`SELECT email, portal_url, is_verified FROM municipal_emails WHERE city = ? AND department = ? LIMIT 1`).bind(city, department).first();
            if (eRec) {
              email = eRec.email;
              portalUrl = eRec.portal_url;
              isVerified = !!eRec.is_verified;
            }
            const pRec: any = await env.DB.prepare(`SELECT portal_url, pikuah_phone FROM municipal_portals WHERE city = ? AND department = ? LIMIT 1`).bind(city, department).first();
            if (pRec) {
              if (pRec.portal_url) portalUrl = pRec.portal_url;
              phone = pRec.pikuah_phone;
            }
          } catch (_) { }
        }
        return Response.json({
          success: true,
          city,
          department,
          email: isVerified ? email : null,
          portalUrl,
          phone,
          isVerified
        });
      } catch (err: any) {
        return Response.json({ error: err.message || "Error finding email" }, { status: 500 });
      }
    }

    if (path === "/api/check-response" && method === "GET") {
      const noStore = { "Cache-Control": "no-store" };
      try {
        const ip = request.headers.get("CF-Connecting-IP") ?? "unknown";
        if (isRateLimited(ip)) {
          return Response.json({ error: "יותר מדי בקשות. נסו שוב בעוד כמה דקות." }, { status: 429, headers: noStore });
        }
        const lookup = validateAppealLookup(
          url.searchParams.get("sessionId") || url.searchParams.get("id"),
          url.searchParams.get("dohNumber") || url.searchParams.get("doh"),
        );
        if (!lookup.ok) return Response.json({ error: lookup.error }, { status: 400, headers: noStore });
        if (!env.DB) return Response.json({ error: "DB not available" }, { status: 500, headers: noStore });
        let appeal: any = await env.DB.prepare(`
          SELECT session_id, city, department, doh_number, user_name, user_email, email_sent, status, response_received, response_date, created_at
          FROM appeal_logs WHERE session_id = ? AND doh_number = ? ORDER BY created_at DESC LIMIT 1
        `).bind(lookup.sessionId, lookup.doh).first();
        if (!appeal) {
          appeal = await env.DB.prepare(`
            SELECT appeal_id as session_id, city, department, doh_number, user_name, created_at
            FROM generated_appeals WHERE appeal_id = ? AND doh_number = ? LIMIT 1
          `).bind(lookup.sessionId, lookup.doh).first();
        }
        if (!appeal) return Response.json({ error: "לא נמצאה פנייה תואמת" }, { status: 404, headers: noStore });
        return Response.json({ success: true, appeal }, { headers: noStore });
      } catch (err: any) {
        return Response.json({ error: err.message || "Error checking response" }, { status: 500, headers: noStore });
      }
    }

    if ((path === "/goready/api/upload-document" || path === "/api/goready/upload-document") && method === "POST") {
      try {
        if (!env.DB) return Response.json({ error: "DB not available" }, { status: 500 });
        const uploadLimited = await d1RateLimited(env, request, "goready-upload-document", HOURLY_10);
        if (uploadLimited) return uploadLimited;
        const formData = await request.formData();
        const files = formData.getAll("files");
        if (!files || files.length === 0) {
          return Response.json({ error: "לא נבחרו קבצים" }, { status: 400 });
        }
        if (files.length > 10) {
          return Response.json({ error: "אפשר לצרף עד 10 קבצים." }, { status: 413 });
        }
        // The case id is issued by the server. A client-supplied id is reused only with its signed token
        // (cookie, header or caseToken field); otherwise a fresh case is opened, so nobody can attach files to someone else's case.
        const signKey = linkSigningKey(env);
        const claimedId = String(formData.get("caseId") || "");
        const claimedToken =
          String(formData.get("caseToken") || "") ||
          request.headers.get("X-Case-Token") ||
          (/^GR-[a-f0-9]{16}$/.test(claimedId) ? (request.headers.get("Cookie") || "").match(new RegExp(`(?:^|;\\s*)gr_up_${claimedId}=([a-f0-9]{40})`))?.[1] : "") ||
          "";
        let caseId = claimedId;
        let caseToken = claimedToken;
        const reuse = /^GR-[a-f0-9]{16}$/.test(claimedId) && !!signKey && (await verifyToken(signKey, "gr-upload", claimedId, claimedToken));
        if (!reuse) {
          caseId = `GR-${generateSecureToken().slice(0, 16)}`;
          caseToken = await signToken(signKey || generateSecureToken(), "gr-upload", caseId);
        }
        const uploadedDocs = [];
        for (const fileItem of files) {
          if (typeof fileItem === "object" && "name" in fileItem && "size" in fileItem) {
            const file = fileItem as File;
            const fileId = crypto.randomUUID();
            const safeName = String(file.name || "file").replace(/[\x00-\x1f\x7f]/g, "").slice(0, 200) || "file";
            await env.DB.prepare(`
              INSERT INTO goready_documents (id, case_id, filename, mime_type, size_bytes)
              VALUES (?, ?, ?, ?, ?)
            `).bind(fileId, caseId, safeName, String(file.type || "").slice(0, 100), file.size).run();
            uploadedDocs.push({
              id: fileId,
              name: safeName,
              size: `${(file.size / (1024 * 1024)).toFixed(2)} MB`
            });
          }
        }
        return new Response(JSON.stringify({ success: true, caseId, caseToken, documents: uploadedDocs }), {
          headers: {
            "Content-Type": "application/json",
            "Set-Cookie": `gr_up_${caseId}=${caseToken}; Path=/; Max-Age=86400; HttpOnly; Secure; SameSite=Strict`,
          },
        });
      } catch (err: any) {
        console.error("[goready upload-document]", err);
        return Response.json({ error: "העלאת המסמך נכשלה. נסו שוב." }, { status: 500 });
      }
    }

    if ((path === "/services/contract-construction/api/analyze-clause" || path === "/api/contract-construction/analyze-clause") && method === "POST") {
      try {
        const body: any = await request.json();
        const clauseText = body.clauseText?.trim();
        if (!clauseText || clauseText.length < 10) {
          return Response.json({ error: "הסעיף קצר מדי. אנא הזן לפחות משפט מלא מתוך החוזה." }, { status: 400 });
        }
        if (!aiConfigured(env)) {
          await notifyOpsRecipients(env, {
            subject: "התראת מערכת: ניתוח סעיף חוזה בנייה — ANTHROPIC_API_KEY חסר",
            html: `<div dir="rtl" style="font-family: sans-serif;"><h2>שגיאת תצורה בניתוח סעיף חוזה בנייה</h2><p>הלקוח ניסה לנתח סעיף חוזה אך <code>ANTHROPIC_API_KEY</code> אינו מוגדר.</p></div>`,
          }).catch(() => undefined);
          return Response.json(
            { error: "שירות ניתוח הסעיפים אינו זמין כרגע. התראה נשלחה לצוות — אנא נסו שוב מאוחר יותר." },
            { status: 503 },
          );
        }
        const systemPrompt = `אתה עוזר משפטי מומחה בדיני עבודה וחוזי בנייה בישראל.
תפקידך לנתח סעיף חוזה עבודה, לאתר פגיעה בזכויות קוגנטיות (שאינן ניתנות לוויתור) לפי דיני העבודה בישראל, ולהציע חלופה הוגנת.
חוקי ייחוס מרכזיים:
- חוק הגנת השכר, תשי"ח-1958 (איסור ניכויים בלתי חוקיים, שכר כולל).
- חוק שעות עבודה ומנוחה, תשי"א-1951.
- חוק פיצויי פיטורים, תשכ"ג-1963.
- חוק החוזים (תרופות) וחוק חוזים אחידים (סעיפים מקפחים).
החזר אך ורק תשובת JSON תקינה ללא מלל נוסף וללא תגיות markdown. הגבל כל שדה לתשובה קצרה ותמציתית (1–3 משפטים קצרים או עד 3 נקודות קצרות):
{
  "risk_level": "low" | "medium" | "high",
  "explanation": "הסבר תמציתי וקצר (עד 2–3 משפטים) בעברית פשוטה לעובד",
  "legal_reference": "שם החוק והסעיף הרלוונטי בקצרה",
  "suggested_revision": "הצעה קצרה לניסוח חלופי הוגן (עד 2 משפטים) או מה להגיד למעסיק",
  "next_steps": "המלצה אופרטיבית קצרה (1–2 משפטים)"
}`;
        const aiRes = await generateText(env, "contract_analysis", {
          system: systemPrompt,
          prompt: `נתח את הסעיף הבא בחוזה עבודה: "${clauseText}"`,
          json: true,
          maxTokens: 16000,
        });
        const parsed = JSON.parse(unwrapJson(aiRes.text));
        if (!parsed || typeof parsed !== "object" || !["low", "medium", "high"].includes(String((parsed as any).risk_level))) {
          throw new Error("Invalid JSON structure from Claude for contract clause analysis");
        }
        return Response.json(parsed);
      } catch (err: any) {
        console.error("[contract-construction] Claude clause analysis failed:", err);
        await noteGeminiFailure(env, err, "חוזה עבודה בבנייה — ניתוח סעיף", (args) => notifyOpsRecipients(env, args)).catch(() => undefined);
        if (env.DB) {
          await logEvent(env.DB, {
            serviceType: "contract_construction",
            eventType: "AI_ANALYSIS_FAILED",
            actorType: "system",
            metadata: { error: String(err?.message || err).slice(0, 300), route: path },
          }).catch(() => undefined);
        }
        return Response.json(
          { error: "לא הצלחנו לנתח את הסעיף כרגע. התראה נשלחה לצוות — אנא נסו שוב בעוד מספר דקות." },
          { status: 502 },
        );
      }
    }

    if (path === "/api/services/flight-compensation/calculate" && method === "POST") {
      try {
        const body = (await request.json().catch(() => ({}))) as Partial<FlightCompensationInput>;
        const validation = validateFlightCompensationInput(body, { requireDelayHours: false });
        if (!validation.ok) {
          return Response.json({ success: false, error: validation.errorHe, code: validation.code, field: validation.field }, { status: 400 });
        }
        const calculation = calculateFlightCompensation(body);
        return Response.json({
          success: true,
          calculation,
        });
      } catch (err: any) {
        return Response.json({ error: err.message || "שגיאה בחישוב הפיצוי" }, { status: 500 });
      }
    }

    if (path === "/api/services/flight-compensation/preview" && method === "POST") {
      try {
        const body = (await request.json().catch(() => ({}))) as FlightCompensationInput;
        if (!body || !body.airlineName || !body.flightNumber) {
          return Response.json({ error: "חסרים פרטי טיסה חיוניים ליצירת תצוגה מקדימה" }, { status: 400 });
        }
        const validation = validateFlightCompensationInput(body, { requireDelayHours: true });
        if (!validation.ok) {
          return Response.json({ success: false, error: validation.errorHe, code: validation.code, field: validation.field }, { status: 400 });
        }
        // Cut server-side: only title, subject, amount summary and the first paragraph leave here.
        const doc = buildFlightPreview(body);
        return Response.json({
          success: true,
          doc: { title: doc.title, subject: doc.subject, text: doc.text, htmlContent: doc.htmlContent },
        });
      } catch (err: any) {
        return Response.json({ error: err.message || "שגיאה ביצירת תצוגה מקדימה" }, { status: 500 });
      }
    }

    if ((path === "/api/submit-flight-compensation" || path === "/api/services/flight-compensation/submit") && method === "POST") {
      try {
        const body = (await request.json().catch(() => ({}))) as any;
        const selfHelpAck = Boolean(body.selfHelpAck || body.tosAccepted);
        if (!selfHelpAck) {
          return Response.json(
            { error: "חובה לאשר כי השירות הינו כלי עזר טכנולוגי (Self-Help) בהתאם לתקנון האתר." },
            { status: 400 },
          );
        }

        const fullName = body.passenger?.fullName?.trim() || body.fullName?.trim();
        const email = body.passenger?.email?.trim() || body.email?.trim();
        const phone = body.passenger?.phone?.trim() || body.phone?.trim();
        const flightNumber = body.flightNumber?.trim();
        const airlineName = body.airlineName?.trim();

        if (!fullName || !phone) {
          return Response.json(
            { error: "חסרים פרטי נוסע מלאים (שם מלא ומספר טלפון)." },
            { status: 400 },
          );
        }

        if (!airlineName || !flightNumber) {
          return Response.json(
            { error: "חסרים פרטי טיסה בסיסיים (חברת תעופה ומספר טיסה)." },
            { status: 400 },
          );
        }

        const input: FlightCompensationInput = {
          airlineName,
          flightNumber,
          originAirport: body.originAirport?.trim() || "נתב״ג (TLV)",
          destinationAirport: body.destinationAirport?.trim() || "",
          scheduledFlightDate: body.scheduledFlightDate?.trim() || new Date().toISOString().slice(0, 10),
          eventType: body.eventType || "cancellation",
          actualDelayHours: body.actualDelayHours !== undefined && body.actualDelayHours !== null && String(body.actualDelayHours).trim() !== "" ? Number(body.actualDelayHours) : undefined,
          distanceBracket: body.distanceBracket || "up_to_2000km",
          passengersCount: Math.max(1, Number(body.passengersCount) || 1),
          passenger: {
            fullName,
            idNumber: body.passenger?.idNumber?.trim() || body.idNumber?.trim() || "",
            address: body.passenger?.address?.trim() || body.address?.trim() || "",
            phone,
            email: email || "",
          },
          expenses: body.expenses || {
            foodIls: Number(body.foodExpenses) || 0,
            hotelIls: Number(body.hotelExpenses) || 0,
            alternativeTicketIls: Number(body.alternativeTicketExpenses) || 0,
            otherExpensesIls: Number(body.otherExpenses) || 0,
          },
          documentType: body.documentType === "small_claim" ? "small_claim" : "demand_letter",
          bookingReference: body.bookingReference?.trim() || "",
          freeAccount: body.freeAccount?.trim() || "",
        };

        const validation = validateFlightCompensationInput(input, { requireDelayHours: true });
        if (!validation.ok) {
          return Response.json({ success: false, error: validation.errorHe, code: validation.code, field: validation.field }, { status: 400 });
        }
        const calculation = calculateFlightCompensation(input);
        const doc = buildFlightDocument(input, { isPreview: false });

        const saveFailed = () =>
          Response.json({ error: "לא הצלחנו לשמור את הבקשה. אפשר לנסות שוב בעוד דקה." }, { status: 503 });
        if (!env.DB) return saveFailed();
        let requestId: string;
        {
          try {
            requestId = await createServiceRequest(env.DB, {
              serviceType: "flight_compensation",
              contactName: fullName,
              contactEmail: email || "",
              contactPhone: phone,
              payload: {
                ...input,
                calculation,
                docTitle: doc.title,
                docSubject: doc.subject,
                docText: doc.text,
                docHtml: doc.htmlContent,
                selfHelpAck: true,
                tosAcceptedAt: new Date().toISOString(),
                rawInput: body,
              },
            });
          } catch (dbErr: any) {
            console.error("DB error creating flight compensation service request:", dbErr);
            return saveFailed();
          }
        }

        // The full document is stored server-side and served only after payment.
        return Response.json({
          success: true,
          requestId,
          calculation,
        });
      } catch (err: any) {
        return Response.json({ error: err.message || "שגיאה בעיבוד בקשת הפיצוי" }, { status: 500 });
      }
    }

    if ((path === "/api/services/flight-compensation/document" || path === "/api/services/flight-compensation/download") && method === "GET") {
      try {
        const accept = request.headers.get("Accept") || "";
        const wantsHtml = /text\/html/i.test(accept) && !/application\/json/i.test(accept);
        const isCheck = url.searchParams.get("check") === "1";
        const closed = (status: 402 | 404, body: { error: string; needsPayment?: boolean }) =>
          wantsHtml && !isCheck
            ? new Response(renderFlightGatePage(body.error), { status, headers: { "Content-Type": "text/html; charset=utf-8", ...FLIGHT_DOC_HEADERS } })
            : Response.json(body, { status });
        let id = url.searchParams.get("id") || url.searchParams.get("requestId") || "";
        const linkToken = url.searchParams.get("token");
        if (linkToken && env.DB) id = (await resolveSecureLink(env.DB, linkToken)) || "";
        if (!id) {
          return Response.json({ error: "חסר מזהה מסמך" }, { status: 400 });
        }
        if (!isServiceRequestId(id) || !env.DB) {
          return isCheck ? Response.json({ paid: false }) : closed(404, { error: "המסמך לא נמצא במערכת" });
        }
        const req = await getServiceRequest(env.DB, id);
        // Paywall: the stored document is served only for a paid flight-compensation request.
        const gate = gateFlightDocument(req);
        if (isCheck) return Response.json({ paid: gate.ok }, { headers: { "Cache-Control": "private, no-store" } });
        if (gate.ok) {
          return new Response(gate.html, {
            headers: {
              "Content-Type": "text/html; charset=utf-8",
              "Content-Disposition": `inline; filename="${flightDownloadFilename(id)}"`,
              ...FLIGHT_DOC_HEADERS,
            },
          });
        }
        return closed(gate.status, gate.body);
      } catch (err: any) {
        return Response.json({ error: err.message || "שגיאה באיתור המסמך" }, { status: 500 });
      }
    }

    if (path === "/api/submit-demand-letter-response" && method === "POST") {
      try {
        const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
        if (!body) return Response.json({ error: "גוף בקשה לא תקין." }, { status: 400 });
        const senderName = sanitizeHeaderField(body.senderName, 140);
        const senderClient = sanitizeHeaderField(body.senderClient, 140);
        const letterDate = sanitizeHeaderField(body.letterDate, 40);
        const demandedSum = sanitizeHeaderField(body.demandedSum, 40);
        const userName = sanitizeHeaderField(body.userName, 140);
        const userPhone = sanitizeHeaderField(body.userPhone, 40);
        const userEmail = sanitizeHeaderField(body.userEmail, 150);
        const reasons = typeof body.reasons === "string" ? body.reasons.replace(/[\r\n]+/g, "\n").trim().slice(0, 4000) : "";

        if (!senderName || !senderClient || !letterDate || !userName || !userPhone || !userEmail || reasons.length < 10) {
          return Response.json({ error: "נא למלא את כל שדות החובה ואת הגרסה העובדתית." }, { status: 400 });
        }
        if (!env.DB) {
          return Response.json({ error: "לא הצלחנו לשמור את הבקשה. אפשר לנסות שוב בעוד דקה." }, { status: 503 });
        }

        const sumLine = demandedSum && Number(demandedSum) > 0 ? `<p><strong>הסכום שנדרש במכתב:</strong> ${escapeHtml(demandedSum)} ₪</p>` : "";
        const docHtml = `<!doctype html><html lang="he" dir="rtl"><head><meta charset="utf-8"><title>מענה למכתב התראה — ${escapeHtml(userName)}</title>
<style>@page{size:A4;margin:2cm}body{font-family:Arial,Heebo,sans-serif;line-height:1.7;color:#111;max-width:740px;margin:24px auto;padding:0 16px}h1{font-size:18pt;margin:0 0 6px}h2{font-size:13pt;margin:18px 0 6px}.meta{border:1px solid #cbd5e1;padding:12px 16px;border-radius:8px;margin-bottom:18px}.footer{margin-top:32px;padding-top:12px;border-top:1px solid #cbd5e1;font-size:9pt;color:#64748b}</style></head><body>
<h1>מענה למכתב התראה ודרישת תשלום</h1>
<div class="meta">
  <p><strong>לכבוד:</strong> ${escapeHtml(senderName)} (בשם: ${escapeHtml(senderClient)})</p>
  <p><strong>מאת:</strong> ${escapeHtml(userName)} · טלפון: ${escapeHtml(userPhone)} · דוא״ל: ${escapeHtml(userEmail)}</p>
  <p><strong>הנדון:</strong> מענה למכתבכם מיום ${escapeHtml(letterDate)}</p>
  ${sumLine}
</div>
<h2>1. התייחסות עובדתית</h2>
<p>${escapeHtml(reasons).replace(/\n/g, "<br>")}</p>
<h2>2. שמירת זכויות</h2>
<p>מכתב זה נמסר מבלי לפגוע בכל טענה, זכות או הגנה העומדות למרש/ה החתום/ה מטה על פי כל דין, ואינו מהווה הודאה בחבות או בסכום כלשהו.</p>
<p style="margin-top:28px">בכבוד רב,<br><strong>${escapeHtml(userName)}</strong></p>
<div class="footer">מסמך זה הופק באמצעות כלי עזר טכנולוגי לשימוש עצמי (Self-Help) על בסיס העובדות שמסר המשתמש בלבד, ואינו מהווה ייעוץ משפטי לפי סעיף 20 לחוק לשכת עורכי הדין.</div>
</body></html>`;

        await upsertCustomer(env.DB, { email: userEmail, phone: userPhone });
        const requestId = await createServiceRequest(env.DB, {
          serviceType: "demand_letter_response",
          contactName: userName,
          contactEmail: userEmail,
          contactPhone: userPhone,
          payload: {
            senderName,
            senderClient,
            letterDate,
            demandedSum,
            reasons,
            docTitle: "מענה למכתב התראה ודרישת תשלום",
            docHtml,
            selfHelpAck: true,
            tosAcceptedAt: new Date().toISOString(),
          },
        });
        await updateServiceRequestStatus(env.DB, requestId, "AWAITING_PAYMENT");
        return Response.json({ ok: true, success: true, requestId });
      } catch (err: any) {
        return Response.json({ error: err?.message || "שגיאה בשמירת הבקשה" }, { status: 500 });
      }
    }

    if (path === "/api/services/demand-letter-response/download" && method === "GET") {
      const linkToken = url.searchParams.get("token");
      const id = linkToken && env.DB ? (await resolveSecureLink(env.DB, linkToken)) || "" : url.searchParams.get("id") || url.searchParams.get("requestId") || "";
      if (!id || !isServiceRequestId(id) || !env.DB) {
        return Response.json({ error: "המסמך לא נמצא במערכת" }, { status: 404 });
      }
      const sr = await getServiceRequest(env.DB, id);
      if (!sr || sr.service_type !== "demand_letter_response") {
        return Response.json({ error: "המסמך לא נמצא במערכת" }, { status: 404 });
      }
      if (!["PAID", "COMPLETED", "IN_PROGRESS", "WAITING_FOR_CLIENT"].includes(sr.status)) {
        return Response.json({ error: "נדרש אישור תשלום לפני פתיחת המסמך" }, { status: 402 });
      }
      let docHtml = "";
      try {
        const parsed = JSON.parse(sr.payload_json || "{}");
        if (typeof parsed.docHtml === "string") docHtml = parsed.docHtml;
      } catch {}
      if (!docHtml) return Response.json({ error: "תוכן המסמך חסר" }, { status: 404 });
      return new Response(docHtml, {
        headers: {
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "private, no-store",
        },
      });
    }

    if (path === "/api" || path.startsWith("/api/")) {
      return Response.json({ error: "נתיב API לא נמצא." }, { status: 404 });
    }

    const assetRes = await env.ASSETS.fetch(request);
    if (assetRes.status === 404 && method === "GET" && env.DB && /^\/blog\/[^/]+\/?$/.test(path)) {
      const slug = path.replace(/^\/blog\/|\/$/g, "");
      const published = await getPublishedStudioArticle(env.DB, slug).catch(() => null);
      if (published) {
        return new Response(renderPublishedStudioArticleHtml(published), { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
      }
    }
    if (assetRes.status === 200 && method === "GET" && env.DB && path === "/sitemap-0.xml") {
      const publishedSlugs = await listPublishedStudioSlugs(env.DB).catch(() => []);
      if (publishedSlugs.length > 0) {
        let xml = await assetRes.text();
        const extra = publishedSlugs.filter((x) => !xml.includes(`/blog/${x.slug}/`)).map((x) => `<url><loc>https://al-haasfalt.com/blog/${encodeURIComponent(x.slug)}/</loc></url>`).join("");
        if (extra && xml.includes("</urlset>")) xml = xml.replace("</urlset>", `${extra}</urlset>`);
        return new Response(xml, { status: 200, headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "no-cache" } });
      }
    }
    if (assetRes.status === 200 && method === "GET" && (path === "/blog/" || path === "/blog")) {
      try {
        const pubArticles = await listPublishedStudioArticles(env.DB);
        if (pubArticles.length > 0) {
          let blogHtml = await assetRes.text();
          const cards = renderPublishedStudioCardsHtml(pubArticles);
          blogHtml = blogHtml.replace(/(<div[^>]*id="blog-grid"[^>]*>)/, `$1<!-- data-studio-blog-inject -->${cards}`);
          return new Response(blogHtml, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
        }
      } catch {}
    }
    if (assetRes.status === 200 && method === "GET" && (path === "/shetach/jobs/" || path === "/shetach/jobs")) {
      const sheetUrl = (env.JOBS_SHEET_CSV_URL ?? "").trim();
      if (sheetUrl) {
        try {
          const jobsRes = await fetch(sheetUrl, { method: "GET", redirect: "follow", headers: { Accept: "text/csv,text/plain,*/*" }, cf: { cacheTtl: 3600, cacheEverything: true } } as RequestInit);
          if (jobsRes.ok) {
            const jobs = parseJobsCsv(await jobsRes.text());
            if (jobs.length > 0) {
              let html = await assetRes.text();
              const latestHe = formatJobDateHe(jobs[0]?.published_at);
              const escHtml = (v: string) => String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
              const cardsHtml = jobs.slice(0, 20).map((j) => {
                const fresh = isFreshJob(j.published_at) ? `<span class="inline-flex items-center px-2.5 py-1 rounded-full bg-[#3F4A28] text-white font-extrabold text-xs shrink-0">חדש</span>` : "";
                const pubHe = formatJobDateHe(j.published_at);
                const meta = [cleanCompanyField(j.company_field), j.role, pubHe ? `פורסם ב-${pubHe}` : ""].filter(Boolean).join(" · ");
                return `<article class="job-card bg-white border border-[#d9d4cb] border-t-[6px] border-t-[#3F4A28] rounded-[10px] p-5 space-y-3"><div class="flex flex-wrap items-start justify-between gap-2"><h2 class="text-xl font-extrabold text-[#1b1d21] m-0">${escHtml(j.title)}</h2><div class="flex flex-wrap items-center gap-1.5 shrink-0">${fresh}<span class="inline-flex items-center px-3 py-1 rounded-full bg-[#EEF0E6] text-[#3F4A28] font-extrabold text-xs shrink-0">${escHtml(j.region)}</span></div></div><p class="text-sm font-semibold text-[#4b4f57] m-0">${escHtml(meta)}</p><div class="flex flex-wrap gap-2.5 pt-1"><a href="/services/cv-custom/?job=${encodeURIComponent(j.id)}&amp;lang=he" class="job-btn inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[8px] bg-[#3F4A28] text-white font-extrabold text-sm no-underline">התאם קורות חיים למשרה הזו</a><a href="${escHtml(j.source_url)}" target="_blank" rel="noopener nofollow" class="job-btn inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[8px] border-2 border-[#3F4A28] bg-white text-[#3F4A28] font-extrabold text-sm no-underline">למשרה בדרושים</a></div></article>`;
              }).join("");
              html = html.replace(/<span id="jobs-count"[^>]*>—<\/span>/, `<span id="jobs-count">${jobs.length}</span>`);
              if (latestHe) html = html.replace(/<p id="jobs-last-updated"[^>]*><\/p>/, `<p id="jobs-last-updated" class="text-xs font-bold text-[#3F4A28] mt-2 mb-0">עודכן לאחרונה: ${escHtml(latestHe)}</p>`);
              html = html.replace(/<p[^>]*>\s*טוענים משרות שטח עדכניות…\s*<\/p>/, cardsHtml);
              return new Response(html, { status: 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-cache" } });
            }
          }
        } catch {}
      }
    }
    // SEO (18.12.2026): "/page" -> "/page/" is permanent. The asset layer answers 307; search engines need 301.
    if ((assetRes.status === 307 || assetRes.status === 308) && (method === "GET" || method === "HEAD")) {
      const loc = assetRes.headers.get("Location");
      if (loc) {
        const to = new URL(loc, request.url);
        if (to.origin === url.origin && to.pathname === `${path}/`) {
          if (!to.search && url.search) to.search = url.search;
          return Response.redirect(to.toString(), 301);
        }
      }
    }
    const newHeaders = new Headers(assetRes.headers);
    const contentType = newHeaders.get("Content-Type") || "";
    if (contentType === "text/html") {
      newHeaders.set("Content-Type", "text/html; charset=utf-8");
    }
    if (path.startsWith("/_astro/")) {
      newHeaders.set("Cache-Control", "public, max-age=31536000, immutable");
    } else if (contentType.includes("text/html")) {
      newHeaders.set("Cache-Control", "no-cache");
    }
    newHeaders.set("Strict-Transport-Security", "max-age=31536000; includeSubDomains; preload");
    newHeaders.set("X-Frame-Options", "SAMEORIGIN");
    newHeaders.set("X-Content-Type-Options", "nosniff");
    newHeaders.set("Referrer-Policy", "strict-origin-when-cross-origin");
    newHeaders.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    newHeaders.set(
      "Content-Security-Policy",
      "default-src 'self'; img-src 'self' data: blob: https:; media-src 'self' blob:; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' data: https://fonts.gstatic.com; script-src 'self' 'unsafe-inline' 'unsafe-eval' https://static.cloudflareinsights.com https://www.paypal.com https://www.sandbox.paypal.com https://challenges.cloudflare.com https://www.googletagmanager.com https://www.clarity.ms https://scripts.clarity.ms; connect-src 'self' https:; frame-src 'self' https://www.paypal.com https://www.sandbox.paypal.com https://challenges.cloudflare.com; frame-ancestors 'self';"
    );
    return new Response(assetRes.body, {
      status: assetRes.status,
      statusText: assetRes.statusText,
      headers: newHeaders,
    });
  },
};

export default worker;
