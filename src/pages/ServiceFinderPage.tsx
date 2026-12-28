import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  Compass,
  FileCheck2,
  Home,
  Info,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { STATES_AND_RTOS } from '../data/officialData';
import {
  buildServiceRecommendation,
  findMatchingExistingApplication,
  getVisibleFinderSteps,
  type FinderStepId,
} from '../lib/serviceFinder';
import type {
  FinderAgeGroup,
  FinderCurrentLicence,
  FinderIntent,
  FinderValidity,
  FinderVehicleGroup,
  ServiceFinderAnswers,
} from '../types/driveease';

interface ChoiceOption<T extends string> {
  value: T;
  labelEn: string;
  labelHi: string;
  descEn: string;
  descHi: string;
}

const INTENT_OPTIONS: ChoiceOption<FinderIntent>[] = [
  {
    value: 'new-ll',
    labelEn: "Apply for a Learner's Licence (LL)",
    labelHi: 'लर्नर लाइसेंस (LL) के लिए आवेदन',
    descEn: 'First-time driver starting from the beginning.',
    descHi: 'पहली बार वाहन चलाने के लिए शुरुआती कदम।',
  },
  {
    value: 'new-dl',
    labelEn: 'Apply for a Permanent Driving Licence (DL)',
    labelHi: 'स्थायी ड्राइविंग लाइसेंस (DL) के लिए आवेदन',
    descEn: "Ready to upgrade from a Learner's Licence.",
    descHi: 'लर्नर लाइसेंस से स्थायी लाइसेंस पर जाएँ।',
  },
  {
    value: 'dl-renewal',
    labelEn: 'Renew an existing Driving Licence',
    labelHi: 'मौजूदा ड्राइविंग लाइसेंस नवीनीकरण',
    descEn: 'Licence is expiring soon or already expired.',
    descHi: 'लाइसेंस जल्द समाप्त होने वाला है या समाप्त हो गया है।',
  },
  {
    value: 'address-change',
    labelEn: 'Change address on my licence',
    labelHi: 'लाइसेंस पर पता बदलें',
    descEn: 'Moved to a new home or city.',
    descHi: 'नए घर या शहर में स्थानांतरित हुए हैं।',
  },
  {
    value: 'duplicate-dl',
    labelEn: 'Replace a lost or damaged licence',
    labelHi: 'खोए या क्षतिग्रस्त लाइसेंस की डुप्लिकेट प्रति',
    descEn: 'Request a duplicate smart card for an active licence.',
    descHi: 'सक्रिय लाइसेंस का डुप्लिकेट कार्ड प्राप्त करें।',
  },
  {
    value: 'idp',
    labelEn: 'International Driving Permit (IDP)',
    labelHi: 'अंतरराष्ट्रीय ड्राइविंग परमिट (IDP)',
    descEn: 'Planning to drive abroad with an Indian DL.',
    descHi: 'भारतीय DL के साथ विदेश में वाहन चलाने की योजना।',
  },
  {
    value: 'unsure',
    labelEn: "I'm not sure — help me pick",
    labelHi: 'पता नहीं — सही सेवा चुनने में मदद करें',
    descEn: 'Let DriveEase guide you using your current licence status.',
    descHi: 'अपनी वर्तमान लाइसेंस स्थिति से सही विकल्प जानें।',
  },
];

