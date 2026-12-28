import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardCheck,
  CreditCard,
  FileText,
  Info,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  LICENCE_SERVICES,
  STATES_AND_RTOS,
  VEHICLE_CLASSES,
} from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { ApplicationFormData, DocumentItem, PaymentStatus } from '../types/driveease';
import { computeDocumentReadiness } from '../lib/documentReadiness';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { DrivingLicence3DCard } from '../components/ui/DrivingLicence3DCard';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { DocumentReadinessPanel } from '../components/documents/DocumentReadinessPanel';
import { SmartDocumentCard } from '../components/documents/SmartDocumentCard';
import { SaveStatusIndicator } from '../components/recovery/SaveStatusIndicator';

export const WIZARD_STEPS = [
  'Select Service',
  'State & RTO',
  'Eligibility',
  'Personal Details',
  'Licence Details',
  'Documents',
  'Review',
  'Confirmation',
];

const EMPTY_FORM: ApplicationFormData = {
  fullName: '',
  dateOfBirth: '',
  gender: 'Prefer not to say',
  relationType: 'Parent / Guardian',
  relationName: '',
  mobile: '',
  email: '',
  bloodGroup: 'Unknown',
  qualification: 'Graduate',
  presentAddress: '',
  city: '',
  pincode: '',
  vehicleClasses: ['LMV'],
  existingLicenceNumber: '',
  existingLicenceExpiry: '',
  changeReason: '',
  selfDeclarationAccepted: false,
  organDonorInterest: 'No',
};

const FIELD_ORDER_STEP_3: (keyof ApplicationFormData)[] = [
  'fullName',
  'dateOfBirth',
  'mobile',
  'presentAddress',
  'pincode',
];

const FIELD_ORDER_STEP_4: (keyof ApplicationFormData)[] = [
  'vehicleClasses',
  'existingLicenceNumber',
  'changeReason',
];

