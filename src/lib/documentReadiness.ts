import type {
  DocumentItem,
  DocumentReadinessItem,
  DocumentReadinessSummary,
  FileValidationResult,
} from '../types/driveease';

const KB = 1024;

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes >= KB * KB) return `${(bytes / (KB * KB)).toFixed(2)} MB`;
  return `${Math.max(1, Math.round(bytes / KB))} KB`;
}

function formatFromExtensionOrMime(file: File): string {
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'pdf' || file.type === 'application/pdf') return 'PDF';
  if (ext === 'png' || file.type === 'image/png') return 'PNG';
  if (ext === 'jpg' || file.type === 'image/jpeg') return 'JPG';
  if (ext === 'jpeg') return 'JPEG';
  return ext ? ext.toUpperCase() : 'UNKNOWN';
}

/**
 * Checks leading file signature ("magic bytes") so renamed or empty/corrupted
 * files are caught locally before submission.
 */
async function checkFileHeaderIntegrity(file: File, detectedFormat: string): Promise<string | null> {
  if (file.size === 0) {
    return 'This file is empty (0 bytes) and cannot be read. Please export or scan it again.';
  }
  if (typeof file.slice !== 'function') return null;

  try {
    const headerBuf = await file.slice(0, 8).arrayBuffer();
    const bytes = new Uint8Array(headerBuf);
    if (bytes.length < 4) {
      return 'This file appears incomplete or corrupted. Please choose a valid document file.';
    }

    if (detectedFormat === 'PDF') {
      // "%PDF" => 0x25 0x50 0x44 0x46
      const isPdf = bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
      if (!isPdf) {
        return 'This file has a .pdf extension, but its contents do not look like a valid PDF document. Please re-save it as a PDF and try again.';
      }
    } else if (detectedFormat === 'JPG' || detectedFormat === 'JPEG') {
      // JPEG starts with 0xFF 0xD8 0xFF
      const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
      if (!isJpeg) {
        return 'This JPEG image appears corrupted or was renamed from another format. Please upload a valid JPG photo.';
      }
    } else if (detectedFormat === 'PNG') {
      // PNG starts with 0x89 0x50 0x4E 0x47
      const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
      if (!isPng) {
        return 'This PNG image appears corrupted or was renamed from another format. Please upload a valid PNG file.';
      }
    }
  } catch {
    // Non-blocking fallback when browser restricts arrayBuffer reading
    return null;
  }

  return null;
}

/**
 * Computes a lightweight non-sensitive fingerprint for duplicate upload detection.
 */
export function buildFileFingerprint(fileName: string, fileSizeBytes: number): string {
  const normalized = fileName.trim().toLowerCase();
  return `${normalized}::${fileSizeBytes}`;
}

/**
 * Performs comprehensive client-side validation for a document upload.
 * NOTE: Passing these checks ONLY means DriveEase's local file checks passed —
 * it does NOT mean the document is verified by an RTO or government authority.
 */