const CURRENT_LICENCE_OPTIONS: ChoiceOption<FinderCurrentLicence>[] = [
  {
    value: 'none',
    labelEn: 'I do not hold any Indian licence yet',
    labelHi: 'मेरे पास अभी कोई भारतीय लाइसेंस नहीं है',
    descEn: 'Starting fresh without LL or DL.',
    descHi: 'बिना LL या DL के नई शुरुआत।',
  },
  {
    value: 'll',
    labelEn: "I hold a Learner's Licence (LL)",
    labelHi: 'मेरे पास लर्नर लाइसेंस (LL) है',
    descEn: 'Valid temporary permit issued before DL.',
    descHi: 'स्थायी DL से पहले जारी अस्थायी परमिट।',
  },
  {
    value: 'dl-valid',
    labelEn: 'I hold a valid Permanent DL',
    labelHi: 'मेरे पास वैध स्थायी DL है',
    descEn: 'Currently active driving licence.',
    descHi: 'वर्तमान में सक्रिय ड्राइविंग लाइसेंस।',
  },
  {
    value: 'dl-expired',
    labelEn: 'My Permanent DL has expired',
    labelHi: 'मेरा स्थायी DL समाप्त हो चुका है',
    descEn: 'Past its printed validity date.',
    descHi: 'प्रिंट की गई वैधता तिथि निकल चुकी है।',
  },
  {
    value: 'dl-lost',
    labelEn: 'My DL card is lost, stolen, or damaged',
    labelHi: 'मेरा DL कार्ड खो गया, चोरी हो गया या क्षतिग्रस्त है',
    descEn: 'Need a replacement copy of my active licence.',
    descHi: 'सक्रिय लाइसेंस की प्रतिस्थापन प्रति चाहिए।',
  },
];

const VEHICLE_OPTIONS: ChoiceOption<FinderVehicleGroup>[] = [
  {
    value: 'two-wheeler-gearless',
    labelEn: 'Gearless two-wheeler (MCWOG / scooter)',
    labelHi: 'गियरलेस दोपहिया (MCWOG / स्कूटर)',
    descEn: 'Scooters and mopeds without manual gears.',
    descHi: 'बिना गियर वाले स्कूटर और मोपेड।',
  },
  {
    value: 'two-wheeler-geared',
    labelEn: 'Geared motorcycle (MCWG)',
    labelHi: 'गियर वाली मोटरसाइकिल (MCWG)',
    descEn: 'Motorcycles with clutch and gears.',
    descHi: 'क्लच और गियर वाली मोटरसाइकिल।',
  },
  {
    value: 'car',
    labelEn: 'Private car (LMV)',
    labelHi: 'निजी कार (LMV)',
    descEn: 'Light motor vehicle for personal use.',
    descHi: 'व्यक्तिगत उपयोग के लिए हल्का मोटर वाहन।',
  },
  {
    value: 'both',
    labelEn: 'Both motorcycle and car (MCWG + LMV)',
    labelHi: 'मोटरसाइकिल और कार दोनों (MCWG + LMV)',
    descEn: 'Apply for combined two-wheeler and four-wheeler classes.',
    descHi: 'दोपहिया और चौपहिया दोनों श्रेणियाँ एक साथ।',
  },
  {
    value: 'other',
    labelEn: 'Not sure / other category',
    labelHi: 'निश्चित नहीं / अन्य श्रेणी',
    descEn: 'We can verify exact vehicle class later in the wizard.',
    descHi: 'आवेदन विज़ार्ड में सटीक श्रेणी बाद में चुन सकते हैं।',
  },
];

const VALIDITY_OPTIONS: ChoiceOption<FinderValidity>[] = [
  {
    value: 'valid',
    labelEn: 'Currently valid',
    labelHi: 'वर्तमान में वैध',
    descEn: 'Not expired and more than 1 month remaining.',
    descHi: 'समाप्त नहीं हुआ है और 1 माह से अधिक शेष है।',
  },
  {
    value: 'expiring-soon',
    labelEn: 'Expiring within the next 1 year',
    labelHi: 'अगले 1 वर्ष के भीतर समाप्त हो रहा है',
    descEn: 'Good time to plan renewal in advance.',
    descHi: 'समय रहते नवीनीकरण की योजना बनाना उचित है।',
  },
  {
    value: 'expired-under-1y',
    labelEn: 'Expired less than 1 year ago',
    labelHi: '1 वर्ष से कम समय पहले समाप्त हुआ',
    descEn: 'Typically eligible for standard renewal guidance.',
    descHi: 'सामान्यतः मानक नवीनीकरण मार्गदर्शन लागू होता है।',
  },
  {
    value: 'expired-over-1y',
    labelEn: 'Expired more than 1 year ago',
    labelHi: '1 वर्ष से अधिक समय पहले समाप्त हुआ',
    descEn: 'May require competence re-test — verify officially.',
    descHi: 'पुनः परीक्षा की आवश्यकता हो सकती है — आधिकारिक सत्यापन करें।',
  },
  {
    value: 'unknown',
    labelEn: "I don't remember the exact date",
    labelHi: 'मुझे सटीक तिथि याद नहीं है',
    descEn: 'Check your physical card or DigiLocker / mParivahan.',
    descHi: 'अपना कार्ड या DigiLocker / mParivahan जांचें।',
  },
];

