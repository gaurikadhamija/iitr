import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { LICENCE_SERVICES, buildJourneyStages } from '../data/officialData';
import type {
  AppointmentRecord,
  ApplicationRecord,
  DocumentItem,
  DocumentStatus,
  PaymentRecord,
  ServiceCategory,
  UserProfile,
} from '../types/driveease';

function requireDb() {
  if (!db) {
    throw new Error('Cloud storage is unavailable in standalone offline mode.');
  }
  return db;
}

const DEFAULT_CHECKLIST = [
  'Printed application acknowledgement & payment receipt',
  'Original valid ID proof / Learner’s Licence',
  'Vehicle papers (RC, Insurance, PUC) and L-plate for skill tests',
  'Arrive 20–30 minutes prior to slot time',
];

function sanitizeString(value: unknown, maxLen: number, fallback = ''): string {
  const str = typeof value === 'string' ? value.trim() : fallback;
  return str.slice(0, maxLen);
}

function sanitizeId(value: string): string {
  const cleaned = value.replace(/[^a-zA-Z0-9_-]/g, '-').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function sanitizeNumber(value: unknown, min: number, max: number, fallback = 0): number {
  const num = typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  return Math.max(min, Math.min(max, num));
}

function sanitizeStringList(value: unknown, maxItems = 6, maxLen = 40): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

function timestampToIsoDate(ts: unknown): string {
  if (ts && typeof ts === 'object' && 'toDate' in ts && typeof (ts as Timestamp).toDate === 'function') {
    return (ts as Timestamp).toDate().toISOString().slice(0, 10);
  }
  if (typeof ts === 'string' && ts.length >= 10) {
    return ts.slice(0, 10);
  }
  return new Date().toISOString().slice(0, 10);
}

export interface RemoteUserProfile extends UserProfile {
  hasCompletedTour: boolean;
  simpleMode: boolean;
}

export interface RemoteWorkspace {
  profile: RemoteUserProfile | null;
  applications: ApplicationRecord[];
  documents: DocumentItem[];
  payments: PaymentRecord[];
  appointments: AppointmentRecord[];
}

export async function fetchUserWorkspace(uid: string): Promise<RemoteWorkspace> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const profilePath = `users/${safeUid}`;
  const appsPath = `users/${safeUid}/applications`;
  const docsPath = `users/${safeUid}/documents`;
  const paysPath = `users/${safeUid}/payments`;
  const aptsPath = `users/${safeUid}/appointments`;

  let profile: RemoteUserProfile | null = null;
  try {
    const profileSnap = await getDoc(doc(firestore, 'users', safeUid));
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      profile = {
        fullName: sanitizeString(data.fullName, 120),
        email: sanitizeString(data.email, 180),
        mobile: sanitizeString(data.mobile, 20),
        defaultStateCode: sanitizeString(data.defaultStateCode, 6, 'DL') || 'DL',
        defaultRtoCode: sanitizeString(data.defaultRtoCode, 12, 'DL-03') || 'DL-03',
        hasCompletedTour: Boolean(data.hasCompletedTour),
        simpleMode: Boolean(data.simpleMode),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, profilePath);
  }

  let applications: ApplicationRecord[] = [];
  try {
    const q = query(collection(firestore, 'users', safeUid, 'applications'), where('ownerId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    applications = snap.docs
      .map((d) => mapRemoteApplication(d.data()))
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, appsPath);
  }

  let documents: DocumentItem[] = [];
  try {
    const q = query(collection(firestore, 'users', safeUid, 'documents'), where('ownerId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    documents = snap.docs.map((d) => mapRemoteDocument(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, docsPath);
  }

  let payments: PaymentRecord[] = [];
  try {
    const q = query(collection(firestore, 'users', safeUid, 'payments'), where('ownerId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    payments = snap.docs.map((d) => mapRemotePayment(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, paysPath);
  }

  let appointments: AppointmentRecord[] = [];
  try {
    const q = query(collection(firestore, 'users', safeUid, 'appointments'), where('ownerId', '==', safeUid), limit(50));
    const snap = await getDocs(q);
    appointments = snap.docs.map((d) => mapRemoteAppointment(d.data()));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, aptsPath);
  }

  return { profile, applications, documents, payments, appointments };
}

function mapRemoteApplication(data: Record<string, unknown>): ApplicationRecord {
  const serviceId = sanitizeString(data.serviceId, 48, LICENCE_SERVICES[0].id);
  const service = LICENCE_SERVICES.find((s) => s.id === serviceId) || LICENCE_SERVICES[0];
  const stateName = sanitizeString(data.stateName, 80, 'Delhi');
  const rtoName = sanitizeString(data.rtoName, 120, 'Delhi South');
  const completedStageCount = sanitizeNumber(data.completedStageCount, 0, 12, 0);

  const stages = buildJourneyStages(service.journeyTemplate, {
    stateName,
    rtoName,
    isContactless: service.isContactlessEligible,
  }).map((st, idx) =>
    idx < completedStageCount
      ? { ...st, status: 'Completed' as const, lastUpdated: 'Recorded' }
      : idx === completedStageCount
      ? { ...st, status: 'In Progress' as const, lastUpdated: 'Current step' }
      : { ...st, status: 'Not Started' as const }
  );

  const rawCategory = sanitizeString(data.category, 20, service.category) as ServiceCategory;
  const validCategories: ServiceCategory[] = ['learners', 'driving', 'renewal', 'duplicate', 'address', 'other'];
  const category = validCategories.includes(rawCategory) ? rawCategory : service.category;

  const rawStatus = sanitizeString(data.status, 40, 'Draft') as ApplicationRecord['status'];
  const validStatuses: ApplicationRecord['status'][] = [
    'Draft',
    'Submitted (Prototype)',
    'In Review (Demo)',
    'Action Required (Demo)',
    'Awaiting Test (Demo)',
  ];
  const status = validStatuses.includes(rawStatus) ? rawStatus : 'Draft';

  return {
    id: sanitizeString(data.id, 128),
    referenceNumber: sanitizeString(data.referenceNumber, 48),
    serviceId: service.id,
    serviceName: sanitizeString(data.serviceName, 120, service.name),
    category,
    stateCode: sanitizeString(data.stateCode, 6, 'DL'),
    stateName,
    rtoCode: sanitizeString(data.rtoCode, 12, 'DL-03'),
    rtoName,
    status,
    isDemo: Boolean(data.isDemo),
    currentWizardStep: sanitizeNumber(data.currentWizardStep, 0, 8, 1),
    createdAt: timestampToIsoDate(data.createdAt),
    updatedAt: timestampToIsoDate(data.updatedAt),
    formData: {
      fullName: sanitizeString(data.fullName, 120),
      dateOfBirth: sanitizeString(data.dateOfBirth, 20),
      gender: sanitizeString(data.gender, 40),
      relationType: sanitizeString(data.relationType, 40),
      relationName: sanitizeString(data.relationName, 120),
      mobile: sanitizeString(data.mobile, 20),
      email: sanitizeString(data.email, 180),
      bloodGroup: sanitizeString(data.bloodGroup, 12),
      qualification: sanitizeString(data.qualification, 80),
      presentAddress: sanitizeString(data.presentAddress, 300),
      city: sanitizeString(data.city, 80),
      pincode: sanitizeString(data.pincode, 10),
      vehicleClasses: sanitizeStringList(data.vehicleClasses, 6, 30),
      existingLicenceNumber: sanitizeString(data.existingLicenceNumber, 40),
      existingLicenceExpiry: sanitizeString(data.existingLicenceExpiry, 20),
      changeReason: sanitizeString(data.changeReason, 200),
      selfDeclarationAccepted: Boolean(data.selfDeclarationAccepted),
      organDonorInterest: sanitizeString(data.organDonorInterest, 40),
    },
    stages,
  };
}

function mapRemoteDocument(data: Record<string, unknown>): DocumentItem {
  const statusVal = sanitizeString(data.status, 30, 'Not Uploaded');
  const status: DocumentStatus = statusVal === 'Uploaded' ? 'Uploaded' : 'Not Uploaded';
  const fileName = sanitizeString(data.fileName, 180);
  const fileSize = sanitizeString(data.fileSize, 30);
  const fileType = sanitizeString(data.fileType, 80);
  const uploadedAtLabel = sanitizeString(data.uploadedAtLabel, 40);
  const reviewerNote = sanitizeString(data.reviewerNote, 300);

  return {
    id: sanitizeString(data.id, 128),
    applicationId: sanitizeString(data.applicationId, 128),
    category: sanitizeString(data.category, 60, 'Supporting'),
    title: sanitizeString(data.title, 120, 'Document'),
    description: sanitizeString(data.description, 300),
    simpleDescription: sanitizeString(data.simpleDescription, 240),
    required: Boolean(data.required),
    acceptedFormats: sanitizeStringList(data.acceptedFormats, 6, 20),
    maxSizeLabel: sanitizeString(data.maxSizeLabel, 60),
    status,
    fileName: fileName || undefined,
    fileSize: fileSize || undefined,
    fileType: fileType || undefined,
    uploadedAt: uploadedAtLabel || undefined,
    reviewerNote: reviewerNote || undefined,
    preparationTip: sanitizeString(data.preparationTip, 240),
  };
}

function mapRemotePayment(data: Record<string, unknown>): PaymentRecord {
  const baseFee = sanitizeNumber(data.baseFee, 0, 100000, 0);
  const smartCardFee = sanitizeNumber(data.smartCardFee, 0, 50000, 0);
  const speedPostFee = sanitizeNumber(data.speedPostFee, 0, 50000, 0);
  const totalAmount = sanitizeNumber(data.totalAmount, 0, 100000, baseFee + smartCardFee + speedPostFee);
  const statusRaw = sanitizeString(data.status, 20, 'Pending');
  const status: PaymentRecord['status'] =
    statusRaw === 'Successful' || statusRaw === 'Failed' ? statusRaw : 'Pending';
  const id = sanitizeString(data.id, 128);

  const items = [
    { id: `${id}-base`, label: 'Statutory Licence Fee', statutoryRef: 'CMVR Indicative', amount: baseFee },
    ...(smartCardFee > 0
      ? [{ id: `${id}-sc`, label: 'Smart Card & Service Charge', statutoryRef: 'State Indicative', amount: smartCardFee }]
      : []),
    ...(speedPostFee > 0
      ? [{ id: `${id}-sp`, label: 'Speed Post Dispatch', statutoryRef: 'Postal Indicative', amount: speedPostFee }]
      : []),
  ];

  return {
    id,
    applicationId: sanitizeString(data.applicationId, 128),
    referenceNumber: sanitizeString(data.referenceNumber, 48),
    status,
    date: sanitizeString(data.dateLabel, 40),
    method: sanitizeString(data.method, 80, 'Demo Preview (No Charge)'),
    totalAmount,
    items,
    isDemo: true,
    note: sanitizeString(data.note, 300),
  };
}

function mapRemoteAppointment(data: Record<string, unknown>): AppointmentRecord {
  const statusRaw = sanitizeString(data.status, 24, 'Confirmed');
  const validStatuses: AppointmentRecord['status'][] = ['Confirmed', 'Pending Slot', 'Rescheduled', 'Cancelled'];
  const status = validStatuses.includes(statusRaw as AppointmentRecord['status'])
    ? (statusRaw as AppointmentRecord['status'])
    : 'Confirmed';

  return {
    id: sanitizeString(data.id, 128),
    applicationId: sanitizeString(data.applicationId, 128),
    purpose: sanitizeString(data.purpose, 140),
    rtoCode: sanitizeString(data.rtoCode, 12),
    rtoName: sanitizeString(data.rtoName, 120),
    date: sanitizeString(data.date, 20),
    timeSlot: sanitizeString(data.timeSlot, 40),
    status,
    bookingRef: sanitizeString(data.bookingRef, 48),
    isDemo: true,
    checklist: DEFAULT_CHECKLIST,
  };
}

export async function createUserProfileDoc(uid: string, profile: RemoteUserProfile): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    await setDoc(doc(firestore, 'users', safeUid), {
      uid: safeUid,
      fullName: sanitizeString(profile.fullName, 120),
      email: sanitizeString(profile.email, 180),
      mobile: sanitizeString(profile.mobile, 20),
      defaultStateCode: sanitizeString(profile.defaultStateCode, 6, 'DL') || 'DL',
      defaultRtoCode: sanitizeString(profile.defaultRtoCode, 12, 'DL-03') || 'DL-03',
      hasCompletedTour: Boolean(profile.hasCompletedTour),
      simpleMode: Boolean(profile.simpleMode),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserProfileDoc(uid: string, patch: Partial<RemoteUserProfile>): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.fullName !== undefined) payload.fullName = sanitizeString(patch.fullName, 120);
  if (patch.email !== undefined) payload.email = sanitizeString(patch.email, 180);
  if (patch.mobile !== undefined) payload.mobile = sanitizeString(patch.mobile, 20);
  if (patch.defaultStateCode !== undefined) payload.defaultStateCode = sanitizeString(patch.defaultStateCode, 6, 'DL') || 'DL';
  if (patch.defaultRtoCode !== undefined) payload.defaultRtoCode = sanitizeString(patch.defaultRtoCode, 12, 'DL-03') || 'DL-03';
  if (patch.hasCompletedTour !== undefined) payload.hasCompletedTour = Boolean(patch.hasCompletedTour);
  if (patch.simpleMode !== undefined) payload.simpleMode = Boolean(patch.simpleMode);

  try {
    await updateDoc(doc(firestore, 'users', safeUid), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

function buildApplicationWriteFields(uid: string, app: ApplicationRecord) {
  const completedStageCount = sanitizeNumber(
    app.stages.filter((s) => s.status === 'Completed').length,
    0,
    12,
    0
  );
  return {
    id: sanitizeId(app.id),
    ownerId: sanitizeId(uid),
    referenceNumber: sanitizeString(app.referenceNumber, 48, `DE-DRAFT-${Date.now().toString().slice(-4)}`),
    serviceId: sanitizeString(app.serviceId, 48, LICENCE_SERVICES[0].id),
    serviceName: sanitizeString(app.serviceName, 120, LICENCE_SERVICES[0].name),
    category: app.category,
    stateCode: sanitizeString(app.stateCode, 6, 'DL') || 'DL',
    stateName: sanitizeString(app.stateName, 80, 'Delhi') || 'Delhi',
    rtoCode: sanitizeString(app.rtoCode, 12, 'DL-03') || 'DL-03',
    rtoName: sanitizeString(app.rtoName, 120, 'Delhi South') || 'Delhi South',
    status: app.status,
    isDemo: Boolean(app.isDemo),
    currentWizardStep: sanitizeNumber(app.currentWizardStep, 0, 8, 1),
    completedStageCount,
    fullName: sanitizeString(app.formData.fullName, 120),
    dateOfBirth: sanitizeString(app.formData.dateOfBirth, 20),
    gender: sanitizeString(app.formData.gender, 40),
    relationType: sanitizeString(app.formData.relationType, 40),
    relationName: sanitizeString(app.formData.relationName, 120),
    mobile: sanitizeString(app.formData.mobile, 20),
    email: sanitizeString(app.formData.email, 180),
    bloodGroup: sanitizeString(app.formData.bloodGroup, 12),
    qualification: sanitizeString(app.formData.qualification, 80),
    presentAddress: sanitizeString(app.formData.presentAddress, 300),
    city: sanitizeString(app.formData.city, 80),
    pincode: sanitizeString(app.formData.pincode, 10),
    vehicleClasses: sanitizeStringList(app.formData.vehicleClasses, 6, 30),
    existingLicenceNumber: sanitizeString(app.formData.existingLicenceNumber, 40),
    existingLicenceExpiry: sanitizeString(app.formData.existingLicenceExpiry, 20),
    changeReason: sanitizeString(app.formData.changeReason, 200),
    selfDeclarationAccepted: Boolean(app.formData.selfDeclarationAccepted),
    organDonorInterest: sanitizeString(app.formData.organDonorInterest, 40),
  };
}

export async function saveApplicationDoc(uid: string, app: ApplicationRecord, isNew: boolean): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeAppId = sanitizeId(app.id);
  const path = `users/${safeUid}/applications/${safeAppId}`;
  const fields = buildApplicationWriteFields(safeUid, app);

  try {
    if (isNew) {
      await setDoc(doc(firestore, 'users', safeUid, 'applications', safeAppId), {
        ...fields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const { id: _id, ownerId: _ownerId, isDemo: _isDemo, ...updateFields } = fields;
      void _id;
      void _ownerId;
      void _isDemo;
      await updateDoc(doc(firestore, 'users', safeUid, 'applications', safeAppId), {
        ...updateFields,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function updateApplicationStageCount(uid: string, appId: string, completedStageCount: number): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeAppId = sanitizeId(appId);
  const path = `users/${safeUid}/applications/${safeAppId}`;
  try {
    await updateDoc(doc(firestore, 'users', safeUid, 'applications', safeAppId), {
      completedStageCount: sanitizeNumber(completedStageCount, 0, 12, 0),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteApplicationAndChildren(uid: string, appId: string): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeAppId = sanitizeId(appId);
  const path = `users/${safeUid}/applications/${safeAppId}`;
  try {
    const batch = writeBatch(firestore);
    batch.delete(doc(firestore, 'users', safeUid, 'applications', safeAppId));

    const [docsSnap, paysSnap, aptsSnap] = await Promise.all([
      getDocs(query(collection(firestore, 'users', safeUid, 'documents'), where('ownerId', '==', safeUid), where('applicationId', '==', safeAppId), limit(50))),
      getDocs(query(collection(firestore, 'users', safeUid, 'payments'), where('ownerId', '==', safeUid), where('applicationId', '==', safeAppId), limit(50))),
      getDocs(query(collection(firestore, 'users', safeUid, 'appointments'), where('ownerId', '==', safeUid), where('applicationId', '==', safeAppId), limit(50))),
    ]);

    docsSnap.forEach((d) => batch.delete(d.ref));
    paysSnap.forEach((d) => batch.delete(d.ref));
    aptsSnap.forEach((d) => batch.delete(d.ref));

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createDocumentMetadataBatch(uid: string, items: DocumentItem[]): Promise<void> {
  if (!items.length) return;
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/documents`;
  try {
    const batch = writeBatch(firestore);
    for (const item of items.slice(0, 10)) {
      const safeDocId = sanitizeId(item.id);
      const safeStatus: 'Not Uploaded' | 'Uploaded' = item.status === 'Uploaded' ? 'Uploaded' : 'Not Uploaded';
      batch.set(doc(firestore, 'users', safeUid, 'documents', safeDocId), {
        id: safeDocId,
        ownerId: safeUid,
        applicationId: sanitizeId(item.applicationId),
        category: sanitizeString(item.category, 60, 'Supporting'),
        title: sanitizeString(item.title, 120, 'Document'),
        description: sanitizeString(item.description, 300),
        simpleDescription: sanitizeString(item.simpleDescription, 240),
        required: Boolean(item.required),
        acceptedFormats: sanitizeStringList(item.acceptedFormats, 6, 20),
        maxSizeLabel: sanitizeString(item.maxSizeLabel, 60),
        status: safeStatus,
        fileName: sanitizeString(item.fileName, 180),
        fileSize: sanitizeString(item.fileSize, 30),
        fileType: sanitizeString(item.fileType, 80),
        uploadedAtLabel: sanitizeString(item.uploadedAt, 40),
        reviewerNote: sanitizeString(item.reviewerNote, 300),
        preparationTip: sanitizeString(item.preparationTip, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function upsertDocumentMetadata(uid: string, item: DocumentItem, existsRemotely: boolean): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeDocId = sanitizeId(item.id);
  const path = `users/${safeUid}/documents/${safeDocId}`;
  const safeStatus: 'Not Uploaded' | 'Uploaded' = item.status === 'Uploaded' ? 'Uploaded' : 'Not Uploaded';

  try {
    if (existsRemotely) {
      await updateDoc(doc(firestore, 'users', safeUid, 'documents', safeDocId), {
        status: safeStatus,
        fileName: sanitizeString(item.fileName, 180),
        fileSize: sanitizeString(item.fileSize, 30),
        fileType: sanitizeString(item.fileType, 80),
        uploadedAtLabel: sanitizeString(item.uploadedAt, 40),
        reviewerNote: sanitizeString(item.reviewerNote, 300),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(firestore, 'users', safeUid, 'documents', safeDocId), {
        id: safeDocId,
        ownerId: safeUid,
        applicationId: sanitizeId(item.applicationId),
        category: sanitizeString(item.category, 60, 'Supporting'),
        title: sanitizeString(item.title, 120, 'Document'),
        description: sanitizeString(item.description, 300),
        simpleDescription: sanitizeString(item.simpleDescription, 240),
        required: Boolean(item.required),
        acceptedFormats: sanitizeStringList(item.acceptedFormats, 6, 20),
        maxSizeLabel: sanitizeString(item.maxSizeLabel, 60),
        status: safeStatus,
        fileName: sanitizeString(item.fileName, 180),
        fileSize: sanitizeString(item.fileSize, 30),
        fileType: sanitizeString(item.fileType, 80),
        uploadedAtLabel: sanitizeString(item.uploadedAt, 40),
        reviewerNote: sanitizeString(item.reviewerNote, 300),
        preparationTip: sanitizeString(item.preparationTip, 240),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, existsRemotely ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function createPaymentDemoDoc(uid: string, record: PaymentRecord): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safePayId = sanitizeId(record.id);
  const path = `users/${safeUid}/payments/${safePayId}`;
  const baseFee = sanitizeNumber(record.items[0]?.amount, 0, 100000, 0);
  const smartCardFee = sanitizeNumber(record.items[1]?.amount, 0, 50000, 0);
  const speedPostFee = sanitizeNumber(record.items[2]?.amount, 0, 50000, 0);

  try {
    await setDoc(doc(firestore, 'users', safeUid, 'payments', safePayId), {
      id: safePayId,
      ownerId: safeUid,
      applicationId: sanitizeId(record.applicationId),
      referenceNumber: sanitizeString(record.referenceNumber, 48),
      status: record.status,
      dateLabel: sanitizeString(record.date, 40),
      method: sanitizeString(record.method, 80, 'Demo Preview (No Charge)'),
      totalAmount: sanitizeNumber(record.totalAmount, 0, 100000, baseFee + smartCardFee + speedPostFee),
      baseFee,
      smartCardFee,
      speedPostFee,
      isDemo: true,
      note: sanitizeString(record.note, 300),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function createAppointmentDemoDoc(uid: string, record: AppointmentRecord): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeAptId = sanitizeId(record.id);
  const path = `users/${safeUid}/appointments/${safeAptId}`;

  try {
    await setDoc(doc(firestore, 'users', safeUid, 'appointments', safeAptId), {
      id: safeAptId,
      ownerId: safeUid,
      applicationId: sanitizeId(record.applicationId),
      purpose: sanitizeString(record.purpose, 140),
      rtoCode: sanitizeString(record.rtoCode, 12),
      rtoName: sanitizeString(record.rtoName, 120),
      date: sanitizeString(record.date, 20),
      timeSlot: sanitizeString(record.timeSlot, 40),
      status: record.status,
      bookingRef: sanitizeString(record.bookingRef, 48),
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAppointmentDemoDoc(
  uid: string,
  appointmentId: string,
  patch: { date?: string; timeSlot?: string; status: AppointmentRecord['status'] }
): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeAptId = sanitizeId(appointmentId);
  const path = `users/${safeUid}/appointments/${safeAptId}`;
  const payload: Record<string, unknown> = {
    status: patch.status,
    updatedAt: serverTimestamp(),
  };
  if (patch.date !== undefined) payload.date = sanitizeString(patch.date, 20);
  if (patch.timeSlot !== undefined) payload.timeSlot = sanitizeString(patch.timeSlot, 40);

  try {
    await updateDoc(doc(firestore, 'users', safeUid, 'appointments', safeAptId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteAllUserSubcollections(uid: string): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const collections = ['applications', 'documents', 'payments', 'appointments'] as const;
  try {
    for (const col of collections) {
      const snap = await getDocs(query(collection(firestore, 'users', safeUid, col), where('ownerId', '==', safeUid), limit(50)));
      if (!snap.empty) {
        const batch = writeBatch(firestore);
        snap.docs.forEach((d) => batch.delete(d.ref));
        await batch.commit();
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `users/${safeUid}`);
  }
}

export async function deleteSingleDoc(uid: string, subcollection: 'payments' | 'appointments' | 'documents', docId: string): Promise<void> {
  const firestore = requireDb();
  const safeUid = sanitizeId(uid);
  const safeId = sanitizeId(docId);
  const path = `users/${safeUid}/${subcollection}/${safeId}`;
  try {
    await deleteDoc(doc(firestore, 'users', safeUid, subcollection, safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
