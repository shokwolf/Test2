export type CorrespondenceDirection = 'incoming' | 'outgoing' | 'internal';

export type DocumentKind =
  | 'official_letter'
  | 'admin_order'
  | 'ministerial_order'
  | 'diwan_order'
  | 'circular'
  | 'memo'
  | 'minutes'
  | 'contract'
  | 'petition'
  | 'thanks_letter'
  | 'leave_notice'
  | 'decree';

export type PriorityLevel = 'normal' | 'urgent' | 'immediate';

export type SecurityLevel =
  | 'normal'
  | 'restricted'
  | 'secret'
  | 'top_secret'
  | 'personal_secret';

export type WorkflowStatus =
  | 'registered'
  | 'in_progress'
  | 'awaiting_reply'
  | 'completed'
  | 'archived';

export type ActionRequired =
  | 'for_info'
  | 'for_action'
  | 'for_reply'
  | 'for_approval'
  | 'for_archive';

export type DeliveryMethod =
  | 'courier'
  | 'hand'
  | 'official_mail'
  | 'electronic'
  | 'email';

export type AttachmentKind =
  | 'pdf'
  | 'word'
  | 'excel'
  | 'powerpoint'
  | 'image'
  | 'text'
  | 'archive'
  | 'other';

export interface AttachmentRecord {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  extension: string;
  kind: AttachmentKind;
  extractedText?: string;
  diskRelativePath?: string;
  addedAt: string;
}

export interface MarginNote {
  id: string;
  author: string;
  targetDepartment: string;
  text: string;
  date: string;
}

export interface AuditEntry {
  id: string;
  timestamp: string;
  action: string;
  actor: string;
  notes?: string;
}

export interface CorrespondenceRecord {
  id: string;
  registryNumber: string;
  direction: CorrespondenceDirection;
  documentNumber: string;
  documentDate: string;
  registrationDate: string;
  senderEntity: string;
  recipientEntity: string;
  signatoryName: string;
  registeredBy: string;
  subject: string;
  summary: string;
  classification: string;
  documentKind: DocumentKind;
  keywords: string[];
  priority: PriorityLevel;
  security: SecurityLevel;
  status: WorkflowStatus;
  actionRequired: ActionRequired;
  deliveryMethod?: DeliveryMethod;
  folderType?: 'subject' | 'personnel';
  employeeName?: string;
  employeeCode?: string;
  folderPageNumber?: string;
  margins?: MarginNote[];
  dueDate?: string;
  linkedRecordId?: string;
  linkedDocumentRef?: string;
  physicalLocation?: string;
  retentionYears?: number;
  attachments: AttachmentRecord[];
  auditLog: AuditEntry[];
  createdAt: string;
  updatedAt: string;
  isDemo?: boolean;
}

export interface StorageStats {
  indexedDbUsedBytes: number;
  indexedDbQuotaBytes: number;
  isFileSystemSupported: boolean;
  linkedFolderName: string | null;
  folderPermissionState: 'granted' | 'prompt' | 'denied' | 'none';
  totalRecords: number;
  totalFiles: number;
  totalAttachmentsBytes: number;
}

export interface ArchiveFilters {
  query: string;
  direction: 'all' | CorrespondenceDirection;
  status: 'all' | WorkflowStatus | 'overdue';
  classification: string;
  priority: 'all' | PriorityLevel;
  security: 'all' | SecurityLevel;
  fileKind: 'all' | AttachmentKind;
  year: string;
  dateFrom: string;
  dateTo: string;
  entityFilter: string;
}

export type AppLanguage = 'ar' | 'en';
export type NumeralSystem = 'latn' | 'arab';

export interface AppSettings {
  departmentName: string;
  ministryName: string;
  defaultEmployeeName: string;
  showHijriDates: boolean;
  language?: AppLanguage;
  numeralSystem?: NumeralSystem;
}
