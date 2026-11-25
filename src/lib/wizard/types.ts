export type WizardServiceId =
  | 'cv-polish'
  | 'before-you-sign'
  | 'small-claim'
  | 'driver-shield';

export type StartMethod = 'scratch' | 'upload' | 'paste';

export interface WizardTemplate {
  id: string;
  name: string;
  description: string;
  badge?: string;
  previewClass?: string;
  accentColor: string;
}

export interface WizardField {
  id: string;
  name: string;
  label: string;
  type: 'text' | 'tel' | 'email' | 'select' | 'textarea' | 'radio' | 'file' | 'tags';
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  hint?: string;
  colSpan?: 1 | 2;
  maxLength?: number;
  pattern?: string;
}

export interface WizardStep {
  stepNumber: number;
  title: string;
  shortLabel: string;
  description: string;
  fields: WizardField[];
  ctaLabel?: string;
}

export interface WizardServiceConfig {
  id: WizardServiceId;
  title: string;
  subtitle: string;
  status: 'live' | 'disabled';
  statusNote?: string;
  audience: 'agent' | 'employer' | 'legal';
  priceIls: number;
  priceFormatted: string;
  serviceRequestIdKey: string;
  paypalGateId: string;
  steps: WizardStep[];
  templates: WizardTemplate[];
  atsDomain?: string;
}
