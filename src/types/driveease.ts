export type PageId =
  | 'home'
  | 'services'
  | 'apply'
  | 'applications'
  | 'documents'
  | 'payments'
  | 'appointments'
  | 'journey'
  | 'help'
  | 'settings';

export type ServiceCategory =
  | 'learners'
  | 'driving'
  | 'renewal'
  | 'duplicate'
  | 'address'
  | 'other';

export type DocumentStatus =
  | 'Not Uploaded'
  | 'Uploaded'
  | 'Under Review'
  | 'Accepted'
  | 'Action Required';

export type JourneyStageStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Completed'
  | 'Action Required'
  | 'Awaiting Official Update';

export type PaymentStatus = 'Pending' | 'Successful' | 'Failed';

export interface StateInfo {
  code: string;
  name: string;
  contactlessAadhaarNote: string;
  stateSpecificNotice: string;
  rtos: RtoInfo[];
}

export interface RtoInfo {
  code: string;
  name: string;
  city: string;
  hours: string;
  testTrackNote: string;
}

export interface LicenceService {
  id: string;
  category: ServiceCategory;
  name: string;
  shortTitle: string;
  summary: string;
  simpleSummary: string;
  intendedFor: string;
  eligibility: string[];
  requiredDocuments: string[];
  officialProcessSteps: string[];
  baseFeeNote: string;
  estimatedBaseFee: number;
  stateVariationNote: string;
  iconKey: string;
  isContactlessEligible?: boolean;
  journeyTemplate: JourneyTemplateKey;
}

export type JourneyTemplateKey =
  | 'learners'
  | 'driving'
  | 'renewal'
  | 'duplicate'
  | 'address'
  | 'other';

export type LocalValidationState = 'valid' | 'warning' | 'invalid' | 'missing' | 'pending_review';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error' | 'offline';

export interface DocumentItem {
  id: string;
  applicationId: string;
  category: string;
  title: string;
  description: string;
  simpleDescription: string;
  required: boolean;
  acceptedFormats: string[];
  maxSizeLabel: string;
  maxSizeBytes?: number;
  minSizeBytes?: number;
  requirementReason?: string;
  isPrototypeRule?: boolean;
  status: DocumentStatus;
  fileName?: string;
  fileSize?: string;
  fileSizeBytes?: number;
  fileType?: string;
  fileHash?: string;
  previewUrl?: string;
  uploadedAt?: string;
  reviewerNote?: string;
  preparationTip: string;
  validationState?: LocalValidationState;
  validationIssues?: string[];
  validationWarnings?: string[];
  lastError?: string;
}

export interface FileValidationResult {
  valid: boolean;
  severity: 'valid' | 'warning' | 'invalid';
  issues: string[];
  warnings: string[];
  fingerprint: string;
  sizeBytes: number;
  sizeLabel: string;
}

export interface DocumentReadinessItem {
  doc: DocumentItem;
  bucket: 'ready' | 'attention' | 'missing' | 'invalid';
  issues: string[];
  warnings: string[];
}

export interface DocumentReadinessSummary {
  totalCount: number;
  requiredCount: number;
  optionalCount: number;
  uploadedCount: number;
  validatedCount: number;
  pendingReviewCount: number;
  missingCount: number;
  invalidCount: number;
  optionalMissingCount: number;
  readinessPct: number;
  isReadyForSubmission: boolean;
  blockingIssues: string[];
  items: DocumentReadinessItem[];
  hasPrototypeRules: boolean;
}

export interface FeeLineItem {
  id: string;
  label: string;
  statutoryRef: string;
  amount: number;
  note?: string;
}

export interface PaymentRecord {
  id: string;
  applicationId: string;
  referenceNumber: string;
  status: PaymentStatus;
  date: string;
  method: string;
  totalAmount: number;
  items: FeeLineItem[];
  isDemo: boolean;
  note: string;
  retryOfId?: string;
}

export interface AppointmentRecord {
  id: string;
  applicationId: string;
  purpose: string;
  rtoCode: string;
  rtoName: string;
  date: string;
  timeSlot: string;
  status: 'Confirmed' | 'Pending Slot' | 'Rescheduled' | 'Cancelled' | 'Completed';
  bookingRef: string;
  isDemo: boolean;
  checklist: string[];
}

export interface JourneyStage {
  id: string;
  stepNumber: number;
  title: string;
  status: JourneyStageStatus;
  lastUpdated?: string;
  shortExplanation: string;
  responsibleParty: string;
  nextAction: string;
  instructions: string[];
}

export interface ApplicationFormData {
  fullName: string;
  dateOfBirth: string;
  gender: string;
  relationType: string;
  relationName: string;
  mobile: string;
  email: string;
  bloodGroup: string;
  qualification: string;
  presentAddress: string;
  city: string;
  pincode: string;
  vehicleClasses: string[];
  existingLicenceNumber: string;
  existingLicenceExpiry: string;
  changeReason: string;
  selfDeclarationAccepted: boolean;
  organDonorInterest: string;
}

export interface ApplicationRecord {
  id: string;
  referenceNumber: string;
  serviceId: string;
  serviceName: string;
  category: ServiceCategory;
  stateCode: string;
  stateName: string;
  rtoCode: string;
  rtoName: string;
  status:
    | 'Draft'
    | 'Submitted (Prototype)'
    | 'In Review (Demo)'
    | 'Action Required (Demo)'
    | 'Awaiting Test (Demo)'
    | 'Completed (Demo)';
  isDemo: boolean;
  currentWizardStep: number;
  createdAt: string;
  updatedAt: string;
  lastSavedAt?: string;
  formData: ApplicationFormData;
  stages: JourneyStage[];
}

export interface FaqItem {
  id: string;
  category: 'applications' | 'documents' | 'payments' | 'appointments' | 'tracking';
  question: string;
  answer: string;
  simpleAnswer: string;
}

export interface TourStep {
  id: string;
  targetId: string;
  page: PageId;
  title: string;
  description: string;
  iconName: 'home' | 'compass' | 'file-text' | 'folder' | 'credit-card' | 'route' | 'help-circle';
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export interface UserProfile {
  fullName: string;
  email: string;
  mobile: string;
  defaultStateCode: string;
  defaultRtoCode: string;
}

export interface NotificationPreferences {
  applicationUpdates: boolean;
  documentAlerts: boolean;
  appointmentReminders: boolean;
  paymentReceipts: boolean;
}

export type TourStatus = 'welcome' | 'active' | 'completed' | 'skipped';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}
