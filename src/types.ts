export type LocationId = 'mongora' | 'pobeda';

export type TabId =
  | 'overview'
  | 'groups'
  | 'parents'
  | 'problems'
  | 'comments'
  | 'plan'
  | 'charts'
  | 'ai';

export type AgeBucket = 'ALL' | '6-8' | '9-11' | '12-14' | '15+';
export type PrivacyFilter = 'ALL' | 'ANON' | 'NAMED';
export type RiskFilter = 'ALL' | 'URGENT' | 'ISSUES' | 'CLEAN';
export type ResolutionStatus = 'open' | 'in_progress' | 'resolved';

export interface LocationInfo {
  id: LocationId;
  name: string;
  shortNote: string;
}

export interface GroupRecord {
  id: string;
  name: string;
  location: LocationId;
  note: string;
  createdAt: string;
}

export interface SurveyDataFields {
  timestamp: string;
  child_name: string;
  child_age: string;
  attitude: string;
  interests: string;
  barriers: string;
  goals: string;
  fb_content: string;
  fb_format: string;
  tutor_respect: string;
  tutor_pace: string;
  tutor_help: string;
  tutor_info: string;
  team_org: string;
  team_comm: string;
  team_overall: string;
  extra_classes: string;
  channel: string;
  comment: string;
  parent_name: string;
  parent_contact: string;
}

export type SurveyFieldKey = keyof SurveyDataFields;

export interface SurveyRecord extends SurveyDataFields {
  id: string;
  location: LocationId;
  groupId: string | null; // null = "Без группы"
  sourceFile: string;
  uploadedAt: string;
  fingerprint: string;
  resolutionStatus?: ResolutionStatus;
  adminNote?: string;
  resolvedAt?: string;
}

export interface FilterState {
  location: 'ALL' | LocationId;
  groupId: 'ALL' | 'UNASSIGNED' | string;
  age: AgeBucket;
  privacy: PrivacyFilter;
  month: 'ALL' | string;
}

export interface FileImportDetail {
  fileName: string;
  status: 'ok' | 'duplicate' | 'error';
  added: number;
  duplicates: number;
  message?: string;
}

export interface ImportSummary {
  totalFiles: number;
  addedRecords: number;
  duplicateRecords: number;
  duplicateFiles: number;
  failedFiles: number;
  details: FileImportDetail[];
}

export interface BackupPayload {
  app: 'kiberone-feedback-analytics';
  version: 2;
  exportedAt: string;
  groups: GroupRecord[];
  surveys: SurveyRecord[];
  planChecks: Record<string, Record<string, boolean>>;
}
