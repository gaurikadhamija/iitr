import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  FileText,
  Info,
  Save,
  Upload,
} from 'lucide-react';
import {
  LICENCE_SERVICES,
  STATES_AND_RTOS,
  VEHICLE_CLASSES,
} from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { ApplicationFormData } from '../types/driveease';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { DrivingLicence3DCard } from '../components/ui/DrivingLicence3DCard';
import { StatusIndicator } from '../components/ui/StatusIndicator';

const WIZARD_STEPS = [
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

export function ApplicationWizardPage() {
  const {
    selectedServiceId,
    selectedStateCode,
    selectedRtoCode,
    setStateAndRto,
    activeApplication,
    saveApplicationDraft,
    submitPrototypeApplication,
    allDocuments,
    updateDocumentUpload,
    ensureDocumentsForApplication,
    navigate,
    simpleMode,
    userProfile,
  } = useApp();

  const initialDraft =
    activeApplication && !activeApplication.isDemo && activeApplication.status === 'Draft'
      ? activeApplication
      : null;

  const [draftId, setDraftId] = useState<string | undefined>(initialDraft?.id);
  const [step, setStep] = useState<number>(() => {
    if (selectedServiceId) return 1; // Jump straight to State/RTO confirmation if coming from a service card
    return initialDraft ? Math.min(6, Math.max(0, initialDraft.currentWizardStep)) : 0;
  });

  const [serviceId, setServiceId] = useState<string>(
    selectedServiceId || initialDraft?.serviceId || LICENCE_SERVICES[0].id
  );
  const [stateCode, setStateCode] = useState<string>(initialDraft?.stateCode || selectedStateCode);
  const [rtoCode, setRtoCode] = useState<string>(initialDraft?.rtoCode || selectedRtoCode);
  const [formData, setFormData] = useState<ApplicationFormData>(() =>
    initialDraft?.formData
      ? initialDraft.formData
      : {
          ...EMPTY_FORM,
          fullName: userProfile.fullName || '',
          email: userProfile.email || '',
          mobile: userProfile.mobile || '',
        }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  useEffect(() => {
    if (selectedServiceId && LICENCE_SERVICES.some((s) => s.id === selectedServiceId)) {
      setServiceId(selectedServiceId);
    }
  }, [selectedServiceId]);

  const service = LICENCE_SERVICES.find((s) => s.id === serviceId) || LICENCE_SERVICES[0];
  const stateObj = STATES_AND_RTOS.find((s) => s.code === stateCode) || STATES_AND_RTOS[0];
  const rtoObj = stateObj.rtos.find((r) => r.code === rtoCode) || stateObj.rtos[0];

  const needsExistingLicence = service.category !== 'learners';

  // Ensure document rows exist once user reaches step 5 if draft exists
  const activeDocAppId = draftId || `preview-${service.id}`;
  const wizardDocs = useMemo(() => {
    if (draftId) {
      return allDocuments.filter((d) => d.applicationId === draftId);
    }
    return [];
  }, [allDocuments, draftId]);

  useEffect(() => {
    if (step === 5 && draftId) {
      ensureDocumentsForApplication(draftId);
    }
  }, [step, draftId, ensureDocumentsForApplication]);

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

  const validateStep = (targetStep: number): boolean => {
    const nextErrors: Record<string, string> = {};

    if (targetStep === 3) {
      if (!formData.fullName.trim() || formData.fullName.trim().length < 2) {
        nextErrors.fullName = 'Please enter your full name exactly as on your ID proof.';
      }
      if (!formData.dateOfBirth) {
        nextErrors.dateOfBirth = 'Please select your date of birth.';
      }
      if (!/^\d{10}$/.test(formData.mobile.replace(/\D/g, ''))) {
        nextErrors.mobile = 'Enter a valid 10-digit mobile number (e.g., 9876543210).';
      }
      if (!formData.presentAddress.trim()) {
        nextErrors.presentAddress = 'Enter your current residential address.';
      }
      if (!/^\d{6}$/.test(formData.pincode.trim())) {
        nextErrors.pincode = 'Enter a valid 6-digit PIN code.';
      }
    }

    if (targetStep === 4) {
      if (formData.vehicleClasses.length === 0) {
        nextErrors.vehicleClasses = 'Select at least one vehicle class.';
      }
      if (needsExistingLicence && !formData.existingLicenceNumber.trim()) {
        nextErrors.existingLicenceNumber = 'Please enter your existing Learner’s or Driving Licence number.';
      }
      if (service.category === 'duplicate' && !formData.changeReason.trim()) {
        nextErrors.changeReason = 'Briefly specify why a duplicate card is needed (e.g., Lost, Damaged).';
      }
    }

    if (targetStep === 6 && !formData.selfDeclarationAccepted) {
      nextErrors.selfDeclarationAccepted = 'Please confirm the acknowledgement box before continuing.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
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

    if (step === 4 && !draftId) {
      // Auto-create local draft when advancing to Documents so real uploads attach cleanly
      const saved = saveApplicationDraft({
        id: draftId,
        serviceId,
        stateCode,
        rtoCode: rtoObj.code,
        currentWizardStep: 5,
        formData,
      });
      setDraftId(saved.id);
    }

    if (step === 6) {
      setConfirmOpen(true);
      return;
    }

    setStep((prev) => Math.min(WIZARD_STEPS.length - 1, prev + 1));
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
    setSubmittedRef(record.referenceNumber);
    setStep(7);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleInlineFilePick = (docId: string, file: File | null) => {
    if (!file || !draftId) return;
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const sizeLabel = sizeKb >= 1024 ? `${(sizeKb / 1024).toFixed(1)} MB` : `${sizeKb} KB`;
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        updateDocumentUpload(docId, draftId, {
          fileName: file.name,
          fileSize: sizeLabel,
          fileType: file.type,
          previewUrl: typeof reader.result === 'string' ? reader.result : undefined,
        });
      };
      reader.readAsDataURL(file);
    } else {
      updateDocumentUpload(docId, draftId, {
        fileName: file.name,
        fileSize: sizeLabel,
        fileType: file.type || 'application/pdf',
      });
    }
  };

  return (
    <div id="tour-apply" className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            Guided Application
          </h1>
          <p className="mt-2 text-sm sm:text-base text-espresso-muted">
            {service.name} · {stateObj.name} ({rtoObj.code})
          </p>
        </div>
        {step < 7 && (
          <button
            onClick={handleSaveDraft}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors self-start sm:self-auto whitespace-nowrap"
          >
            <Save className="h-4 w-4 text-coffee" aria-hidden="true" />
            <span>Save Draft</span>
          </button>
        )}
      </div>

      {/* Prototype notice */}
      <div className="rounded-xl bg-beige/60 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold text-espresso">Interactive prototype:</strong> Data you enter here is saved only in your browser for demonstration. No real application is submitted to Parivahan Sarathi.
        </span>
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

      {/* Wizard Content + Live 3D Card Preview Split */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
      <div className={`${step >= 3 && step <= 6 ? 'xl:col-span-8' : 'xl:col-span-12'} rounded-[22px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-9 shadow-warm-sm`}>
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="space-y-6"
          >
            {/* STEP 0: Select Service */}
            {step === 0 && (
              <>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-espresso">Choose the service you need</h2>
                  <p className="mt-1.5 text-sm text-espresso-muted">
                    Select one option below. The remaining steps will adapt to match your choice.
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
                        className={`text-left p-5 rounded-2xl border transition-all ${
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
                    Enter sample or draft details exactly as they appear on your official proof documents.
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
                      type="text"
                      value={formData.fullName}
                      onChange={(e) => updateField('fullName', e.target.value)}
                      placeholder="Enter full name"
                      className={inputClass(Boolean(errors.fullName))}
                    />
                  </Field>

                  <Field label="Date of Birth" required error={errors.dateOfBirth}>
                    <input
                      type="date"
                      value={formData.dateOfBirth}
                      onChange={(e) => updateField('dateOfBirth', e.target.value)}
                      className={inputClass(Boolean(errors.dateOfBirth))}
                    />
                  </Field>

                  <Field label="Mobile Number" required error={errors.mobile} hint="10-digit number for SMS updates">
                    <input
                      type="tel"
                      value={formData.mobile}
                      onChange={(e) => updateField('mobile', e.target.value)}
                      placeholder="9876543210"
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
                        rows={2}
                        value={formData.presentAddress}
                        onChange={(e) => updateField('presentAddress', e.target.value)}
                        placeholder="House / Flat No., Street, Locality"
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
                      type="text"
                      maxLength={6}
                      value={formData.pincode}
                      onChange={(e) => updateField('pincode', e.target.value.replace(/\D/g, ''))}
                      placeholder="110017"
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
                    {VEHICLE_CLASSES.map((vc) => {
                      const checked = formData.vehicleClasses.includes(vc.code);
                      return (
                        <button
                          type="button"
                          key={vc.code}
                          onClick={() => toggleVehicleClass(vc.code)}
                          className={`flex items-start gap-3 p-4 rounded-xl border text-left transition-colors ${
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
                        type="text"
                        value={formData.existingLicenceNumber}
                        onChange={(e) => updateField('existingLicenceNumber', e.target.value.toUpperCase())}
                        placeholder="Enter licence number"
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
                      type="text"
                      value={formData.changeReason}
                      onChange={(e) => updateField('changeReason', e.target.value)}
                      placeholder="Briefly state the reason"
                      className={inputClass(Boolean(errors.changeReason))}
                    />
                  </Field>
                )}
              </>
            )}

            {/* STEP 5: Documents */}
            {step === 5 && (
              <>
                <div className="flex flex-wrap items-end justify-between gap-4">
                  <div>
                    <h2 className="font-display text-2xl font-semibold text-espresso">Upload applicable documents</h2>
                    <p className="mt-1.5 text-sm text-espresso-muted">
                      You can attach files now for preview or skip ahead and finish uploading later in Document Centre.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => navigate('documents')}
                    className="text-xs font-medium text-coffee hover:underline whitespace-nowrap"
                  >
                    Open full Document Centre
                  </button>
                </div>

                {wizardDocs.length === 0 ? (
                  <p className="text-sm text-espresso-muted py-4">
                    Your draft checklist is being prepared for {activeDocAppId}. Click &ldquo;Save Draft&rdquo; to attach files now, or continue to review.
                  </p>
                ) : (
                  <div className="divide-y divide-beige-deep/75">
                    {wizardDocs.map((doc) => (
                      <div key={doc.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-3">
                            <p className="text-sm font-semibold text-espresso">{doc.title}</p>
                            <StatusIndicator status={doc.status} />
                          </div>
                          <p className="text-xs text-espresso-muted mt-1">
                            {doc.acceptedFormats.join(', ')} · {doc.maxSizeLabel}
                          </p>
                          {doc.fileName && (
                            <p className="text-xs text-coffee mt-1 font-mono truncate">
                              {doc.fileName} ({doc.fileSize})
                            </p>
                          )}
                        </div>
                        <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 cursor-pointer transition-colors self-start sm:self-auto whitespace-nowrap shrink-0">
                          <Upload className="h-3.5 w-3.5 text-coffee" aria-hidden="true" />
                          <span>{doc.fileName ? 'Replace File' : 'Choose File'}</span>
                          <input
                            type="file"
                            className="sr-only"
                            accept=".jpg,.jpeg,.png,.pdf"
                            onChange={(e) => handleInlineFilePick(doc.id, e.target.files?.[0] || null)}
                          />
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {/* STEP 6: Review */}
            {step === 6 && (
              <>
                <div>
                  <h2 className="font-display text-2xl font-semibold text-espresso">Review your application</h2>
                  <p className="mt-1.5 text-sm text-espresso-muted">
                    Check everything calmly before saving your prototype submission.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 divide-y md:divide-y-0 md:divide-x divide-beige-deep/70">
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
                      label="Uploaded Files"
                      value={`${wizardDocs.filter((d) => d.fileName).length} of ${wizardDocs.length || 5} attached`}
                    />
                  </dl>
                </div>

                <div className="pt-4 border-t border-beige-deep/75">
                  <label className="flex items-start gap-3 cursor-pointer text-sm text-espresso">
                    <input
                      type="checkbox"
                      checked={formData.selfDeclarationAccepted}
                      onChange={(e) => updateField('selfDeclarationAccepted', e.target.checked)}
                      className="mt-1 h-4 w-4 accent-coffee rounded"
                    />
                    <span className="leading-relaxed">
                      I understand that this is a DriveEase prototype demonstration saved locally in my browser, and that real applications must be submitted on the official Parivahan / Sarathi portal.
                    </span>
                  </label>
                  {errors.selfDeclarationAccepted && (
                    <div className="mt-2">
                      <FieldError message={errors.selfDeclarationAccepted} />
                    </div>
                  )}
                </div>
              </>
            )}

            {/* STEP 7: Confirmation */}
            {step === 7 && (
              <div className="text-center py-6 max-w-lg mx-auto">
                <div className="mx-auto mb-5 h-16 w-16 rounded-full bg-beige flex items-center justify-center text-[#3c5e3a]">
                  <CheckCircle2 className="h-9 w-9" aria-hidden="true" />
                </div>
                <h2 className="font-display text-3xl font-semibold text-espresso">
                  Prototype application saved
                </h2>
                <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
                  Reference: <span className="font-mono font-medium text-espresso tabular-nums">{submittedRef || 'DE-PROTO'}</span>
                </p>
                <p className="mt-3 text-sm text-espresso-muted leading-relaxed">
                  Your demonstration record for <strong>{service.name}</strong> at <strong>{rtoObj.code}</strong> is now ready to explore in My Licence Journey, Document Centre, and Payments. Nothing was submitted to a government server.
                </p>
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() => navigate('journey')}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
                  >
                    <span>Open My Licence Journey</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    onClick={() => navigate('applications')}
                    className="px-5 py-3 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
                  >
                    View My Applications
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
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-beige-deep text-sm font-medium text-espresso hover:bg-beige/60 transition-colors disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1.5 px-6 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm active:scale-[0.98] whitespace-nowrap"
            >
              <span>{step === 6 ? 'Submit Prototype' : 'Continue'}</span>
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
          <div className="text-[11px] text-espresso-soft text-center leading-relaxed pt-1 border-t border-latte/40">
            {service.name} · {rtoObj.city}
          </div>
        </aside>
      )}
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Save prototype submission?"
        description="This creates a demonstration application in your local browser workspace so you can explore the timeline, documents, and next-step checklists. No real government submission or fee payment takes place."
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
    hasError ? 'border-[#963d2c]' : 'border-latte/80'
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
    <span role="alert" className="inline-flex items-center gap-1.5 text-xs text-[#963d2c]">
      <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
