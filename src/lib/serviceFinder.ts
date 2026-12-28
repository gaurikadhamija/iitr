import { LICENCE_SERVICES, STATES_AND_RTOS } from '../data/officialData';
import type {
  AppLanguage,
  ApplicationRecord,
  EligibilityOutcome,
  FinderIntent,
  ServiceFinderAnswers,
  ServiceFinderRecommendation,
} from '../types/driveease';

export type FinderStepId =
  | 'intent'
  | 'currentLicence'
  | 'vehicleGroup'
  | 'existingValidity'
  | 'ageGroup'
  | 'stateCode';

/**
 * Computes only the relevant follow-up questions based on prior answers.
 * Avoids showing intimidating unnecessary fields.
 */
export function getVisibleFinderSteps(answers: ServiceFinderAnswers): FinderStepId[] {
  const steps: FinderStepId[] = ['intent', 'currentLicence'];

  if (answers.intent === 'new-ll' || answers.intent === 'new-dl' || answers.intent === 'unsure') {
    steps.push('vehicleGroup');
  }

  if (
    answers.intent === 'dl-renewal' ||
    answers.intent === 'idp' ||
    answers.intent === 'address-change' ||
    answers.intent === 'duplicate-dl' ||
    answers.currentLicence === 'dl-valid' ||
    answers.currentLicence === 'dl-expired' ||
    answers.currentLicence === 'll'
  ) {
    steps.push('existingValidity');
  }

  if (
    answers.intent === 'new-ll' ||
    answers.intent === 'new-dl' ||
    answers.intent === 'dl-renewal' ||
    answers.intent === 'unsure'
  ) {
    steps.push('ageGroup');
  }

  steps.push('stateCode');
  return steps;
}

function mapVehicleClasses(group?: ServiceFinderAnswers['vehicleGroup']): string[] {
  switch (group) {
    case 'two-wheeler-gearless':
      return ['MCWOG'];
    case 'two-wheeler-geared':
      return ['MCWG'];
    case 'car':
      return ['LMV'];
    case 'both':
      return ['MCWG', 'LMV'];
    default:
      return ['LMV'];
  }
}

export function resolveServiceId(answers: ServiceFinderAnswers): string {
  const intent: FinderIntent | undefined = answers.intent;

  if (intent === 'dl-renewal') return 'dl-renewal';
  if (intent === 'address-change') return 'address-change';
  if (intent === 'idp') return 'idp';
  if (intent === 'duplicate-dl') return 'duplicate-dl';

  if (intent === 'new-dl') {
    // If citizen does not yet hold a Learner's Licence, recommend starting with LL first
    if (answers.currentLicence === 'none') return 'new-ll';
    return 'new-dl';
  }

  if (intent === 'new-ll') return 'new-ll';

  // 'unsure' fallback based on current licence status
  if (answers.currentLicence === 'll') return 'new-dl';
  if (answers.currentLicence === 'dl-expired') return 'dl-renewal';
  if (answers.currentLicence === 'dl-lost') return 'duplicate-dl';
  if (answers.currentLicence === 'dl-valid') return 'dl-renewal';
  return 'new-ll';
}