export function ApplicationWizardPage() {
  const {
    selectedServiceId,
    selectedStateCode,
    selectedRtoCode,
    setStateAndRto,
    allApplications,
    activeApplication,
    saveApplicationDraft,
    submitPrototypeApplication,
    allDocuments,
    allPayments,
    updateDocumentUpload,
    recordDocumentFailure,
    removeDocumentUpload,
    ensureDocumentsForApplication,
    recordDemoPayment,
    saveStatus,
    lastSavedAt,
    lastSaveError,
    resumeTargetId,
    clearResumeTarget,
    finderPrefill,
    clearFinderPrefill,
    navigate,
    simpleMode,
    userProfile,
    t,
  } = useApp();

  // Resolve initial draft: explicit resumeTargetId wins over stale selectedServiceId
  const initialDraft = useMemo(() => {
    if (resumeTargetId) {
      const explicit = allApplications.find((a) => a.id === resumeTargetId);
      if (explicit && !explicit.isDemo) return explicit;
    }
    if (!selectedServiceId && activeApplication && !activeApplication.isDemo && activeApplication.status === 'Draft') {
      return activeApplication;
    }
    return null;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [draftId, setDraftId] = useState<string | undefined>(initialDraft?.id);
  const [step, setStep] = useState<number>(() => {
    if (resumeTargetId && initialDraft) return Math.min(6, Math.max(0, initialDraft.currentWizardStep));
    if (selectedServiceId) return 1;
    return initialDraft ? Math.min(6, Math.max(0, initialDraft.currentWizardStep)) : 0;
  });

  const [serviceId, setServiceId] = useState<string>(
    resumeTargetId && initialDraft
      ? initialDraft.serviceId
      : selectedServiceId || initialDraft?.serviceId || LICENCE_SERVICES[0].id
  );
  const [stateCode, setStateCode] = useState<string>(initialDraft?.stateCode || selectedStateCode);
  const [rtoCode, setRtoCode] = useState<string>(initialDraft?.rtoCode || selectedRtoCode);
  const [formData, setFormData] = useState<ApplicationFormData>(() =>
    initialDraft?.formData
      ? { ...EMPTY_FORM, ...initialDraft.formData }
      : {
          ...EMPTY_FORM,
          fullName: userProfile.fullName || '',
          email: userProfile.email || '',
          mobile: userProfile.mobile || '',
        }
  );
  const [restoredBanner, setRestoredBanner] = useState<boolean>(Boolean(initialDraft));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submittedAppId, setSubmittedAppId] = useState<string | null>(null);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [returnToReviewAfterDocs, setReturnToReviewAfterDocs] = useState(false);
  const [finalChecklist, setFinalChecklist] = useState({
    detailsVerified: false,
    docsChecked: false,
  });
  const [checkoutMethod, setCheckoutMethod] = useState<'UPI' | 'Debit Card' | 'Net Banking'>('UPI');
  const [lastPaymentOutcome, setLastPaymentOutcome] = useState<PaymentStatus | null>(null);
  const [lastPaymentRef, setLastPaymentRef] = useState<string | null>(null);

  const hasMountedRef = useRef(false);
  const fieldRefs = useRef<Partial<Record<keyof ApplicationFormData, HTMLElement | null>>>({});

  // Apply explicit resumeTargetId if triggered while already mounted on this page
  useEffect(() => {
    if (!resumeTargetId) return;
    const target = allApplications.find((a) => a.id === resumeTargetId);
    if (target && !target.isDemo) {
      setDraftId(target.id);
      setServiceId(target.serviceId);
      setStateCode(target.stateCode);
      setRtoCode(target.rtoCode);
      setFormData({ ...EMPTY_FORM, ...target.formData });
      setStep(Math.min(6, Math.max(0, target.currentWizardStep)));
      setRestoredBanner(true);
      setErrors({});
    }
    clearResumeTarget();
  }, [resumeTargetId, allApplications, clearResumeTarget]);

  // Honor explicit service selection from Explore Services when not resuming
  useEffect(() => {
    if (!resumeTargetId && selectedServiceId && LICENCE_SERVICES.some((s) => s.id === selectedServiceId)) {
      setServiceId(selectedServiceId);
    }
  }, [selectedServiceId, resumeTargetId]);

  // Apply Service Finder prefill safely without overwriting existing personal details
  useEffect(() => {
    if (!finderPrefill) return;
    if (LICENCE_SERVICES.some((s) => s.id === finderPrefill.serviceId)) {
      setServiceId(finderPrefill.serviceId);
    }
    if (finderPrefill.stateCode) {
      const targetState = STATES_AND_RTOS.find((s) => s.code === finderPrefill.stateCode);
      if (targetState) {
        setStateCode(targetState.code);
        if (!targetState.rtos.some((r) => r.code === rtoCode)) {
          setRtoCode(targetState.rtos[0].code);
        }
      }
    }
    setFormData((prev) => ({
      ...prev,
      vehicleClasses:
        finderPrefill.vehicleClasses && finderPrefill.vehicleClasses.length > 0
          ? finderPrefill.vehicleClasses
          : prev.vehicleClasses,
      changeReason: prev.changeReason || finderPrefill.changeReason || '',
    }));
    clearFinderPrefill();
  }, [finderPrefill, clearFinderPrefill, rtoCode]);

  const service = LICENCE_SERVICES.find((s) => s.id === serviceId) || LICENCE_SERVICES[0];
  const stateObj = STATES_AND_RTOS.find((s) => s.code === stateCode) || STATES_AND_RTOS[0];
  const rtoObj = stateObj.rtos.find((r) => r.code === rtoCode) || stateObj.rtos[0];
  const needsExistingLicence = service.category !== 'learners';

  // Documents attached to this wizard draft
  const wizardDocs = useMemo(() => {
    if (!draftId) return [];
    return allDocuments.filter((d) => d.applicationId === draftId);
  }, [allDocuments, draftId]);

  const readiness = useMemo(() => computeDocumentReadiness(wizardDocs), [wizardDocs]);

  const linkedPayments = useMemo(() => {
    const id = submittedAppId || draftId;
    if (!id) return [];
    return allPayments.filter((p) => p.applicationId === id);
  }, [allPayments, submittedAppId, draftId]);

  const hasSuccessfulPayment = linkedPayments.some((p) => p.status === 'Successful');
  const failedPaymentRecord = linkedPayments.find((p) => p.status === 'Failed');

  // Auto-create draft + service-specific checklist when entering Documents step
  useEffect(() => {
    if (step === 5 && !draftId) {
      const saved = saveApplicationDraft(
        {
          serviceId,
          stateCode,
          rtoCode: rtoObj.code,
          currentWizardStep: 5,
          formData,
        },
        { silent: true, autoSave: true }
      );
      setDraftId(saved.id);
    } else if (step === 5 && draftId) {
      ensureDocumentsForApplication(draftId, serviceId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, draftId, serviceId]);

  // Debounced automatic draft saving after meaningful changes (silent — updates SaveStatusIndicator)
  useEffect(() => {
    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return;
    }
    if (step >= 7) return;

    const hasMeaningfulInput =
      Boolean(draftId) ||
      Boolean(formData.fullName.trim()) ||
      Boolean(formData.mobile.trim()) ||
      Boolean(formData.presentAddress.trim()) ||
      Boolean(formData.existingLicenceNumber.trim()) ||
      step >= 2;

    if (!hasMeaningfulInput) return;

    const timer = window.setTimeout(() => {
      const saved = saveApplicationDraft(
        {
          id: draftId,
          serviceId,
          stateCode,
          rtoCode: rtoObj.code,
          currentWizardStep: step,
          formData,
        },
        { silent: true, autoSave: true }
      );
      if (!draftId) setDraftId(saved.id);
    }, 900);

    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData, serviceId, stateCode, rtoObj.code, step]);

  const updateField = <K extends keyof ApplicationFormData>(key: K, value: ApplicationFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const toggleVehicleClass = (code: string) => {
    setFormData((prev) => {
      const exists = prev.vehicleClasses.includes(code);
      const next = exists ? prev.vehicleClasses.filter((c) => c !== code) : [...prev.vehicleClasses, code];
      return { ...prev, vehicleClasses: next };
    });
    if (errors.vehicleClasses) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.vehicleClasses;
        return next;
      });
    }
  };

  const focusFirstError = (fieldOrder: (keyof ApplicationFormData)[], nextErrors: Record<string, string>) => {
    const firstKey = fieldOrder.find((k) => Boolean(nextErrors[k]));
    if (!firstKey) return;
    window.setTimeout(() => {
      const el = fieldRefs.current[firstKey];
      if (el && typeof el.focus === 'function') {
        el.focus();
        el.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
      }
    }, 40);
  };

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 3) {
      if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
        nextErrors.fullName = 'Your application details are saved, but your full name is missing. Enter it as shown on your ID proof.';
      }
      if (!formData.dateOfBirth) {
        nextErrors.dateOfBirth = 'Your progress is saved — please select your date of birth to confirm eligibility.';
      }
      if (!/^\d{10}$/.test(formData.mobile.replace(/\D/g, ''))) {
        nextErrors.mobile = 'Enter a valid 10-digit mobile number (e.g., 9876543210) for status alerts.';
      }
      if (!formData.presentAddress.trim()) {
        nextErrors.presentAddress = 'Your application details are saved, but your address is incomplete. Please add your address to continue.';
      }
      if (!/^\d{6}$/.test(formData.pincode.trim())) {
        nextErrors.pincode = 'Please enter a valid 6-digit PIN code matching your selected RTO area.';
      }
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        focusFirstError(FIELD_ORDER_STEP_3, nextErrors);
        return false;
      }
      return true;
    }

    if (targetStep === 4) {
      if (formData.vehicleClasses.length === 0) {
        nextErrors.vehicleClasses = 'Select at least one vehicle class to continue.';
      }
      if (needsExistingLicence && !formData.existingLicenceNumber.trim()) {
        nextErrors.existingLicenceNumber = 'Please enter your existing Learner’s or Driving Licence number so we can prepare the right checklist.';
      }
      if (service.category === 'duplicate' && !formData.changeReason.trim()) {
        nextErrors.changeReason = 'Briefly specify why a duplicate card is needed (e.g., Lost, Damaged).';
      }
      setErrors(nextErrors);
      if (Object.keys(nextErrors).length > 0) {
        focusFirstError(FIELD_ORDER_STEP_4, nextErrors);
        return false;
      }
      return true;
    }

    if (targetStep === 6) {
      if (!readiness.isReadyForSubmission) {
        nextErrors.readinessGate =
          'Your application details are safely saved, but mandatory document checks are not complete yet. Fix the highlighted documents before continuing.';
      }
      if (!finalChecklist.detailsVerified || !finalChecklist.docsChecked) {
        nextErrors.finalChecklist = 'Please confirm both final checklist items above before submitting your prototype.';
      }
      if (!formData.selfDeclarationAccepted) {
        nextErrors.selfDeclarationAccepted = 'Please confirm the prototype acknowledgement box before continuing.';
      }
      setErrors(nextErrors);
      return Object.keys(nextErrors).length === 0;
    }

    setErrors(nextErrors);
    return true;
  };

  const handleSaveDraft = () => {
    const saved = saveApplicationDraft({
      id: draftId,
      serviceId,
      stateCode,
      rtoCode: rtoObj.code,
      currentWizardStep: step,
      formData,
    });
    setDraftId(saved.id);
    setStateAndRto(stateCode, rtoObj.code);
  };

  const handleNext = () => {
    if (!validateStep(step)) return;

    const nextStep = Math.min(WIZARD_STEPS.length - 1, step + 1);

    if (step === 4 || (draftId && step < 6)) {
      const saved = saveApplicationDraft(
        {
          id: draftId,
          serviceId,
          stateCode,
          rtoCode: rtoObj.code,
          currentWizardStep: nextStep,
          formData,
        },
        { silent: true, autoSave: true }
      );
      if (!draftId) setDraftId(saved.id);
    }

    if (step === 6) {
      setConfirmOpen(true);
      return;
    }

    setReturnToReviewAfterDocs(false);
    setStep(nextStep);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePrev = () => {
    setErrors({});
    setStep((prev) => Math.max(0, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleConfirmSubmit = () => {
    setConfirmOpen(false);
    const record = submitPrototypeApplication({
      id: draftId,
      serviceId,
      stateCode,
      rtoCode: rtoObj.code,
      formData,
    });
    setDraftId(record.id);
    setSubmittedAppId(record.id);
    setSubmittedRef(record.referenceNumber);
    setStep(7);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleWizardDocUpload = (
    doc: DocumentItem,
    fileInfo: {
      fileName: string;
      fileSize: string;
      fileSizeBytes: number;
      fileType: string;
      fileHash: string;
      previewUrl?: string;
      validationState: 'valid' | 'warning';
      validationWarnings?: string[];
    }
  ) => {
    if (!draftId) return;
    updateDocumentUpload(doc.id, draftId, fileInfo);
    if (errors.readinessGate) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next.readinessGate;
        return next;
      });
    }
  };

  const handleWizardDemoScan = (doc: DocumentItem) => {
    if (!draftId) return;
    const isSmallSpec = doc.id.includes('photo') || doc.id.includes('sig');
    updateDocumentUpload(doc.id, draftId, {
      fileName: `sample_${doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '_')}.${isSmallSpec ? 'jpg' : 'pdf'}`,
      fileSize: isSmallSpec ? '18 KB' : '142 KB',
      fileSizeBytes: isSmallSpec ? 18 * 1024 : 142 * 1024,
      fileType: isSmallSpec ? 'image/jpeg' : 'application/pdf',
      fileHash: `demo-${doc.id}`,
      validationState: 'valid',
    });
  };

  const handleSimulatedCheckout = (outcome: PaymentStatus, retryOfId?: string) => {
    const appId = submittedAppId || draftId;
    if (!appId) return;
    const result = recordDemoPayment(appId, outcome, {
      method: checkoutMethod,
      retryOfId,
    });
    if (result.blockedDuplicate) return;
    setLastPaymentOutcome(outcome);
    setLastPaymentRef(result.record?.referenceNumber || null);
  };

  const errorList = Object.values(errors);
  const estimatedFeeTotal = service.estimatedBaseFee + (service.category === 'learners' ? 50 : 200);

  return (
    <div id="tour-apply" className="space-y-7">
      {/* Header + Save Status */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('wizard.title')}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-espresso-muted">
            {service.name} · {stateObj.name} ({rtoObj.code})
          </p>
        </div>
        {step < 7 && (
          <div className="flex flex-wrap items-center gap-3 self-start sm:self-auto">
            <SaveStatusIndicator
              status={saveStatus}
              lastSavedAt={lastSavedAt || initialDraft?.lastSavedAt || null}
              error={lastSaveError}
              onRetry={handleSaveDraft}
            />
            <button
              type="button"
              onClick={handleSaveDraft}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="h-4 w-4 text-coffee" aria-hidden="true" />
              <span>{t('wizard.saveDraft')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Restored draft banner */}
      {restoredBanner && step < 7 && (
        <div className="rounded-xl bg-[#eef2ec] border border-[#3c5e3a]/25 px-4 py-3 flex items-center justify-between gap-3 text-xs text-[#3c5e3a]">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              <strong>Draft restored safely.</strong> We brought back your saved details and returned you to <strong>{WIZARD_STEPS[step]}</strong>.
            </span>
          </span>
          <button
            type="button"
            onClick={() => setRestoredBanner(false)}
            className="font-medium underline whitespace-nowrap cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Prototype notice */}
      <div className="rounded-xl bg-beige/60 border border-latte/45 px-4 py-3 flex flex-wrap items-center justify-between gap-2.5 text-xs text-espresso-muted">
        <span className="flex items-start gap-2.5">
          <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
          <span>
            <strong className="font-semibold text-espresso">Interactive prototype:</strong> Progress auto-saves in your browser (or your private account when signed in) so a refresh never erases your work. No real application is submitted to Parivahan Sarathi.
          </span>
        </span>
        <button
          type="button"
          onClick={() => navigate('service-finder')}
          className="font-semibold text-coffee hover:underline whitespace-nowrap"
        >
          {t('finder.homeCardCta')} →
        </button>
      </div>

      {/* Stepper Progress Bar */}
      <nav aria-label="Application progress" className="rounded-2xl bg-cream-light border border-beige-deep/80 p-4 sm:p-5 shadow-warm-sm">
        <div className="flex items-center justify-between text-xs text-espresso-soft mb-3 tabular-nums">
          <span>
            Step {step + 1} of {WIZARD_STEPS.length} — <strong className="text-espresso">{WIZARD_STEPS[step]}</strong>
          </span>
          <span>{Math.round(((step + 1) / WIZARD_STEPS.length) * 100)}%</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-beige overflow-hidden mb-4">
          <div
            className="h-full rounded-full bg-coffee transition-all duration-300"
            style={{ width: `${((step + 1) / WIZARD_STEPS.length) * 100}%` }}
          />
        </div>
        <ol className="hidden md:grid grid-cols-8 gap-2">
          {WIZARD_STEPS.map((label, idx) => {
            const done = idx < step;
            const current = idx === step;
            return (
              <li key={label}>
                <button
                  type="button"
                  disabled={idx > step && step < 7}
                  onClick={() => idx <= step && step < 7 && setStep(idx)}
                  className={`w-full text-left flex flex-col gap-1 py-1 rounded-lg transition-colors ${
                    current
                      ? 'text-coffee font-semibold'
                      : done
                      ? 'text-espresso cursor-pointer hover:text-coffee'
                      : 'text-espresso-soft/75 cursor-default'
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5 text-[11px] tabular-nums">
                    <span
                      className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-semibold ${
                        current
                          ? 'bg-coffee text-cream-light'
                          : done
                          ? 'bg-beige text-coffee'
                          : 'bg-beige/55 text-espresso-soft'
                      }`}
                    >
                      {done ? <Check className="h-3 w-3" /> : idx + 1}
                    </span>
                  </span>
                  <span className="text-[11px] leading-tight truncate">{label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Human-readable validation summary banner */}
      {errorList.length > 0 && step < 7 && (
        <div
          role="alert"
          className="rounded-2xl bg-[#f8e8e4] border border-[#9c4332]/35 p-4 sm:p-5 flex items-start gap-3 text-sm text-[#7c3022]"
        >
          <ShieldAlert className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1.5">
            <p className="font-semibold">
              Your valid details are safely saved — please review {errorList.length === 1 ? 'this item' : `these ${errorList.length} items`} before continuing:
            </p>
            <ul className="list-disc list-inside text-xs space-y-1">
              {errorList.map((msg, i) => (
                <li key={i}>{msg}</li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Wizard Content + Live 3D Card Preview Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className={`${step >= 3 && step <= 6 ? 'xl:col-span-8' : 'xl:col-span-12'} rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-9 shadow-warm-sm`}>
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 10 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -10 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="space-y-6"
            >
              {/* STEP 0: Select Service */}
              {step === 0 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Choose the service you need</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      Select one option below. The remaining steps and required document checklist will adapt automatically.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {LICENCE_SERVICES.map((svc) => {
                      const selected = svc.id === serviceId;
                      return (
                        <button
                          type="button"
                          key={svc.id}
                          onClick={() => setServiceId(svc.id)}
                          className={`text-left p-5 rounded-2xl border transition-all cursor-pointer ${
                            selected
                              ? 'bg-beige/65 border-coffee shadow-warm-sm'
                              : 'bg-cream/55 border-beige-deep/80 hover:border-latte hover:bg-beige/30'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="font-semibold text-espresso">{svc.name}</h3>
                            <span
                              className={`h-5 w-5 rounded-full border flex items-center justify-center shrink-0 mt-0.5 ${
                                selected ? 'bg-coffee border-coffee text-cream-light' : 'border-latte'
                              }`}
                            >
                              {selected && <Check className="h-3 w-3" />}
                            </span>
                          </div>
                          <p className="mt-2 text-xs sm:text-sm text-espresso-muted leading-relaxed">
                            {simpleMode ? svc.simpleSummary : svc.summary}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </>
              )}

              {/* STEP 1: State & RTO */}
              {step === 1 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Select your State and RTO</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      Choose the RTO serving your current residential address. Processes and contactless options depend on your state.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 max-w-2xl">
                    <label className="flex flex-col gap-2 text-sm font-medium text-espresso">
                      <span>State / Union Territory <span className="text-[#963d2c]">*</span></span>
                      <select
                        value={stateCode}
                        onChange={(e) => {
                          const nextState = STATES_AND_RTOS.find((s) => s.code === e.target.value) || STATES_AND_RTOS[0];
                          setStateCode(nextState.code);
                          setRtoCode(nextState.rtos[0].code);
                        }}
                        className="rounded-xl bg-cream border border-latte px-4 py-3 text-sm text-espresso"
                      >
                        {STATES_AND_RTOS.map((s) => (
                          <option key={s.code} value={s.code}>{s.name}</option>
                        ))}
                      </select>
                    </label>
                    <label className="flex flex-col gap-2 text-sm font-medium text-espresso">
                      <span>Assigned RTO Office <span className="text-[#963d2c]">*</span></span>
                      <select
                        value={rtoObj.code}
                        onChange={(e) => setRtoCode(e.target.value)}
                        className="rounded-xl bg-cream border border-latte px-4 py-3 text-sm text-espresso"
                      >
                        {stateObj.rtos.map((r) => (
                          <option key={r.code} value={r.code}>
                            {r.code} — {r.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="rounded-2xl bg-beige/55 border border-beige-deep/80 p-5 space-y-2 text-sm">
                    <p className="font-semibold text-espresso">{rtoObj.code} · {rtoObj.name}</p>
                    <p className="text-xs text-espresso-muted">{rtoObj.hours}</p>
                    <p className="text-xs sm:text-sm text-espresso-muted pt-1">{rtoObj.testTrackNote}</p>
                    <p className="text-xs text-coffee pt-1">{stateObj.contactlessAadhaarNote}</p>
                  </div>
                </>
              )}

              {/* STEP 2: Review Eligibility & Instructions */}
              {step === 2 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Review eligibility &amp; preparation</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      Taking a minute to confirm these details helps avoid re-upload delays later.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-espresso">Who is eligible</h3>
                      <ul className="space-y-2.5 text-sm text-espresso-muted">
                        {service.eligibility.map((item) => (
                          <li key={item} className="flex items-start gap-2.5">
                            <Check className="h-4 w-4 text-coffee mt-0.5 shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold text-espresso">Documents to keep handy</h3>
                      <ul className="space-y-2.5 text-sm text-espresso-muted">
                        {service.requiredDocuments.map((doc) => (
                          <li key={doc} className="flex items-start gap-2.5">
                            <FileText className="h-4 w-4 text-caramel mt-0.5 shrink-0" />
                            <span>{doc}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="rounded-xl bg-beige/60 p-4 text-xs sm:text-sm text-espresso-muted leading-relaxed">
                    <strong className="text-espresso">Indicative fee note: </strong>
                    Base fee starts around ₹{service.estimatedBaseFee} ({service.baseFeeNote})
                  </div>
                </>
              )}

              {/* STEP 3: Personal Details */}
              {step === 3 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Your personal details</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      Every edit auto-saves locally. Enter sample or draft details as they appear on your official proofs.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                    <Field
                      label="Full Name"
                      required
                      error={errors.fullName}
                      hint="Example: Aarav Sharma (matches ID proof)"
                    >
                      <input
                        ref={(el) => { fieldRefs.current.fullName = el; }}
                        type="text"
                        value={formData.fullName}
                        onChange={(e) => updateField('fullName', e.target.value)}
                        placeholder="Enter full name"
                        aria-invalid={Boolean(errors.fullName)}
                        className={inputClass(Boolean(errors.fullName))}
                      />
                    </Field>

                    <Field label="Date of Birth" required error={errors.dateOfBirth}>
                      <input
                        ref={(el) => { fieldRefs.current.dateOfBirth = el; }}
                        type="date"
                        value={formData.dateOfBirth}
                        onChange={(e) => updateField('dateOfBirth', e.target.value)}
                        aria-invalid={Boolean(errors.dateOfBirth)}
                        className={inputClass(Boolean(errors.dateOfBirth))}
                      />
                    </Field>

                    <Field label="Mobile Number" required error={errors.mobile} hint="10-digit number for SMS updates">
                      <input
                        ref={(el) => { fieldRefs.current.mobile = el; }}
                        type="tel"
                        value={formData.mobile}
                        onChange={(e) => updateField('mobile', e.target.value)}
                        placeholder="9876543210"
                        aria-invalid={Boolean(errors.mobile)}
                        className={inputClass(Boolean(errors.mobile))}
                      />
                    </Field>

                    <Field label="Email Address (Optional)" hint="For acknowledgement copies">
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => updateField('email', e.target.value)}
                        placeholder="name@example.com"
                        className={inputClass(false)}
                      />
                    </Field>

                    <Field label="Relation Name" hint="Parent, spouse, or guardian name">
                      <input
                        type="text"
                        value={formData.relationName}
                        onChange={(e) => updateField('relationName', e.target.value)}
                        placeholder="Full name"
                        className={inputClass(false)}
                      />
                    </Field>

                    <Field label="Blood Group">
                      <select
                        value={formData.bloodGroup}
                        onChange={(e) => updateField('bloodGroup', e.target.value)}
                        className={inputClass(false)}
                      >
                        {['Unknown', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map((bg) => (
                          <option key={bg} value={bg}>{bg}</option>
                        ))}
                      </select>
                    </Field>

                    <div className="sm:col-span-2">
                      <Field
                        label="Current Residential Address"
                        required
                        error={errors.presentAddress}
                        hint="Must fall under your selected RTO jurisdiction"
                      >
                        <textarea
                          ref={(el) => { fieldRefs.current.presentAddress = el; }}
                          rows={2}
                          value={formData.presentAddress}
                          onChange={(e) => updateField('presentAddress', e.target.value)}
                          placeholder="House / Flat No., Street, Locality"
                          aria-invalid={Boolean(errors.presentAddress)}
                          className={inputClass(Boolean(errors.presentAddress))}
                        />
                      </Field>
                    </div>

                    <Field label="City / District">
                      <input
                        type="text"
                        value={formData.city}
                        onChange={(e) => updateField('city', e.target.value)}
                        placeholder={rtoObj.city}
                        className={inputClass(false)}
                      />
                    </Field>

                    <Field label="PIN Code" required error={errors.pincode} hint="6 digits (e.g., 110017)">
                      <input
                        ref={(el) => { fieldRefs.current.pincode = el; }}
                        type="text"
                        maxLength={6}
                        value={formData.pincode}
                        onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, ''))}
                        placeholder="110017"
                        aria-invalid={Boolean(errors.pincode)}
                        className={inputClass(Boolean(errors.pincode))}
                      />
                    </Field>
                  </div>
                </>
              )}

              {/* STEP 4: Licence Details */}
              {step === 4 && (
                <>
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Licence &amp; vehicle details</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      Choose the vehicle classes you are applying for and provide existing licence details if applicable.
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="text-sm font-medium text-espresso">
                      Vehicle Class(es) <span className="text-[#963d2c]">*</span>
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {VEHICLE_CLASSES.map((vc, idx) => {
                        const checked = formData.vehicleClasses.includes(vc.code);
                        return (
                          <button
                            ref={idx === 0 ? (el) => { fieldRefs.current.vehicleClasses = el; } : undefined}
                            type="button"
                            key={vc.code}
                            onClick={() => toggleVehicleClass(vc.code)}
                            className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-colors cursor-pointer ${
                              checked
                                ? 'bg-beige/70 border-coffee text-espresso'
                                : 'bg-cream border-beige-deep text-espresso-muted hover:border-latte'
                            }`}
                          >
                            <span
                              className={`mt-0.5 h-4 w-4 rounded flex items-center justify-center border shrink-0 ${
                                checked ? 'bg-coffee border-coffee text-cream-light' : 'border-latte'
                              }`}
                            >
                              {checked && <Check className="h-3 w-3" />}
                            </span>
                            <div>
                              <p className="text-sm font-semibold text-espresso">{vc.code}</p>
                              <p className="text-xs text-espresso-muted mt-0.5">{vc.label}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {errors.vehicleClasses && <FieldError message={errors.vehicleClasses} />}
                  </div>

                  {needsExistingLicence && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 pt-2">
                      <Field
                        label={service.category === 'driving' ? 'Learner’s Licence Number' : 'Existing Driving Licence Number'}
                        required
                        error={errors.existingLicenceNumber}
                        hint="Example: DL03-LL-2026-0094812"
                      >
                        <input
                          ref={(el) => { fieldRefs.current.existingLicenceNumber = el; }}
                          type="text"
                          value={formData.existingLicenceNumber}
                          onChange={(e) => updateField('existingLicenceNumber', e.target.value.toUpperCase())}
                          placeholder="Enter licence number"
                          aria-invalid={Boolean(errors.existingLicenceNumber)}
                          className={`${inputClass(Boolean(errors.existingLicenceNumber))} font-mono`}
                        />
                      </Field>
                      <Field label="Current Expiry Date (Optional)">
                        <input
                          type="date"
                          value={formData.existingLicenceExpiry}
                          onChange={(e) => updateField('existingLicenceExpiry', e.target.value)}
                          className={inputClass(false)}
                        />
                      </Field>
                    </div>
                  )}

                  {service.category === 'duplicate' && (
                    <Field
                      label="Reason for Duplicate Licence"
                      required
                      error={errors.changeReason}
                      hint="Example: Lost wallet, damaged card, faded print"
                    >
                      <input
                        ref={(el) => { fieldRefs.current.changeReason = el; }}
                        type="text"
                        value={formData.changeReason}
                        onChange={(e) => updateField('changeReason', e.target.value)}
                        placeholder="Briefly state the reason"
                        aria-invalid={Boolean(errors.changeReason)}
                        className={inputClass(Boolean(errors.changeReason))}
                      />
                    </Field>
                  )}
                </>
              )}

              {/* STEP 5: Smart Document Readiness Checker */}
              {step === 5 && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-semibold text-espresso">
                        Smart Document Readiness
                      </h2>
                      <p className="mt-1.5 text-sm text-espresso-muted">
                        Checklist tailored to <strong>{service.name}</strong>. Upload your files or use Demo Scan to preview local readiness checks.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      {returnToReviewAfterDocs && readiness.isReadyForSubmission && (
                        <button
                          type="button"
                          onClick={() => {
                            setReturnToReviewAfterDocs(false);
                            setStep(6);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#3c5e3a] text-cream-light text-xs font-medium hover:bg-[#314e2f] cursor-pointer"
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Return to Review</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => navigate('documents', { applicationId: draftId })}
                        className="text-xs font-medium text-coffee hover:underline whitespace-nowrap cursor-pointer"
                      >
                        Open full Document Centre
                      </button>
                    </div>
                  </div>

                  <DocumentReadinessPanel summary={readiness} serviceName={service.name} compact />

                  {wizardDocs.length === 0 ? (
                    <p className="text-sm text-espresso-muted py-4">
                      Preparing your service-specific document checklist...
                    </p>
                  ) : (
                    <div className="space-y-3.5">
                      {wizardDocs.map((doc) => (
                        <SmartDocumentCard
                          key={doc.id}
                          doc={doc}
                          otherDocsInApp={wizardDocs}
                          simpleMode={simpleMode}
                          allowSimulatedFailure
                          onUploadConfirmed={handleWizardDocUpload}
                          onUploadFailed={(failedDoc, reason) => {
                            if (draftId) recordDocumentFailure(failedDoc.id, draftId, reason);
                          }}
                          onRemove={(d) => removeDocumentUpload(d.id)}
                          onDemoScan={handleWizardDemoScan}
                        />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* STEP 6: Review & Document Readiness Gate */}
              {step === 6 && (
                <div className="space-y-6">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Review &amp; readiness check</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      Verify your details and document readiness before saving your prototype submission.
                    </p>
                  </div>

                  {/* Readiness Gate */}
                  <DocumentReadinessPanel
                    summary={readiness}
                    serviceName={service.name}
                    actionLabel="Fix Missing / Invalid Documents"
                    onActionClick={() => {
                      setReturnToReviewAfterDocs(true);
                      setErrors({});
                      setStep(5);
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-beige-deep/70 pt-2">
                    <dl className="space-y-3 text-sm">
                      <ReviewRow label="Service" value={service.name} />
                      <ReviewRow label="State & RTO" value={`${stateObj.name} · ${rtoObj.code} (${rtoObj.name})`} />
                      <ReviewRow label="Vehicle Classes" value={formData.vehicleClasses.join(', ') || 'None selected'} />
                      {needsExistingLicence && (
                        <ReviewRow label="Existing Licence" value={formData.existingLicenceNumber || '—'} />
                      )}
                      <ReviewRow label="Indicative Base Fee" value={`From ₹${service.estimatedBaseFee} (+ state charges)`} />
                    </dl>
                    <dl className="space-y-3 text-sm pt-5 md:pt-0 md:pl-6">
                      <ReviewRow label="Applicant Name" value={formData.fullName || '—'} />
                      <ReviewRow label="Date of Birth" value={formData.dateOfBirth || '—'} />
                      <ReviewRow label="Mobile" value={formData.mobile || '—'} />
                      <ReviewRow label="Address" value={`${formData.presentAddress || '—'} ${formData.pincode}`} />
                      <ReviewRow
                        label="Document Readiness"
                        value={`${readiness.readinessPct}% (${readiness.validatedCount} locally validated)`}
                      />
                    </dl>
                  </div>

                  {/* Final Confirmation Checklist */}
                  <div className="rounded-2xl bg-beige/45 border border-beige-deep/80 p-5 space-y-3">
                    <h3 className="text-sm font-semibold text-espresso">Final confirmation checklist</h3>
                    <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-espresso">
                      <input
                        type="checkbox"
                        checked={finalChecklist.detailsVerified}
                        onChange={(e) => {
                          setFinalChecklist((p) => ({ ...p, detailsVerified: e.target.checked }));
                          if (errors.finalChecklist) setErrors((p) => { const n = { ...p }; delete n.finalChecklist; return n; });
                        }}
                        className="mt-0.5 h-4 w-4 accent-coffee rounded"
                      />
                      <span>I checked that my name, date of birth, address, and vehicle classes match my documents.</span>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-espresso">
                      <input
                        type="checkbox"
                        checked={finalChecklist.docsChecked}
                        onChange={(e) => {
                          setFinalChecklist((p) => ({ ...p, docsChecked: e.target.checked }));
                          if (errors.finalChecklist) setErrors((p) => { const n = { ...p }; delete n.finalChecklist; return n; });
                        }}
                        className="mt-0.5 h-4 w-4 accent-coffee rounded"
                      />
                      <span>I understand DriveEase checks are client-side prototype checks; official verification happens on Parivahan / Sarathi.</span>
                    </label>
                    <label className="flex items-start gap-3 cursor-pointer text-xs sm:text-sm text-espresso pt-2 border-t border-beige-deep/65">
                      <input
                        type="checkbox"
                        checked={formData.selfDeclarationAccepted}
                        onChange={(e) => updateField('selfDeclarationAccepted', e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-coffee rounded"
                      />
                      <span className="leading-relaxed">
                        I understand that this is a DriveEase prototype demonstration saved locally in my browser, and that real applications must be submitted on the official Parivahan / Sarathi portal.
                      </span>
                    </label>
                    {(errors.finalChecklist || errors.selfDeclarationAccepted) && (
                      <div className="space-y-1 pt-1">
                        {errors.finalChecklist && <FieldError message={errors.finalChecklist} />}
                        {errors.selfDeclarationAccepted && <FieldError message={errors.selfDeclarationAccepted} />}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 7: Confirmation + Connected Simulated Payment Recovery */}
              {step === 7 && (
                <div className="space-y-7 py-2 max-w-2xl mx-auto">
                  <div className="text-center">
                    <div className="mx-auto mb-4 h-16 w-16 rounded-full bg-[#eef2ec] flex items-center justify-center text-[#3c5e3a]">
                      <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                    </div>
                    <h2 className="font-display text-3xl font-semibold text-espresso">
                      Prototype application saved
                    </h2>
                    <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
                      Reference: <span className="font-mono font-medium text-espresso tabular-nums">{submittedRef || 'DE-PROTO'}</span>
                    </p>
                    <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
                      Your demonstration record for <strong>{service.name}</strong> at <strong>{rtoObj.code}</strong> is saved safely. Nothing was submitted to a government server.
                    </p>
                  </div>

                  {/* Simulated Payment & Failure Recovery Module */}
                  <div className="rounded-2xl border border-latte/60 bg-beige/45 p-5 sm:p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <CreditCard className="h-5 w-5 text-coffee" aria-hidden="true" />
                        <h3 className="font-display text-xl font-semibold text-espresso">
                          Optional: Try simulated payment flow
                        </h3>
                      </div>
                      <span className="text-[11px] font-semibold uppercase tracking-wide text-coffee">
                        Simulated — No Charge
                      </span>
                    </div>

                    <p className="text-xs text-espresso-muted leading-relaxed">
                      Indicative estimate: <strong className="text-espresso font-mono">₹{estimatedFeeTotal.toFixed(2)}</strong>. Test how DriveEase protects your saved application and documents if a payment fails, stays pending, or succeeds.
                    </p>

                    {hasSuccessfulPayment ? (
                      <div className="rounded-xl bg-[#eef2ec] border border-[#3c5e3a]/25 p-4 text-xs text-[#3c5e3a] flex items-start gap-2.5">
                        <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                        <div>
                          <p className="font-semibold">Simulated payment completed ({lastPaymentRef || linkedPayments.find((p) => p.status === 'Successful')?.referenceNumber})</p>
                          <p className="mt-0.5">Duplicate successful payments are automatically blocked for this application. Your timeline is updated.</p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="flex flex-wrap gap-2">
                          {(['UPI', 'Debit Card', 'Net Banking'] as const).map((m) => (
                            <button
                              key={m}
                              type="button"
                              onClick={() => setCheckoutMethod(m)}
                              className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                                checkoutMethod === m
                                  ? 'bg-coffee text-cream-light border-coffee'
                                  : 'bg-cream text-espresso-muted border-beige-deep'
                              }`}
                            >
                              {m}
                            </button>
                          ))}
                        </div>

                        {lastPaymentOutcome === 'Failed' && (
                          <div className="rounded-xl bg-[#f8e8e4] border border-[#9c4332]/25 p-4 text-xs text-[#7c3022] space-y-2">
                            <p className="font-semibold">
                              Simulated payment failed — your application &amp; documents are completely safe.
                            </p>
                            <p>Reference {lastPaymentRef}. On a real portal, check your bank statement before retrying.</p>
                            <button
                              type="button"
                              onClick={() => handleSimulatedCheckout('Successful', failedPaymentRecord?.id)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-coffee text-cream-light font-medium hover:bg-coffee-dark cursor-pointer"
                            >
                              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Retry Payment (Simulate Success)</span>
                            </button>
                          </div>
                        )}

                        {lastPaymentOutcome === 'Pending' && (
                          <div className="rounded-xl bg-[#f6ece0] border border-[#b88a5a]/35 p-4 text-xs text-[#6f441b] space-y-2">
                            <p className="font-semibold">Simulated payment is pending settlement.</p>
                            <p>Your application remains saved. Verify status before retrying to avoid paying twice.</p>
                          </div>
                        )}

                        <div className="flex flex-wrap gap-2.5 pt-1">
                          <button
                            type="button"
                            onClick={() => handleSimulatedCheckout('Successful')}
                            className="px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark cursor-pointer"
                          >
                            Simulate Payment Success
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSimulatedCheckout('Failed')}
                            className="px-4 py-2 rounded-xl border border-[#9c4332]/40 text-[#7c3022] bg-[#f8e8e4]/60 text-xs font-medium hover:bg-[#f8e8e4] cursor-pointer"
                          >
                            Simulate Payment Failure
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSimulatedCheckout('Pending')}
                            className="px-4 py-2 rounded-xl border border-latte text-espresso text-xs font-medium hover:bg-beige/70 cursor-pointer"
                          >
                            Simulate Pending
                          </button>
                        </div>
                      </>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <button
                      onClick={() => navigate('journey', { applicationId: submittedAppId || draftId })}
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors cursor-pointer"
                    >
                      <span>{t('home.openJourney')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => navigate('rto-assistant')}
                      className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-caramel/65 bg-beige/60 text-sm font-medium text-espresso hover:bg-beige transition-colors cursor-pointer"
                    >
                      <ClipboardCheck className="h-4 w-4 text-coffee" aria-hidden="true" />
                      <span>{t('wizard.prepareRtoCta')}</span>
                    </button>
                    <button
                      onClick={() => navigate('payments')}
                      className="px-5 py-3 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
                    >
                      {t('nav.payments')}
                    </button>
                    <button
                      onClick={() => navigate('applications')}
                      className="px-5 py-3 rounded-xl border border-beige-deep text-sm font-medium text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
                    >
                      {t('nav.applications')}
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          {/* Bottom Wizard Navigation */}
          {step < 7 && (
            <div className="mt-8 pt-6 border-t border-beige-deep/75 flex items-center justify-between gap-4">
              <button
                type="button"
                disabled={step === 0}
                onClick={handlePrev}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-beige-deep text-sm font-medium text-espresso hover:bg-beige/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={handleNext}
                className={`inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl text-sm font-medium transition-colors shadow-warm-sm active:scale-[0.98] whitespace-nowrap cursor-pointer ${
                  step === 6 && !readiness.isReadyForSubmission
                    ? 'bg-espresso-soft text-cream-light hover:bg-espresso'
                    : 'bg-coffee text-cream-light hover:bg-coffee-dark'
                }`}
              >
                <span>
                  {step === 6
                    ? readiness.isReadyForSubmission
                      ? t('wizard.submitPrototype')
                      : 'Complete Required Docs First'
                    : t('common.continue')}
                </span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>

        {/* Live 3D Preview Card updates as the user fills out steps 3–6 */}
        {step >= 3 && step <= 6 && (
          <aside className="xl:col-span-4 xl:sticky xl:top-24 rounded-[22px] bg-beige/60 border border-latte/50 p-5 sm:p-6 space-y-4">
            <div className="text-center">
              <p className="text-xs font-semibold text-coffee">Live draft preview</p>
              <p className="text-xs text-espresso-muted mt-0.5">
                Updates as you enter your details
              </p>
            </div>
            <DrivingLicence3DCard
              compact
              holderName={formData.fullName || 'Your Full Name'}
              rtoCode={rtoObj.code}
              stateName={stateObj.name}
              vehicleClasses={formData.vehicleClasses}
              bloodGroup={formData.bloodGroup}
              referenceNumber={draftId ? `DRAFT-${rtoObj.code}` : 'DE-DRAFT-PREVIEW'}
              statusLabel="DRAFT PREVIEW"
            />
            {draftId && (
              <div className="pt-3 border-t border-latte/40 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-espresso-soft">Document readiness</span>
                  <span className="font-mono font-semibold text-espresso tabular-nums">{readiness.readinessPct}%</span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-cream overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      readiness.isReadyForSubmission ? 'bg-[#3c5e3a]' : 'bg-caramel'
                    }`}
                    style={{ width: `${readiness.readinessPct}%` }}
                  />
                </div>
              </div>
            )}
            <div className="text-[11px] text-espresso-soft text-center leading-relaxed pt-1 border-t border-latte/40">
              {service.name} · {rtoObj.city}
            </div>
          </aside>
        )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Save prototype submission?"
        description="This creates a demonstration application in your workspace so you can test the simulated payment flow, timeline, documents, and next-step checklists. No real government submission or fee payment takes place."
        confirmLabel="Confirm & Save"
        cancelLabel="Review Again"
        onConfirm={handleConfirmSubmit}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function inputClass(hasError: boolean) {
  return `w-full rounded-xl bg-cream border px-4 py-2.5 text-sm text-espresso placeholder:text-espresso-soft/75 transition-colors focus:outline-coffee ${
    hasError ? 'border-[#963d2c] bg-[#fdf5f3]' : 'border-latte/80'
  }`;
}

function Field({
  label,
  required,
  hint,
  error,
  children,
}: {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-sm font-medium text-espresso">
        {label} {required && <span className="text-[#963d2c]">*</span>}
      </span>
      {children}
      {hint && !error && <span className="text-xs text-espresso-soft">{hint}</span>}
      {error && <FieldError message={error} />}
    </label>
  );
}

function FieldError({ message }: { message: string }) {
  return (
    <span role="alert" className="inline-flex items-start gap-1.5 text-xs text-[#963d2c]">
      <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
      <span>{message}</span>
    </span>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col sm:flex-row sm:justify-between gap-1 sm:gap-4">
      <dt className="text-espresso-soft shrink-0">{label}</dt>
      <dd className="text-espresso font-medium sm:text-right">{value}</dd>
    </div>
  );
}