export async function validateDocumentFile(
  file: File,
  docRule: DocumentItem,
  otherDocsInApp: DocumentItem[]
): Promise<FileValidationResult> {
  const issues: string[] = [];
  const warnings: string[] = [];
  const sizeBytes = file.size;
  const sizeLabel = formatFileSize(sizeBytes);
  const fingerprint = buildFileFingerprint(file.name, sizeBytes);
  const detectedFormat = formatFromExtensionOrMime(file);

  const normalizedAccepted = docRule.acceptedFormats.map((f) => f.toUpperCase());
  const formatAllowed =
    normalizedAccepted.includes(detectedFormat) ||
    (detectedFormat === 'JPG' && normalizedAccepted.includes('JPEG')) ||
    (detectedFormat === 'JPEG' && normalizedAccepted.includes('JPG'));

  if (!formatAllowed) {
    issues.push(
      `Unsupported format (${detectedFormat}). Please upload ${docRule.acceptedFormats.join(', ')}.`
    );
  }

  const maxBytes = docRule.maxSizeBytes ?? 500 * KB;
  if (sizeBytes > maxBytes) {
    issues.push(
      `File is ${sizeLabel}, which exceeds the configured limit of ${formatFileSize(maxBytes)}. Compress or re-scan it at a lower resolution.`
    );
  }

  const minBytes = docRule.minSizeBytes ?? 5 * KB;
  if (sizeBytes > 0 && sizeBytes < minBytes) {
    warnings.push(
      `File is very small (${sizeLabel}). Typical Sarathi guidelines recommend at least ${formatFileSize(minBytes)} so text/face details stay sharp and legible.`
    );
  }

  const integrityIssue = await checkFileHeaderIntegrity(file, detectedFormat);
  if (integrityIssue) {
    issues.push(integrityIssue);
  }

  // Detect duplicate uploads across other slots in the same application
  const duplicate = otherDocsInApp.find((other) => {
    if (other.id === docRule.id) return false;
    if (!other.fileName) return false;
    if (other.fileHash && other.fileHash === fingerprint) return true;
    const sameName = other.fileName.trim().toLowerCase() === file.name.trim().toLowerCase();
    const sameSize =
      typeof other.fileSizeBytes === 'number'
        ? other.fileSizeBytes === sizeBytes
        : other.fileSize === sizeLabel;
    return sameName && sameSize;
  });

  if (duplicate) {
    warnings.push(
      `This file matches "${duplicate.title}" (${duplicate.fileName}). Confirm you didn't accidentally upload the same document twice.`
    );
  }

  const severity: FileValidationResult['severity'] =
    issues.length > 0 ? 'invalid' : warnings.length > 0 ? 'warning' : 'valid';

  return {
    valid: issues.length === 0,
    severity,
    issues,
    warnings,
    fingerprint,
    sizeBytes,
    sizeLabel,
  };
}

/**
 * Parses a human-readable size label like "184 KB" or "1.2 MB" into approximate bytes.
 */
export function parseSizeLabelToBytes(label?: string): number | null {
  if (!label) return null;
  const match = label.trim().match(/^([\d.]+)\s*(kb|mb|b)$/i);
  if (!match) return null;
  const val = parseFloat(match[1]);
  const unit = match[2].toLowerCase();
  if (!Number.isFinite(val)) return null;
  if (unit === 'mb') return Math.round(val * KB * KB);
  if (unit === 'kb') return Math.round(val * KB);
  return Math.round(val);
}

/**
 * Returns service-specific prototype document checklists aligned with the
 * existing LICENCE_SERVICES data. Any illustrative file limits or optionality
 * rules are explicitly tagged with isPrototypeRule: true.
 */