const AGE_OPTIONS: ChoiceOption<FinderAgeGroup>[] = [
  {
    value: 'under-16',
    labelEn: 'Under 16 years',
    labelHi: '16 वर्ष से कम',
    descEn: 'Standard learner rules have minimum age requirements.',
    descHi: 'लर्नर लाइसेंस के लिए न्यूनतम आयु नियम लागू होते हैं।',
  },
  {
    value: '16-17',
    labelEn: '16 – 17 years',
    labelHi: '16 – 17 वर्ष',
    descEn: 'Listed only for gearless ≤50cc with guardian consent.',
    descHi: 'अभिभावक सहमति से केवल गियरलेस ≤50cc के लिए।',
  },
  {
    value: '18-39',
    labelEn: '18 – 39 years',
    labelHi: '18 – 39 वर्ष',
    descEn: 'Standard adult age group for private classes.',
    descHi: 'निजी वाहन श्रेणियों के लिए सामान्य वयस्क आयु वर्ग।',
  },
  {
    value: '40-plus',
    labelEn: '40 years or older',
    labelHi: '40 वर्ष या उससे अधिक',
    descEn: 'Form 1A medical certificate applies as noted in service rules.',
    descHi: 'सेवा नियमों के अनुसार Form 1A चिकित्सा प्रमाण पत्र लागू होता है।',
  },
  {
    value: 'prefer-not-to-say',
    labelEn: 'Prefer not to say',
    labelHi: 'साझा नहीं करना चाहते',
    descEn: 'You can review official age criteria before applying.',
    descHi: 'आवेदन से पहले आधिकारिक आयु नियम देख सकते हैं।',
  },
];