export function buildServiceRecommendation(
  answers: ServiceFinderAnswers,
  language: AppLanguage = 'en'
): ServiceFinderRecommendation {
  const isHi = language === 'hi';
  const serviceId = resolveServiceId(answers);
  const service = LICENCE_SERVICES.find((s) => s.id === serviceId) || LICENCE_SERVICES[0];
  const stateObj = STATES_AND_RTOS.find((s) => s.code === answers.stateCode) || STATES_AND_RTOS[0];

  const whyMatch: string[] = [];
  const eligibilityNotes: string[] = [];
  const preparationNotes: string[] = [];
  const nextSteps: string[] = [];
  let outcome: EligibilityOutcome = 'likely-eligible';

  // Explain why this service matches
  if (answers.intent === 'new-dl' && answers.currentLicence === 'none') {
    whyMatch.push(
      isHi
        ? 'आपने स्थायी ड्राइविंग लाइसेंस चुना है, लेकिन अभी आपके पास लर्नर लाइसेंस नहीं है। आधिकारिक नियमों के अनुसार पहले लर्नर लाइसेंस से शुरुआत करनी होती है।'
        : 'You selected a Permanent Driving Licence, but indicated you do not hold a Learner’s Licence yet. Standard procedure starts with a Learner’s Licence first.'
    );
    outcome = 'official-verification';
  } else {
    whyMatch.push(
      isHi
        ? `आपके चुने गए उद्देश्य के आधार पर "${service.name}" सबसे उपयुक्त सेवा है।`
        : `Based on your goal, "${service.name}" is the closest matching service in DriveEase.`
    );
  }

  if (stateObj) {
    whyMatch.push(
      isHi
        ? `चयनित राज्य: ${stateObj.name} — ${stateObj.contactlessAadhaarNote}`
        : `Selected State: ${stateObj.name} — ${stateObj.contactlessAadhaarNote}`
    );
  }

  // Honest eligibility assessment without inventing legal criteria
  if (serviceId === 'new-ll') {
    if (answers.ageGroup === 'under-16') {
      outcome = 'official-verification';
      eligibilityNotes.push(
        isHi
          ? 'मौजूदा जानकारी के अनुसार मानक लर्नर लाइसेंस के लिए न्यूनतम आयु 16 वर्ष (गियरलेस ≤50cc, अभिभावक सहमति सहित) या 18 वर्ष (गियर वाहन / कार) है। आधिकारिक सत्यापन आवश्यक है।'
          : 'Based on the listed service guidance, standard Learner’s Licence rules start at age 16 (gearless ≤50cc with guardian consent) or 18+ for geared vehicles and cars. Official verification is required.'
      );
    } else if (answers.ageGroup === '16-17' && answers.vehicleGroup !== 'two-wheeler-gearless') {
      outcome = 'official-verification';
      eligibilityNotes.push(
        isHi
          ? '16–17 वर्ष की आयु में केवल गियरलेस मोटरसाइकिल (≤50cc) के लिए अभिभावक की सहमति से आवेदन का उल्लेख है। गियर वाहन/कार के लिए कृपया आधिकारिक नियम सत्यापित करें।'
          : 'Service guidance lists ages 16–17 only for gearless motorcycles (≤50cc) with guardian consent. For geared two-wheelers or cars, official eligibility requires verification.'
      );
    } else if (!answers.ageGroup || answers.ageGroup === 'prefer-not-to-say') {
      outcome = 'more-info-needed';
      eligibilityNotes.push(
        isHi
          ? 'आयु वर्ग साझा नहीं किया गया है — कृपया आवेदन शुरू करने से पहले अपनी पात्रता (16+ / 18+ और 40+ होने पर Form 1A) जांच लें।'
          : 'Age group was not shared — please review minimum age requirements (16+ / 18+, and Form 1A if aged 40+) before applying.'
      );
    } else {
      eligibilityNotes.push(
        isHi
          ? 'दर्ज जानकारी के आधार पर आप इस सेवा के लिए संभवतः पात्र हैं। अंतिम पात्रता की पुष्टि आधिकारिक Parivahan / Sarathi पोर्टल पर होगी।'
          : 'Based on your answers, you appear likely eligible to explore this service. Final eligibility is always confirmed officially on Parivahan / Sarathi.'
      );
    }
    if (answers.ageGroup === '40-plus') {
      eligibilityNotes.push(
        isHi
          ? '40 वर्ष या उससे अधिक आयु के आवेदकों के लिए पंजीकृत चिकित्सक द्वारा हस्ताक्षरित Form 1A चिकित्सा प्रमाण पत्र आवश्यक होने का उल्लेख है।'
          : 'Existing service guidance notes that applicants aged 40+ require a Form 1A medical certificate signed by a registered medical practitioner.'
      );
    }
  } else if (serviceId === 'new-dl') {
    if (answers.currentLicence === 'll' && answers.existingValidity === 'valid') {
      outcome = 'likely-eligible';
      eligibilityNotes.push(
        isHi
          ? 'यदि आपके वैध लर्नर लाइसेंस को जारी हुए कम से कम 30 दिन हो चुके हैं और वह समाप्त (180 दिन) नहीं हुआ है, तो आप संभवतः पात्र हैं।'
          : 'You appear likely eligible if your valid Learner’s Licence has been held for at least 30 days and has not crossed its 6-month (180-day) validity.'
      );
    } else if (answers.existingValidity === 'expired-under-1y' || answers.existingValidity === 'expired-over-1y') {
      outcome = 'official-verification';
      eligibilityNotes.push(
        isHi
          ? 'समाप्त लर्नर लाइसेंस को स्थायी लाइसेंस में बदलने से पहले आधिकारिक Parivahan / RTO पोर्टल पर स्थिति सत्यापित करना आवश्यक है।'
          : 'Because your existing licence appears expired, official verification on Parivahan / Sarathi is required before booking a permanent driving test.'
      );
    } else {
      outcome = 'more-info-needed';
      eligibilityNotes.push(
        isHi
          ? 'कृपया पुष्टि करें कि आपका लर्नर लाइसेंस कम से कम 30 दिनों से वैध है और उसी वाहन श्रेणी के लिए जारी है।'
          : 'Please confirm that your Learner’s Licence is valid for the exact vehicle class and has completed at least 30 days since issue.'
      );
    }
  } else if (serviceId === 'dl-renewal') {
    if (answers.existingValidity === 'expired-over-1y') {
      outcome = 'official-verification';
      eligibilityNotes.push(
        isHi
          ? '1 वर्ष से अधिक समाप्त लाइसेंस के मामले में मोटर वाहन नियमों के अनुसार पुनः परीक्षा (re-test) आवश्यक हो सकती है — कृपया RTO/Parivahan पर सत्यापित करें।'
          : 'Per existing service guidance, licences expired beyond 1 year may require a re-test of competence. Please verify exact requirements with your RTO / Parivahan.'
      );
    } else if (answers.existingValidity === 'unknown' || !answers.existingValidity) {
      outcome = 'more-info-needed';
      eligibilityNotes.push(
        isHi
          ? 'सटीक नवीनीकरण प्रक्रिया जानने के लिए अपने लाइसेंस की समाप्ति तिथि (expiry date) जांच लें।'
          : 'Check your existing licence expiry date to confirm whether standard renewal or late-fee/re-test rules apply.'
      );
    } else {
      outcome = 'likely-eligible';
      eligibilityNotes.push(
        isHi
          ? 'मौजूदा जानकारी के आधार पर आप नवीनीकरण के लिए संभवतः पात्र हैं (आयु 40+ होने पर Form 1A आवश्यक है)।'
          : 'Based on the entered information, you appear likely eligible to explore DL Renewal (Form 1A medical certificate applies for age 40+).'
      );
    }
  } else if (serviceId === 'idp') {
    if (answers.currentLicence === 'dl-valid' || answers.currentLicence === 'dl-expired') {
      outcome = answers.existingValidity === 'valid' ? 'likely-eligible' : 'official-verification';
      eligibilityNotes.push(
        isHi
          ? 'अंतरराष्ट्रीय ड्राइविंग परमिट के लिए वैध स्थायी भारतीय ड्राइविंग लाइसेंस, वैध पासपोर्ट और यात्रा विवरण आवश्यक हैं।'
          : 'An International Driving Permit requires a valid permanent Indian Driving Licence, valid passport, and applicable visa/travel documents. Verify RTO counter rules officially.'
      );
    } else {
      outcome = 'official-verification';
      eligibilityNotes.push(
        isHi
          ? 'IDP के लिए पहले वैध स्थायी भारतीय ड्राइविंग लाइसेंस होना आवश्यक है। आधिकारिक सत्यापन आवश्यक है।'
          : 'A valid permanent Indian Driving Licence is required before applying for an IDP. Official eligibility verification is required.'
      );
    }
  } else if (serviceId === 'duplicate-dl') {
    outcome =
      answers.currentLicence === 'dl-lost' || answers.currentLicence === 'dl-valid'
        ? 'likely-eligible'
        : 'more-info-needed';
    eligibilityNotes.push(
      isHi
        ? 'खोए/क्षतिग्रस्त कार्ड की जगह डुप्लिकेट लाइसेंस के लिए आपका मूल लाइसेंस वैध होना चाहिए (निलंबित या रद्द नहीं)।'
        : 'Replacement duplicate licence guidance requires an active, non-suspended licence; FIR/lost report rules vary by state.'
    );
  } else if (serviceId === 'address-change') {
    outcome = answers.currentLicence === 'none' ? 'official-verification' : 'likely-eligible';
    eligibilityNotes.push(
      isHi
        ? 'नए पते के लिए स्वीकार्य प्रमाण और संबंधित RTO अधिकार क्षेत्र का मिलान आवश्यक है।'
        : 'An acceptable proof of your new residential address matching the selected RTO jurisdiction is required. Cross-state NOC rules vary by state.'
    );
  }

  preparationNotes.push(
    isHi ? service.simpleSummary : service.summary,
    isHi
      ? `अनुमानित आधार शुल्क: ₹${service.estimatedBaseFee} से (राज्य/स्मार्ट कार्ड शुल्क अलग लागू)।`
      : `Indicative base fee: From ₹${service.estimatedBaseFee} (state, smart card, and postal charges vary).`,
    isHi ? stateObj.stateSpecificNotice : stateObj.stateSpecificNotice
  );

  nextSteps.push(
    isHi
      ? 'दस्तावेज़ केंद्र में जाकर आवश्यक प्रमाणों की जांच करें।'
      : 'Check the required document specifications in the Document Centre.',
    isHi
      ? 'मार्गदर्शित आवेदन शुरू करें — आपका चयनित राज्य और सेवा पहले से भरी रहेंगी।'
      : 'Start the Guided Application — your recommended service and state will pre-fill safely without erasing existing drafts.',
    service.isContactlessEligible
      ? isHi
        ? 'चुनिंदा राज्यों में Aadhaar e-KYC द्वारा ऑनलाइन प्रक्रिया उपलब्ध हो सकती है।'
        : 'Check whether Aadhaar e-KYC contactless processing applies in your selected state.'
      : isHi
        ? 'इस सेवा के लिए RTO विज़िट की आवश्यकता होती है — अपॉइंटमेंट के बाद RTO विज़िट सहायक खोलें।'
        : 'An RTO visit is typically required for this service — use the RTO Visit Preparation Assistant after booking a slot.'
  );

  const headline =
    outcome === 'likely-eligible'
      ? isHi
        ? 'दर्ज जानकारी के आधार पर संभवतः पात्र'
        : 'Likely eligible based on entered information'
      : outcome === 'more-info-needed'
        ? isHi
          ? 'अतिरिक्त जानकारी आवश्यक है'
          : 'Additional information required'
        : isHi
          ? 'आधिकारिक पात्रता सत्यापन आवश्यक'
          : 'Eligibility requiring official verification';

  return {
    serviceId: service.id,
    serviceName: service.name,
    outcome,
    headline,
    whyMatch,
    eligibilityNotes,
    preparationNotes,
    documentsToCheck: service.requiredDocuments,
    nextSteps,
    suggestedVehicleClasses: mapVehicleClasses(answers.vehicleGroup),
    suggestedChangeReason:
      serviceId === 'duplicate-dl'
        ? answers.currentLicence === 'dl-lost'
          ? 'Lost card'
          : 'Lost / Damaged card'
        : serviceId === 'address-change'
          ? 'Moved to new residential address'
          : undefined,
  };
}

export function findMatchingExistingApplication(
  applications: ApplicationRecord[],
  serviceId: string
): ApplicationRecord | undefined {
  return applications.find((a) => a.serviceId === serviceId && a.status !== 'Completed (Demo)');
}