export function getServiceDocumentTemplates(serviceId: string): Omit<DocumentItem, 'applicationId'>[] {
  const ageProof: Omit<DocumentItem, 'applicationId'> = {
    id: 'tpl-age',
    category: 'Identity & Age',
    title: 'Proof of Age',
    description: 'Passport, Birth Certificate, PAN card, or Class 10th Certificate showing your date of birth.',
    simpleDescription: 'One official paper that proves your age (like a passport or school certificate).',
    requirementReason: 'Confirms you meet the minimum statutory age (16+ gearless ≤50cc or 18+ for LMV/MCWG).',
    required: true,
    isPrototypeRule: true,
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * KB,
    status: 'Not Uploaded',
    preparationTip: 'Keep all four corners and the issuing authority stamp clearly visible.',
  };

  const addressProof: Omit<DocumentItem, 'applicationId'> = {
    id: 'tpl-address',
    category: 'Address',
    title: 'Proof of Address',
    description: 'Aadhaar, Passport, Voter ID, or accepted utility/rental document matching your RTO jurisdiction.',
    simpleDescription: 'A document showing your current home address.',
    requirementReason: 'Verifies which State and RTO office serves your residential address.',
    required: true,
    isPrototypeRule: true,
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * KB,
    status: 'Not Uploaded',
    preparationTip: 'If your address spans two sides, combine front and back into a single PDF.',
  };

  const photo: Omit<DocumentItem, 'applicationId'> = {
    id: 'tpl-photo',
    category: 'Biometrics & Visuals',
    title: 'Passport-size Photograph',
    description: 'Recent front-facing colour photograph against a plain light background.',
    simpleDescription: 'A recent clear photo of your face on a plain light background.',
    requirementReason: 'Printed onto your licence card and matched during identity checks (non-Aadhaar flow).',
    required: true,
    isPrototypeRule: true,
    acceptedFormats: ['JPG', 'JPEG'],
    maxSizeLabel: '20 KB – 50 KB (typical Sarathi spec)',
    minSizeBytes: 10 * KB,
    maxSizeBytes: 50 * KB,
    status: 'Not Uploaded',
    preparationTip: 'Use natural front lighting, avoid shadows, caps, or sunglasses.',
  };

  const signature: Omit<DocumentItem, 'applicationId'> = {
    id: 'tpl-sig',
    category: 'Biometrics & Visuals',
    title: 'Scanned Signature',
    description: 'Signature made with dark blue or black ink on plain white unruled paper.',
    simpleDescription: 'Sign on plain white paper and upload a clear photo.',
    requirementReason: 'Recorded on your driving licence application and printed on the smart card.',
    required: true,
    isPrototypeRule: true,
    acceptedFormats: ['JPG', 'JPEG'],
    maxSizeLabel: '10 KB – 20 KB (typical Sarathi spec)',
    minSizeBytes: 5 * KB,
    maxSizeBytes: 25 * KB,
    status: 'Not Uploaded',
    preparationTip: 'Avoid ruled notebook paper and crop closely without cutting strokes.',
  };

  const form1Medical: Omit<DocumentItem, 'applicationId'> = {
    id: 'tpl-form1',
    category: 'Medical Declaration',
    title: 'Form 1 Self-Declaration (or Form 1A)',
    description: 'Physical fitness self-declaration (Form 1), or registered doctor certificate (Form 1A) if aged 40+ or applying for commercial categories.',
    simpleDescription: 'A short health declaration confirming you are fit to drive.',
    requirementReason: 'Required under Motor Vehicles rules to confirm vision and physical fitness.',
    required: true,
    isPrototypeRule: true,
    acceptedFormats: ['PDF', 'JPG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * KB,
    status: 'Not Uploaded',
    preparationTip: 'Confirm on Parivahan whether your age/class requires a doctor-signed Form 1A.',
  };

  const existingDl: Omit<DocumentItem, 'applicationId'> = {
    id: 'tpl-existing-dl',
    category: 'Existing Licence',
    title: 'Existing Driving Licence Copy',
    description: 'Clear front and back copy of your current or recently expired driving licence.',
    simpleDescription: 'A photo or scan of both sides of your current licence.',
    requirementReason: 'Allows the RTO to match your existing licence record and vehicle classes.',
    required: true,
    isPrototypeRule: true,
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * KB,
    status: 'Not Uploaded',
    preparationTip: 'Make sure the DL number, issue date, and expiry date are clearly readable.',
  };

  switch (serviceId) {
    case 'new-ll':
      return [ageProof, addressProof, photo, signature, form1Medical];

    case 'new-dl':
      return [
        {
          id: 'tpl-ll-copy',
          category: 'Existing Licence',
          title: 'Valid Learner’s Licence Copy',
          description: 'Copy of your valid Learner’s Licence held for at least 30 days (within 180-day validity).',
          simpleDescription: 'A copy of your Learner’s Licence showing it is at least 30 days old.',
          requirementReason: 'Permanent driving licence upgrade requires a valid Learner’s Licence.',
          required: true,
          isPrototypeRule: true,
          acceptedFormats: ['PDF', 'JPG', 'PNG'],
          maxSizeLabel: '500 KB max (prototype limit)',
          maxSizeBytes: 500 * KB,
          status: 'Not Uploaded',
          preparationTip: 'Ensure the vehicle class matches the test you are applying for.',
        },
        ageProof,
        addressProof,
        photo,
        {
          id: 'tpl-form5',
          category: 'Training Certificate',
          title: 'Form 5 Driving School Certificate (Optional)',
          description: 'Required only for transport/commercial categories; optional for private LMV/MCWG.',
          simpleDescription: 'Only needed if applying for a commercial driving licence.',
          requirementReason: 'Confirms accredited driving school training for commercial vehicles.',
          required: false,
          isPrototypeRule: true,
          acceptedFormats: ['PDF', 'JPG'],
          maxSizeLabel: '500 KB max (prototype limit)',
          maxSizeBytes: 500 * KB,
          status: 'Not Uploaded',
          preparationTip: 'Skip this if you are applying for a private car or two-wheeler only.',
        },
      ];

    case 'dl-renewal':
      return [
        existingDl,
        {
          ...form1Medical,
          title: 'Form 1 / Form 1A Medical Certificate',
          requirementReason: 'Mandatory Form 1A (doctor-signed) if aged 40+ or renewing transport categories.',
        },
        {
          ...addressProof,
          title: 'Updated Address Proof (Optional)',
          required: false,
          requirementReason: 'Only needed if your residential address has changed since your last card.',
        },
        {
          ...photo,
          required: false,
          title: 'Updated Photograph (Optional)',
          requirementReason: 'Only required if your state RTO requests a fresh photo during renewal.',
        },
      ];

    case 'duplicate-dl':
      return [
        existingDl,
        {
          id: 'tpl-lost-report',
          category: 'Supporting Report',
          title: 'Police NCR / Lost Report or Self-Affidavit',
          description: 'Required for lost or stolen cards per state transport rules.',
          simpleDescription: 'A lost-card report or signed declaration explaining the missing card.',
          requirementReason: 'Documents the reason for issuing a replacement card.',
          required: true,
          isPrototypeRule: true,
          acceptedFormats: ['PDF', 'JPG', 'PNG'],
          maxSizeLabel: '500 KB max (prototype limit)',
          maxSizeBytes: 500 * KB,
          status: 'Not Uploaded',
          preparationTip: 'Ensure the report clearly cites the lost driving licence number if available.',
        },
        {
          ...addressProof,
          title: 'ID / Address Proof (Optional)',
          required: false,
          requirementReason: 'Helpful if RTO records require syncing during replacement issuance.',
        },
      ];

    case 'address-change':
      return [
        existingDl,
        {
          ...addressProof,
          title: 'New Residential Address Proof',
          requirementReason: 'Confirms your new address falls under the selected RTO office.',
        },
        {
          ...photo,
          required: false,
          title: 'Updated Photograph & Signature (Optional)',
          requirementReason: 'Only needed if requested by your State Transport Department.',
        },
      ];

    case 'idp':
      return [
        existingDl,
        {
          id: 'tpl-passport',
          category: 'Travel & Identity',
          title: 'Valid Indian Passport',
          description: 'Bio-data and address pages of your valid Indian Passport.',
          simpleDescription: 'Clear copy of your passport front and address pages.',
          requirementReason: 'Required to issue an International Driving Permit aligned with passport details.',
          required: true,
          isPrototypeRule: true,
          acceptedFormats: ['PDF', 'JPG', 'PNG'],
          maxSizeLabel: '500 KB max (prototype limit)',
          maxSizeBytes: 500 * KB,
          status: 'Not Uploaded',
          preparationTip: 'Check that your passport is valid and the spelling matches your DL.',
        },
        {
          id: 'tpl-visa',
          category: 'Travel & Identity',
          title: 'Visa / Travel Itinerary (Optional)',
          description: 'Confirm current state requirements — some RTOs request visa or air ticket proof.',
          simpleDescription: 'Your visa or flight booking, if requested by your local RTO.',
          requirementReason: 'Demonstrates upcoming international travel where required by the RTO.',
          required: false,
          isPrototypeRule: true,
          acceptedFormats: ['PDF', 'JPG', 'PNG'],
          maxSizeLabel: '500 KB max (prototype limit)',
          maxSizeBytes: 500 * KB,
          status: 'Not Uploaded',
          preparationTip: 'Verify current IDP documentation rules on Parivahan before your visit.',
        },
        photo,
        form1Medical,
      ];

    default:
      return [ageProof, addressProof, photo, signature, form1Medical];
  }
}

/**
 * Evaluates a single document's readiness bucket and actionable issues.
 */
export function evaluateDocumentItem(doc: DocumentItem): DocumentReadinessItem {
  const issues: string[] = [...(doc.validationIssues || [])];
  const warnings: string[] = [...(doc.validationWarnings || [])];

  if (doc.lastError) {
    issues.push(doc.lastError);
    return { doc, bucket: 'invalid', issues, warnings };
  }

  if (doc.status === 'Action Required') {
    if (issues.length === 0) {
      issues.push(
        doc.reviewerNote || 'Attention required: please re-upload a clearer file that meets format and size limits.'
      );
    }
    return { doc, bucket: 'invalid', issues, warnings };
  }

  if (doc.validationState === 'invalid') {
    return { doc, bucket: 'invalid', issues, warnings };
  }

  if (!doc.fileName || doc.status === 'Not Uploaded') {
    return { doc, bucket: 'missing', issues, warnings };
  }

  // Check demo/persisted oversized metadata when maxSizeBytes is configured
  const approxBytes = doc.fileSizeBytes ?? parseSizeLabelToBytes(doc.fileSize);
  if (doc.maxSizeBytes && approxBytes !== null && approxBytes > doc.maxSizeBytes) {
    const msg = `File size (${doc.fileSize || formatFileSize(approxBytes)}) exceeds the configured limit (${formatFileSize(doc.maxSizeBytes)}).`;
    if (!issues.includes(msg)) issues.push(msg);
    return { doc, bucket: 'invalid', issues, warnings };
  }

  if (doc.status === 'Under Review') {
    return { doc, bucket: 'attention', issues, warnings };
  }

  if (doc.validationState === 'warning' || warnings.length > 0) {
    return { doc, bucket: 'attention', issues, warnings };
  }

  // Uploaded or Accepted and passed local checks
  return { doc, bucket: 'ready', issues, warnings };
}

/**
 * Computes the complete Document Readiness Dashboard summary for an application's documents.
 */
export function computeDocumentReadiness(docs: DocumentItem[]): DocumentReadinessSummary {
  const items = docs.map(evaluateDocumentItem);
  const requiredItems = items.filter((i) => i.doc.required);
  const optionalItems = items.filter((i) => !i.doc.required);

  const uploadedCount = items.filter((i) => Boolean(i.doc.fileName) && i.doc.status !== 'Not Uploaded').length;
  const validatedCount = items.filter((i) => i.bucket === 'ready').length;
  const pendingReviewCount = items.filter((i) => i.bucket === 'attention').length;
  const invalidCount = items.filter((i) => i.bucket === 'invalid').length;
  const missingCount = items.filter((i) => i.doc.required && i.bucket === 'missing').length;
  const optionalMissingCount = optionalItems.filter((i) => i.bucket === 'missing').length;

  const totalRequired = requiredItems.length;
  const requiredReadyCount = requiredItems.filter((i) => i.bucket === 'ready').length;
  const requiredReviewCount = requiredItems.filter((i) => i.bucket === 'attention').length;

  // Weight locally validated required docs at 100%, under-review / warning docs at 75%
  const rawScore =
    totalRequired > 0
      ? ((requiredReadyCount + requiredReviewCount * 0.75) / totalRequired) * 100
      : items.length > 0
      ? ((validatedCount + pendingReviewCount * 0.75) / items.length) * 100
      : 0;
  const readinessPct = Math.min(100, Math.round(rawScore));

  const blockingIssues: string[] = [];
  for (const item of requiredItems) {
    if (item.bucket === 'missing') {
      blockingIssues.push(`Missing mandatory document: ${item.doc.title}.`);
    } else if (item.bucket === 'invalid') {
      blockingIssues.push(
        `${item.doc.title} needs attention: ${item.issues[0] || 'Please upload a valid replacement file.'}`
      );
    }
  }

  const isReadyForSubmission =
    totalRequired > 0 && missingCount === 0 && requiredItems.every((i) => i.bucket !== 'invalid');

  return {
    totalCount: items.length,
    requiredCount: totalRequired,
    optionalCount: optionalItems.length,
    uploadedCount,
    validatedCount,
    pendingReviewCount,
    missingCount,
    invalidCount,
    optionalMissingCount,
    readinessPct,
    isReadyForSubmission,
    blockingIssues,
    items,
    hasPrototypeRules: items.some((i) => i.doc.isPrototypeRule !== false),
  };
}
