import type { ResearchSourceType } from "./research-record";

export type SourceCapability = "business_identity" | "contact" | "address" | "categories" | "social" | "registry_identifier" | "activity_status" | "coordinates";
export interface ResearchSourceDefinition { id: string; label: string; type: ResearchSourceType; defaultConfidence: number; capabilities: readonly SourceCapability[]; enabled: boolean }

export const RESEARCH_SOURCE_REGISTRY: readonly ResearchSourceDefinition[] = [
  { id: "google-business", label: "Google Business / Maps", type: "google", defaultConfidence: 0.75, capabilities: ["business_identity", "contact", "address", "categories", "activity_status", "coordinates"], enabled: false },
  { id: "meta-facebook", label: "Meta / Facebook", type: "facebook", defaultConfidence: 0.6, capabilities: ["business_identity", "contact", "categories", "social", "activity_status"], enabled: false },
  { id: "easy", label: "Easy", type: "easy", defaultConfidence: 0.7, capabilities: ["business_identity", "contact", "address", "categories"], enabled: false },
  { id: "dapei-zahav", label: "Dapei Zahav", type: "yellow-pages", defaultConfidence: 0.7, capabilities: ["business_identity", "contact", "address", "categories"], enabled: false },
  { id: "official-website", label: "Official Website", type: "business-website", defaultConfidence: 0.9, capabilities: ["business_identity", "contact", "address", "categories", "activity_status"], enabled: false },
  { id: "manufacturer-directory", label: "Manufacturer / Distributor Directory", type: "manufacturer-or-distributor", defaultConfidence: 0.88, capabilities: ["business_identity", "contact", "address", "categories", "activity_status"], enabled: false },
  { id: "instagram", label: "Instagram", type: "instagram", defaultConfidence: 0.6, capabilities: ["business_identity", "contact", "categories", "social", "activity_status"], enabled: false },
  { id: "manual", label: "Manual Research", type: "manual-research", defaultConfidence: 0.65, capabilities: ["business_identity", "contact", "address", "categories", "registry_identifier", "activity_status"], enabled: true },
  { id: "csv", label: "CSV Import", type: "manual-research", defaultConfidence: 0.5, capabilities: ["business_identity", "contact", "address", "categories"], enabled: true },
  { id: "json", label: "JSON Import", type: "manual-research", defaultConfidence: 0.5, capabilities: ["business_identity", "contact", "address", "categories"], enabled: true },
];
