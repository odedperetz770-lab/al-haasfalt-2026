import { findDuplicateCandidates } from "./deduplication";
import { exportPackCsvRows, exportPackCustomerJson, exportPackInternalJson } from "./export-engine";
import { ingestResearchBatch, ingestResearchRecord, normalizeResearchRecord, type ImportEngineContext } from "./import-engine";
import { tryResolveBusinessMaster } from "./master-resolution";
import { buildDatabasePack } from "./pack-builder";
import { evaluateBusinessQuality } from "./quality";
import { createReviewItem } from "./review-queue";

/** Stable facade for application code; implementations remain composable and storage-neutral. */
export const BusinessDatabaseEngine = {
  ingestRecord: ingestResearchRecord,
  ingestBatch: ingestResearchBatch,
  normalize: normalizeResearchRecord,
  findDuplicates: findDuplicateCandidates,
  resolveBusiness: tryResolveBusinessMaster,
  evaluateQuality: evaluateBusinessQuality,
  createReviewItems: createReviewItem,
  buildPack: buildDatabasePack,
  exportPack: {
    internalJson: exportPackInternalJson,
    customerJson: exportPackCustomerJson,
    csvRows: exportPackCsvRows,
  },
} as const;

export type BusinessDatabaseEngineContext = ImportEngineContext;