export function ServiceFinderPage() {
  const {
    language,
    t,
    selectedStateCode,
    allApplications,
    savedRecommendations,
    saveRecommendation,
    deleteRecommendation,
    startApplicationFromFinder,
    resumeApplication,
    navigate,
  } = useApp();

  const isHi = language === 'hi';

  const [answers, setAnswers] = useState<ServiceFinderAnswers>({
    stateCode: selectedStateCode || 'DL',
  });
  const [stepIndex, setStepIndex] = useState(0);
  const [showResult, setShowResult] = useState(false);

  const visibleSteps = useMemo(() => getVisibleFinderSteps(answers), [answers]);
  const safeStepIndex = Math.min(stepIndex, Math.max(0, visibleSteps.length - 1));
  const currentStepId: FinderStepId = visibleSteps[safeStepIndex];

  const recommendation = useMemo(
    () => (showResult ? buildServiceRecommendation(answers, language) : null),
    [showResult, answers, language]
  );

  const existingMatch = useMemo(
    () =>
      recommendation
        ? findMatchingExistingApplication(allApplications, recommendation.serviceId)
        : undefined,
    [allApplications, recommendation]
  );

  const isAlreadySaved = useMemo(() => {
    if (!recommendation) return false;
    return savedRecommendations.some(
      (r) => r.serviceId === recommendation.serviceId && r.stateCode === (answers.stateCode || selectedStateCode)
    );
  }, [recommendation, savedRecommendations, answers.stateCode, selectedStateCode]);

  const currentStepValue = (() => {
    switch (currentStepId) {
      case 'intent':
        return answers.intent;
      case 'currentLicence':
        return answers.currentLicence;
      case 'vehicleGroup':
        return answers.vehicleGroup;
      case 'existingValidity':
        return answers.existingValidity;
      case 'ageGroup':
        return answers.ageGroup;
      case 'stateCode':
        return answers.stateCode;
    }
  })();

  const handleSelect = <K extends keyof ServiceFinderAnswers>(key: K, value: ServiceFinderAnswers[K]) => {
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const handleNext = () => {
    if (safeStepIndex < visibleSteps.length - 1) {
      setStepIndex(safeStepIndex + 1);
    } else {
      setShowResult(true);
    }
  };

  const handleBack = () => {
    if (showResult) {
      setShowResult(false);
    } else if (safeStepIndex > 0) {
      setStepIndex(safeStepIndex - 1);
    }
  };

  const handleReset = () => {
    setAnswers({ stateCode: selectedStateCode || 'DL' });
    setStepIndex(0);
    setShowResult(false);
  };

  const stepPrompt = (id: FinderStepId) => {
    switch (id) {
      case 'intent':
        return isHi
          ? 'आज आप ड्राइविंग लाइसेंस से जुड़ा कौन सा काम करना चाहते हैं?'
          : 'What are you trying to do today?';
      case 'currentLicence':
        return isHi
          ? 'अभी आपके पास कौन सा लाइसेंस है?'
          : 'What licence do you currently hold?';
      case 'vehicleGroup':
        return isHi
          ? 'आप किस प्रकार के वाहन के लिए आवेदन करना चाहते हैं?'
          : 'Which vehicle category are you looking for?';
      case 'existingValidity':
        return isHi
          ? 'आपके मौजूदा लाइसेंस की वैधता स्थिति क्या है?'
          : 'What is the validity status of your current licence?';
      case 'ageGroup':
        return isHi
          ? 'प्रारंभिक पात्रता जांच के लिए आपका आयु वर्ग क्या है?'
          : 'Which age group applies to you?';
      case 'stateCode':
        return isHi
          ? 'आप किस राज्य / केंद्र शासित प्रदेश से आवेदन कर रहे हैं?'
          : 'Which State or UT are you applying from?';
    }
  };

  const renderChoiceList = <T extends string>(
    options: ChoiceOption<T>[],
    selected: T | undefined,
    onPick: (val: T) => void
  ) => (
    <div className="grid gap-3 sm:grid-cols-2">
      {options.map((opt) => {
        const active = selected === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            onClick={() => onPick(opt.value)}
            className={`text-left rounded-2xl border p-4 transition-all ${
              active
                ? 'border-[#7A4F34] bg-[#F4EAD8] shadow-sm ring-1 ring-[#7A4F34]/30'
                : 'border-[#E8DCC3] bg-[#FCF9F3] hover:border-[#C7AE8D] hover:bg-[#F7F1E5]'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="font-semibold text-[#3B2A20] text-sm">
                  {isHi ? opt.labelHi : opt.labelEn}
                </p>
                <p className="mt-1 text-xs text-[#6B5748] leading-relaxed">
                  {isHi ? opt.descHi : opt.descEn}
                </p>
              </div>
              <span
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  active
                    ? 'border-[#7A4F34] bg-[#7A4F34] text-[#FCF9F3]'
                    : 'border-[#D5C3A5] bg-white'
                }`}
              >
                {active && <CheckCircle2 className="h-3.5 w-3.5" />}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );

  const outcomeStyles = {
    'likely-eligible': {
      bg: 'bg-[#EEF5EC] border-[#B7D3B0] text-[#2F5B31]',
      icon: CheckCircle2,
      label: isHi ? 'संभवतः पात्र (प्रारंभिक जांच)' : 'Likely Eligible (Preliminary)',
    },
    'more-info-needed': {
      bg: 'bg-[#FFF7E6] border-[#E7CD91] text-[#7D5618]',
      icon: Info,
      label: isHi ? 'अतिरिक्त जानकारी आवश्यक' : 'Additional Info Required',
    },
    'official-verification': {
      bg: 'bg-[#FDF0EB] border-[#E3B7A8] text-[#8B3B24]',
      icon: ShieldAlert,
      label: isHi ? 'आधिकारिक सत्यापन आवश्यक' : 'Official Verification Required',
    },
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 pb-8">
      {/* Header */}
      <div className="rounded-3xl border border-[#E8DCC3] bg-[#FCF9F3]/95 p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E8DCC3] bg-[#F4ECE0] px-3 py-1 text-xs font-medium text-[#7A4F34]">
              <Compass className="h-3.5 w-3.5" />
              <span>{isHi ? 'इंटरैक्टिव मार्गदर्शन' : 'Guided Recommendation'}</span>
            </div>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[#3B2A20] sm:text-3xl">
              {t('finder.title')}
            </h1>
            <p className="mt-2 text-sm text-[#6B5748] leading-relaxed">{t('finder.subtitle')}</p>
          </div>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8DCC3] bg-white px-3.5 py-2 text-xs font-medium text-[#5C4435] hover:bg-[#F6F1E6] transition-colors"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t('finder.startOver')}
          </button>
        </div>
      </div>

      {/* Main Step or Recommendation Card */}
      {!showResult ? (
        <div className="rounded-3xl border border-[#E8DCC3] bg-[#FCF9F3] p-6 shadow-sm sm:p-8">
          {/* Progress */}
          <div className="mb-6">
            <div className="flex items-center justify-between text-xs font-medium text-[#6B5748]">
              <span>
                {t('finder.progressLabel')} {safeStepIndex + 1} / {visibleSteps.length}
              </span>
              <span>{Math.round(((safeStepIndex + 1) / visibleSteps.length) * 100)}%</span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#ECE3D3]">
              <div
                className="h-full rounded-full bg-[#7A4F34] transition-all duration-300"
                style={{ width: `${((safeStepIndex + 1) / visibleSteps.length) * 100}%` }}
              />
            </div>
          </div>

          <h2 className="text-lg font-bold text-[#3B2A20] sm:text-xl">
            {stepPrompt(currentStepId)}
          </h2>
          <p className="mt-1 mb-5 text-xs text-[#7D6655]">
            {isHi
              ? 'आपका उत्तर केवल इस ब्राउज़र में मार्गदर्शन दिखाने के लिए उपयोग होता है।'
              : 'Your answers stay in this browser and only show tailored follow-up questions.'}
          </p>

          {currentStepId === 'intent' &&
            renderChoiceList(INTENT_OPTIONS, answers.intent, (v) => handleSelect('intent', v))}
          {currentStepId === 'currentLicence' &&
            renderChoiceList(CURRENT_LICENCE_OPTIONS, answers.currentLicence, (v) =>
              handleSelect('currentLicence', v)
            )}
          {currentStepId === 'vehicleGroup' &&
            renderChoiceList(VEHICLE_OPTIONS, answers.vehicleGroup, (v) =>
              handleSelect('vehicleGroup', v)
            )}
          {currentStepId === 'existingValidity' &&
            renderChoiceList(VALIDITY_OPTIONS, answers.existingValidity, (v) =>
              handleSelect('existingValidity', v)
            )}
          {currentStepId === 'ageGroup' &&
            renderChoiceList(AGE_OPTIONS, answers.ageGroup, (v) => handleSelect('ageGroup', v))}
          {currentStepId === 'stateCode' && (
            <div className="space-y-3">
              <label className="block text-xs font-semibold text-[#5C4435]">
                {isHi ? 'अपना राज्य चुनें' : 'Select your State / UT'}
              </label>
              <select
                value={answers.stateCode || selectedStateCode}
                onChange={(e) => handleSelect('stateCode', e.target.value)}
                className="w-full rounded-2xl border border-[#D9C8AE] bg-white px-4 py-3 text-sm text-[#3B2A20] focus:border-[#7A4F34] focus:outline-none focus:ring-2 focus:ring-[#7A4F34]/20"
              >
                {STATES_AND_RTOS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.name} ({st.code})
                  </option>
                ))}
              </select>
              {(() => {
                const chosen = STATES_AND_RTOS.find((s) => s.code === (answers.stateCode || selectedStateCode));
                return chosen ? (
                  <div className="rounded-2xl border border-[#E8DCC3] bg-[#F7F1E5] p-3.5 text-xs text-[#5C4435]">
                    <p className="font-semibold text-[#3B2A20]">{chosen.name}</p>
                    <p className="mt-1">{chosen.contactlessAadhaarNote}</p>
                  </div>
                ) : null;
              })()}
            </div>
          )}

          {/* Footer navigation */}
          <div className="mt-7 flex items-center justify-between border-t border-[#ECE3D3] pt-5">
            <button
              type="button"
              onClick={handleBack}
              disabled={safeStepIndex === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#E2D4BC] bg-white px-4 py-2.5 text-sm font-medium text-[#5C4435] hover:bg-[#F6F1E6] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('common.back')}
            </button>

            <button
              type="button"
              onClick={handleNext}
              disabled={!currentStepValue}
              className="inline-flex items-center gap-2 rounded-xl bg-[#7A4F34] px-5 py-2.5 text-sm font-semibold text-[#FCF9F3] shadow-sm hover:bg-[#66402A] disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              {safeStepIndex === visibleSteps.length - 1 ? (
                <>
                  <Sparkles className="h-4 w-4" />
                  {t('finder.seeRecommendation')}
                </>
              ) : (
                <>
                  {t('common.continue')}
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </div>
        </div>
      ) : recommendation ? (
        <div className="space-y-5">
          {/* Existing matching application notice */}
          {existingMatch && (
            <div className="rounded-2xl border border-[#D8B480] bg-[#FDF5E7] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="h-5 w-5 shrink-0 text-[#8F5A1C] mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[#4A3114]">
                    {t('finder.existingAppTitle')} — {existingMatch.referenceNumber}
                  </p>
                  <p className="text-xs text-[#6B5030] mt-0.5">
                    {t('finder.existingAppDesc')} ({existingMatch.status})
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => resumeApplication(existingMatch.id)}
                className="rounded-xl bg-[#8F5A1C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#774814] transition-colors"
              >
                {t('finder.resumeExisting')}
              </button>
            </div>
          )}

          {/* Main Recommendation Card */}
          <div className="rounded-3xl border border-[#E8DCC3] bg-[#FCF9F3] p-6 shadow-sm sm:p-8 space-y-6">
            {(() => {
              const st = outcomeStyles[recommendation.outcome];
              const Icon = st.icon;
              return (
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#ECE3D3] pb-5">
                  <div>
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${st.bg}`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                      {st.label}
                    </span>
                    <h2 className="mt-3 text-2xl font-bold text-[#3B2A20]">
                      {recommendation.serviceName}
                    </h2>
                    <p className="mt-1 text-sm text-[#6B5748]">{recommendation.headline}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      saveRecommendation(
                        recommendation,
                        answers,
                        answers.stateCode || selectedStateCode,
                        existingMatch?.id
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                      isAlreadySaved
                        ? 'border-[#B7D3B0] bg-[#EEF5EC] text-[#2F5B31]'
                        : 'border-[#D9C8AE] bg-white text-[#5C4435] hover:bg-[#F6F1E6]'
                    }`}
                  >
                    {isAlreadySaved ? (
                      <>
                        <BookmarkCheck className="h-4 w-4" />
                        {t('finder.savedBadge')}
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-4 w-4" />
                        {t('finder.saveRecommendation')}
                      </>
                    )}
                  </button>
                </div>
              );
            })()}

            <div className="grid gap-5 md:grid-cols-2">
              <div className="rounded-2xl border border-[#ECE3D3] bg-[#F8F3E9] p-4">
                <h3 className="text-sm font-semibold text-[#3B2A20]">{t('finder.whyMatch')}</h3>
                <ul className="mt-2.5 space-y-2 text-xs text-[#5C4435] leading-relaxed">
                  {recommendation.whyMatch.map((item, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#7A4F34]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#ECE3D3] bg-[#F8F3E9] p-4">
                <h3 className="text-sm font-semibold text-[#3B2A20]">
                  {t('finder.eligibilityNotes')}
                </h3>
                <ul className="mt-2.5 space-y-2 text-xs text-[#5C4435] leading-relaxed">
                  {recommendation.eligibilityNotes.map((item, i) => (
                    <li key={i} className="flex gap-2">
                      <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-[#B88A5A]" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#ECE3D3] bg-white p-4">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-[#3B2A20]">
                  <FileCheck2 className="h-4 w-4 text-[#7A4F34]" />
                  {t('finder.docsToCheck')}
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#5C4435]">
                  {recommendation.documentsToCheck.map((doc, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-[#8D6C52]" />
                      <span>{doc}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl border border-[#ECE3D3] bg-white p-4">
                <h3 className="text-sm font-semibold text-[#3B2A20]">{t('finder.nextSteps')}</h3>
                <ol className="mt-2.5 space-y-2 text-xs text-[#5C4435] list-decimal list-inside leading-relaxed">
                  {recommendation.nextSteps.map((step, i) => (
                    <li key={i}>{step}</li>
                  ))}
                </ol>
              </div>
            </div>

            {/* Preparation Notes */}
            <div className="rounded-2xl border border-[#E8DCC3] bg-[#F4ECE0]/70 p-4 text-xs text-[#5C4435] space-y-1">
              <p className="font-semibold text-[#3B2A20]">{t('finder.prepNotes')}</p>
              {recommendation.preparationNotes.map((note, idx) => (
                <p key={idx}>{note}</p>
              ))}
            </div>

            {/* Smart Actions */}
            <div className="flex flex-wrap items-center gap-3 border-t border-[#ECE3D3] pt-5">
              <button
                type="button"
                onClick={() =>
                  startApplicationFromFinder({
                    serviceId: recommendation.serviceId,
                    stateCode: answers.stateCode || selectedStateCode,
                    vehicleClasses: recommendation.suggestedVehicleClasses,
                    changeReason: recommendation.suggestedChangeReason,
                  })
                }
                className="inline-flex items-center gap-2 rounded-xl bg-[#7A4F34] px-5 py-2.5 text-sm font-semibold text-[#FCF9F3] shadow-sm hover:bg-[#66402A] transition-colors"
              >
                {t('finder.startApplication')}
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate('documents')}
                className="rounded-xl border border-[#D9C8AE] bg-white px-4 py-2.5 text-sm font-medium text-[#3B2A20] hover:bg-[#F6F1E6] transition-colors"
              >
                {t('finder.viewDocs')}
              </button>

              <button
                type="button"
                onClick={() => navigate('services', { serviceId: recommendation.serviceId })}
                className="rounded-xl border border-[#D9C8AE] bg-white px-4 py-2.5 text-sm font-medium text-[#3B2A20] hover:bg-[#F6F1E6] transition-colors"
              >
                {t('finder.exploreDetails')}
              </button>

              <button
                type="button"
                onClick={() => navigate('home')}
                className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#6B5748] hover:text-[#3B2A20]"
              >
                <Home className="h-4 w-4" />
                {t('finder.returnHome')}
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-[#7D6655] leading-relaxed">
                {t('finder.disclaimer')}
              </p>
              <button
                type="button"
                onClick={handleBack}
                className="shrink-0 text-xs font-medium text-[#7A4F34] underline-offset-2 hover:underline"
              >
                {t('common.back')}
              </button>
            </div>
          </div>
        </div>
      ) : null}

      {/* Saved Recommendations */}
      {savedRecommendations.length > 0 && (
        <div className="rounded-3xl border border-[#E8DCC3] bg-[#FCF9F3] p-6 shadow-sm">
          <h3 className="text-base font-bold text-[#3B2A20]">{t('finder.savedTitle')}</h3>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {savedRecommendations.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-[#E8DCC3] bg-white p-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#3B2A20]">{item.serviceName}</p>
                    <button
                      type="button"
                      onClick={() => deleteRecommendation(item.id)}
                      aria-label={t('common.delete')}
                      className="rounded-lg p-1 text-[#8D7A69] hover:bg-[#F6F1E6] hover:text-[#8B3B24]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-[#6B5748]">{item.headline}</p>
                  <p className="mt-1 text-[11px] text-[#8D7A69]">
                    {item.stateCode} · {item.savedAt}
                  </p>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      startApplicationFromFinder({
                        serviceId: item.serviceId,
                        stateCode: item.stateCode,
                      })
                    }
                    className="rounded-lg bg-[#7A4F34] px-3 py-1.5 text-xs font-medium text-[#FCF9F3] hover:bg-[#66402A]"
                  >
                    {t('finder.startApplication')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setAnswers(item.answers);
                      setShowResult(true);
                    }}
                    className="rounded-lg border border-[#E2D4BC] px-3 py-1.5 text-xs font-medium text-[#5C4435] hover:bg-[#F6F1E6]"
                  >
                    {t('common.viewDetails')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
