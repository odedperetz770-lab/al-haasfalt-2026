import type { BusinessImportRecord } from "./import-pipeline";
import type { CandidateFieldEvidence, RawResearchRecord, ResearchSourceType } from "./research-record";

export interface ResearchValidationError {
  code: string;
  message: string;
  recordIndex?: number;
  field?: keyof RawResearchRecord;
}

export interface ResearchSourceIdentifier {
  sourceType: ResearchSourceType;
  value: string;
}

export interface ResearchCandidate {
  record: BusinessImportRecord;
  evidence: CandidateFieldEvidence[];
  sourceIdentifiers: ResearchSourceIdentifier[];
  incomplete: boolean;
  ambiguous: boolean;
  flags: string[];
}

export interface ResearchAdapterResult {
  candidates: ResearchCandidate[];
  errors: ResearchValidationError[];
}

/** External-provider SDK types remain behind this generic boundary. */
export interface ResearchIngestionAdapter<TRaw = unknown> {
  readonly sourceType: ResearchSourceType;
  normalize(input: TRaw): RawResearchRecord[];
  ingest(input: TRaw): ResearchAdapterResult | Promise<ResearchAdapterResult>;
}
