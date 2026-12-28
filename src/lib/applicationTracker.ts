import type {
  AppLanguage,
  ApplicationRecord,
  AppointmentRecord,
  DocumentItem,
  PaymentRecord,
  SmartNextAction,
  StatusExplanation,
  TrackerActivityEvent,
  TrackingMilestone,
} from '../types/driveease';
import { computeDocumentReadiness } from './documentReadiness';

function isActiveAppointment(a: AppointmentRecord): boolean {
  return a.status === 'Confirmed' || a.status === 'Rescheduled' || a.status === 'Pending Slot';
}

/**
 * Recommends the single most relevant next action strictly from existing workspace records.
 * Never invents progress or recommends irrelevant steps.
 */
export function getSmartNextAction(
  app: ApplicationRecord,
  docs: DocumentItem[],
  payments: PaymentRecord[],
  appointments: AppointmentRecord[],
  language: AppLanguage = 'en'
): SmartNextAction {
  const isHi = language === 'hi';
  const appDocs = docs.filter((d) => d.applicationId === app.id);
  const readiness = computeDocumentReadiness(appDocs);
  const appPayments = payments.filter((p) => p.applicationId === app.id);
  const hasPaid = appPayments.some((p) => p.status === 'Successful');
  const failedPay = appPayments.find((p) => p.status === 'Failed');
  const pendingPay = appPayments.find((p) => p.status === 'Pending');
  const activeApt = appointments.find((a) => a.applicationId === app.id && isActiveAppointment(a));

  if (app.status === 'Completed (Demo)') {
    return {
      title: isHi ? 'आवेदन पूर्ण (डेमो रिकॉर्ड)' : 'Application completed (Demo record)',
      description: isHi
        ? 'यह नमूना आवेदन सभी चरण पूरे कर चुका है। आप टाइमलाइन या संबंधित रसीद देख सकते हैं।'
        : 'All stages are completed for this demonstration record. Review the timeline or saved receipt summary anytime.',
      urgency: 'low',
      actionPage: 'journey',
      actionLabel: isHi ? 'टाइमलाइन देखें' : 'View Timeline',
      applicationId: app.id,
    };
  }

  if (app.status === 'Draft') {
    return {
      title: isHi ? 'अपना अधूरा आवेदन जारी रखें' : 'Resume your incomplete application',
      description: isHi
        ? `यह ड्राफ़्ट चरण ${Math.min(8, app.currentWizardStep + 1)} पर सुरक्षित है। जहाँ छोड़ा था वहीं से आगे बढ़ें।`
        : `Your draft is saved at step ${Math.min(8, app.currentWizardStep + 1)} of 8. Continue without re-entering saved details.`,
      urgency: 'medium',
      actionPage: 'apply',
      actionLabel: isHi ? 'आवेदन जारी रखें' : 'Resume Application',
      applicationId: app.id,
    };
  }

  if (appDocs.length > 0 && (readiness.invalidCount > 0 || readiness.missingCount > 0)) {
    const count = readiness.invalidCount + readiness.missingCount;
    return {
      title: isHi ? 'दस्तावेज़ पूरे करें' : 'Complete missing or flagged documents',
      description: isHi
        ? `${count} अनिवार्य दस्तावेज़ पर ध्यान देना बाकी है। दस्तावेज़ केंद्र खोलकर उन्हें सही करें।`
        : `${count} mandatory document item${count === 1 ? '' : 's'} need upload or correction before verification.`,
      urgency: 'high',
      actionPage: 'documents',
      actionLabel: isHi ? 'दस्तावेज़ केंद्र खोलें' : 'Open Document Centre',
      applicationId: app.id,
    };
  }

  if (failedPay && !hasPaid) {
    return {
      title: isHi ? 'असफल भुगतान पुनः प्रयास करें' : 'Retry your failed payment',
      description: isHi
        ? `प्रयास ${failedPay.referenceNumber} असफल रहा। आपका आवेदन सुरक्षित है — भुगतान पृष्ठ पर स्थिति जांचकर पुनः प्रयास करें।`
        : `Attempt ${failedPay.referenceNumber} failed. Your application and documents remain saved — recover safely in Payments.`,
      urgency: 'high',
      actionPage: 'payments',
      actionLabel: isHi ? 'भुगतान पुनः प्रयास करें' : 'Open Payments',
      applicationId: app.id,
    };
  }

  if (pendingPay && !hasPaid) {
    return {
      title: isHi ? 'लंबित भुगतान स्थिति जांचें' : 'Verify pending payment status',
      description: isHi
        ? `संदर्भ ${pendingPay.referenceNumber} लंबित है। दो बार भुगतान से पहले स्थिति की जांच करें।`
        : `Reference ${pendingPay.referenceNumber} is pending settlement. Verify status before retrying to avoid duplicate payment.`,
      urgency: 'medium',
      actionPage: 'payments',
      actionLabel: isHi ? 'भुगतान जांचें' : 'Check Payment Status',
      applicationId: app.id,
    };
  }

  if (activeApt) {
    return {
      title: isHi ? 'आगामी RTO अपॉइंटमेंट की तैयारी करें' : 'Prepare for your upcoming RTO appointment',
      description: isHi
        ? `${activeApt.date} · ${activeApt.timeSlot} (${activeApt.rtoCode})। विज़िट सूची खोलकर मूल कागज़ और प्रतियाँ जांचें।`
        : `${activeApt.date} · ${activeApt.timeSlot} (${activeApt.rtoCode}). Review originals, copies, and reminders in the Visit Assistant.`,
      urgency: 'medium',
      actionPage: 'rto-assistant',
      actionLabel: isHi ? 'विज़िट सूची खोलें' : 'Open Visit Checklist',
      applicationId: app.id,
    };
  }

  if (app.category === 'driving' || app.category === 'other') {
    return {
      title: isHi ? 'अपॉइंटमेंट जानकारी देखें' : 'Check appointment information',
      description: isHi
        ? 'इस सेवा के लिए सामान्यतः RTO सत्यापन या ड्राइविंग टेस्ट स्लॉट आवश्यक होता है।'
        : 'This service typically requires an RTO verification or driving skill test appointment.',
      urgency: 'low',
      actionPage: 'appointments',
      actionLabel: isHi ? 'अपॉइंटमेंट देखें' : 'Check Appointments',
      applicationId: app.id,
    };
  }

  return {
    title: isHi ? 'लाइसेंस यात्रा प्रगति देखें' : 'Review application progress',
    description: isHi
      ? 'सभी उपलब्ध कदम और आधिकारिक सत्यापन नोट्स अपनी टाइमलाइन पर देखें।'
      : 'Track each applicable milestone and read plain-language instructions in My Licence Journey.',
    urgency: 'low',
    actionPage: 'journey',
    actionLabel: isHi ? 'यात्रा खोलें' : 'Open Licence Journey',
    applicationId: app.id,
  };
}

/**
 * Generates plain-language status explanation across 5 required citizen dimensions.
 */
export function getStatusExplanation(
  app: ApplicationRecord,
  docs: DocumentItem[],
  payments: PaymentRecord[],
  appointments: AppointmentRecord[],
  language: AppLanguage = 'en'
): StatusExplanation {
  const isHi = language === 'hi';
  const appDocs = docs.filter((d) => d.applicationId === app.id);
  const readiness = computeDocumentReadiness(appDocs);
  const appPayments = payments.filter((p) => p.applicationId === app.id);
  const hasPaid = appPayments.some((p) => p.status === 'Successful');
  const hasPendingPay = appPayments.some((p) => p.status === 'Pending');
  const hasFailedPay = appPayments.some((p) => p.status === 'Failed') && !hasPaid;
  const activeApt = appointments.find((a) => a.applicationId === app.id && isActiveAppointment(a));

  if (app.status === 'Draft') {
    return {
      statusLabel: isHi ? 'ड्राफ़्ट (अधूरा)' : 'Draft (Incomplete)',
      meaning: isHi
        ? 'आपका आवेदन सुरक्षित सहेजा गया है, लेकिन अभी जमा नहीं हुआ है।'
        : 'Your application details are saved safely, but it has not been submitted yet.',
      whatHappened: isHi
        ? `आपने ${app.serviceName} शुरू किया है और आपकी जानकारी स्थानीय रूप से सुरक्षित है।`
        : `You started ${app.serviceName} and saved progress up to step ${Math.min(8, app.currentWizardStep + 1)}.`,
      whatIsHappening: isHi
        ? 'आवेदन पूरा होने की प्रतीक्षा है।'
        : 'Waiting for you to finish the remaining wizard steps and document checklist.',
      citizenActionRequired: true,
      nextExpectedStep: isHi
        ? 'विज़ार्ड जारी रखें और दस्तावेज़ तैयार करें।'
        : 'Resume the Guided Application and complete your document readiness checks.',
    };
  }

  if (app.status === 'Completed (Demo)') {
    return {
      statusLabel: isHi ? 'पूर्ण (डेमो स्थिति)' : 'Completed (Demo Status)',
      meaning: isHi
        ? 'यह नमूना आवेदन सभी चरण पूरे कर चुका है। यह वास्तविक सरकारी अनुमोदन नहीं है।'
        : 'This sample demonstration application has completed every stage. It is not an official government approval.',
      whatHappened: isHi
        ? 'दस्तावेज़, शुल्क, परीक्षण और स्वीकृति के सभी नमूना चरण पूर्ण दर्शाए गए हैं।'
        : 'All sample documentation, fee, verification, and issuance milestones are marked complete.',
      whatIsHappening: isHi
        ? 'आगे किसी कार्यवाही की आवश्यकता नहीं है।'
        : 'No further prototype action is needed for this record.',
      citizenActionRequired: false,
      nextExpectedStep: isHi
        ? 'वास्तविक लाइसेंस के लिए हमेशा Parivahan / DigiLocker जांचें।'
        : 'For real driving licences, verify issuance directly on Parivahan / DigiLocker.',
    };
  }

  if (appDocs.length > 0 && (readiness.invalidCount > 0 || readiness.missingCount > 0)) {
    return {
      statusLabel: isHi ? 'दस्तावेज़ लंबित' : 'Documents Pending',
      meaning: isHi
        ? 'कुछ आवश्यक दस्तावेज़ अभी अपलोड नहीं हुए हैं या उनमें सुधार आवश्यक है।'
        : 'Some required documents have not yet been uploaded or need correction after local validation.',
      whatHappened: isHi
        ? 'आपका आवेदन संदर्भ सहेजा गया है और दस्तावेज़ जांच चल रही है।'
        : 'Your application record is saved and documents were scanned for readiness.',
      whatIsHappening: isHi
        ? `${readiness.missingCount} बाकी और ${readiness.invalidCount} सुधार-आवश्यक दस्तावेज़ मिले हैं।`
        : `${readiness.missingCount} missing and ${readiness.invalidCount} flagged mandatory document(s) detected.`,
      citizenActionRequired: true,
      nextExpectedStep: isHi
        ? 'दस्तावेज़ केंद्र खोलकर सही फ़ाइलें अपलोड करें।'
        : 'Open Document Centre to upload or replace the highlighted items.',
    };
  }

  if (hasFailedPay || hasPendingPay) {
    return {
      statusLabel: isHi ? 'भुगतान लंबित' : 'Payment Pending',
      meaning: isHi
        ? 'आवेदन आगे बढ़ाने के लिए शुल्क भुगतान स्थिति की पुष्टि या पुनः प्रयास आवश्यक है।'
        : 'Your application requires payment completion or reconciliation before proceeding.',
      whatHappened: isHi
        ? 'आवेदन और दस्तावेज़ सुरक्षित रूप से सहेजे जा चुके हैं।'
        : 'Your application details and document checklist remain safely preserved.',
      whatIsHappening: hasFailedPay
        ? isHi
          ? 'पिछला सिम्युलेटेड भुगतान असफल रहा।'
          : 'The previous simulated payment attempt failed.'
        : isHi
          ? 'भुगतान निपटान की प्रतीक्षा है।'
          : 'The simulated payment is awaiting settlement verification.',
      citizenActionRequired: true,
      nextExpectedStep: isHi
        ? 'भुगतान पृष्ठ खोलकर स्थिति जांचें या पुनः प्रयास करें।'
        : 'Open Payments to verify status or retry safely.',
    };
  }

  if (activeApt) {
    return {
      statusLabel: isHi ? 'अपॉइंटमेंट निर्धारित' : 'Appointment Scheduled',
      meaning: isHi
        ? 'आपकी RTO विज़िट का समय निर्धारित हो गया है।'
        : 'Your RTO visit slot has been scheduled (demonstration record).',
      whatHappened: isHi
        ? `आवेदन सहेजा गया और स्लॉट ${activeApt.date} (${activeApt.timeSlot}) चुना गया।`
        : `Your application is saved and slot ${activeApt.date} (${activeApt.timeSlot}) is booked.`,
      whatIsHappening: isHi
        ? 'विज़िट से पहले मूल दस्तावेज़ और प्रतियाँ तैयार करें।'
        : 'Prepare originals, photocopies, and confirmations before visiting the RTO.',
      citizenActionRequired: true,
      nextExpectedStep: isHi
        ? 'अपनी RTO विज़िट तैयारी चेकलिस्ट खोलें।'
        : 'Open your RTO Visit Preparation checklist.',
    };
  }

  return {
    statusLabel: isHi ? 'समीक्षा में (डेमो)' : app.status,
    meaning: isHi
      ? 'यह प्रोटोटाइप आवेदन सुरक्षित है और अगले चरण की प्रतीक्षा कर रहा है।'
      : 'This prototype application is saved and progressing through its applicable companion stages.',
    whatHappened: isHi
      ? `संदर्भ ${app.referenceNumber} ${app.createdAt} को बनाया गया था।`
      : `Reference ${app.referenceNumber} was created on ${app.createdAt}.`,
    whatIsHappening: isHi
      ? 'टाइमलाइन पर उपलब्ध अगले चरण की जानकारी देखें।'
      : 'Review the next milestone on your visual application journey.',
    citizenActionRequired: false,
    nextExpectedStep: isHi
      ? 'अपॉइंटमेंट या दस्तावेज़ स्थिति की नियमित जांच करें।'
      : 'Monitor upcoming reminders in your Notification Centre and verify official updates on Parivahan.',
  };
}

/**
 * Builds applicable-only visual tracking milestones mapped from the 9-step framework.
 * Never displays irrelevant milestones for contactless or non-test services.
 */
export function buildApplicableMilestones(
  app: ApplicationRecord,
  docs: DocumentItem[],
  payments: PaymentRecord[],
  appointments: AppointmentRecord[],
  language: AppLanguage = 'en'
): TrackingMilestone[] {
  const isHi = language === 'hi';
  const appDocs = docs.filter((d) => d.applicationId === app.id);
  const readiness = computeDocumentReadiness(appDocs);
  const appPayments = payments.filter((p) => p.applicationId === app.id);
  const hasPaid = appPayments.some((p) => p.status === 'Successful');
  const hasFailedPay = appPayments.some((p) => p.status === 'Failed') && !hasPaid;
  const hasPendingPay = appPayments.some((p) => p.status === 'Pending') && !hasPaid;
  const activeApt = appointments.find((a) => a.applicationId === app.id && isActiveAppointment(a));
  const completedApt = appointments.find((a) => a.applicationId === app.id && a.status === 'Completed');

  const isCompletedApp = app.status === 'Completed (Demo)';
  const isSubmitted = app.status !== 'Draft';
  const requiresRtoVisit = app.category === 'driving' || app.category === 'other' || Boolean(activeApt || completedApt);
  const requiresSkillOrKnowledgeTest = app.category === 'driving' || app.category === 'learners';

  const milestones: Omit<TrackingMilestone, 'stepNumber'>[] = [
    {
      id: 'ms-started',
      title: isHi ? 'आवेदन शुरू हुआ' : 'Application Started',
      status: 'Completed',
      lastUpdated: app.createdAt,
      explanation: isHi
        ? `${app.serviceName} के लिए आपका कार्यक्षेत्र रिकॉर्ड बनाया गया।`
        : `Workspace record created for ${app.serviceName}.`,
    },
    {
      id: 'ms-submitted',
      title: isHi ? 'आवेदन जमा किया गया' : 'Application Submitted',
      status: isSubmitted ? 'Completed' : 'In Progress',
      lastUpdated: isSubmitted ? app.updatedAt : undefined,
      explanation: isSubmitted
        ? isHi
          ? 'प्रोटोटाइप आवेदन सहेजा गया (सरकारी सर्वर पर नहीं भेजा गया)।'
          : 'Prototype application saved (not sent to a government server).'
        : isHi
          ? 'विज़ार्ड में शेष चरण पूरे करें और जमा करें।'
          : 'Complete the remaining wizard steps to save your prototype submission.',
      actionPage: isSubmitted ? undefined : 'apply',
      actionLabel: isSubmitted ? undefined : isHi ? 'आवेदन जारी रखें' : 'Resume Application',
    },
    {
      id: 'ms-docs',
      title: isHi ? 'दस्तावेज़ समीक्षा में' : 'Documents Under Review',
      status: isCompletedApp
        ? 'Completed'
        : appDocs.length > 0 && (readiness.invalidCount > 0 || readiness.missingCount > 0)
          ? 'Action Required'
          : appDocs.length > 0 && readiness.isReadyForSubmission
            ? 'Completed'
            : isSubmitted
              ? 'In Progress'
              : 'Pending',
      explanation: isHi
        ? appDocs.length > 0
          ? `${readiness.validatedCount} स्थानीय जांच पूर्ण · ${readiness.missingCount} बाकी`
          : 'आवश्यक दस्तावेज़ दस्तावेज़ केंद्र में जांचें।'
        : appDocs.length > 0
          ? `${readiness.validatedCount} validated locally · ${readiness.missingCount} missing · ${readiness.invalidCount} flagged`
          : 'Upload and check required documents in the Document Centre.',
      actionPage: 'documents',
      actionLabel: isHi ? 'दस्तावेज़ देखें' : 'Open Documents',
    },
    {
      id: 'ms-payment',
      title: isHi ? 'शुल्क भुगतान' : 'Fee Payment',
      status: isCompletedApp || hasPaid
        ? 'Completed'
        : hasFailedPay
          ? 'Action Required'
          : hasPendingPay
            ? 'In Progress'
            : isSubmitted
              ? 'Pending'
              : 'Pending',
      explanation: hasPaid
        ? isHi
          ? 'सिम्युलेटेड शुल्क रसीद उपलब्ध है।'
          : 'Simulated payment receipt recorded (no real money charged).'
        : hasFailedPay
          ? isHi
            ? 'भुगतान प्रयास असफल रहा — कृपया पुनः प्रयास करें।'
            : 'Simulated payment failed — retry safely without losing data.'
          : hasPendingPay
            ? isHi
              ? 'भुगतान सत्यापन की प्रतीक्षा है।'
              : 'Simulated payment pending reconciliation.'
            : isHi
              ? 'अनुमानित शुल्क देखें और भुगतान परिणाम का अभ्यास करें।'
              : 'Estimate indicative fees or test payment recovery.',
      actionPage: 'payments',
      actionLabel: isHi ? 'भुगतान खोलें' : 'Open Payments',
    },
  ];

  if (requiresRtoVisit) {
    milestones.push({
      id: 'ms-appointment',
      title: isHi ? 'अपॉइंटमेंट निर्धारित' : 'Appointment Scheduled',
      status: isCompletedApp || completedApt
        ? 'Completed'
        : activeApt
          ? 'Completed'
          : 'Pending',
      lastUpdated: activeApt?.date || completedApt?.date,
      explanation: activeApt
        ? isHi
          ? `${activeApt.date} · ${activeApt.timeSlot} (${activeApt.rtoCode})`
          : `${activeApt.date} · ${activeApt.timeSlot} at ${activeApt.rtoCode}`
        : isHi
          ? 'डेमो कैलेंडर से अपना RTO स्लॉट चुनें।'
          : 'Schedule a demonstration slot from Appointments.',
      actionPage: activeApt ? 'rto-assistant' : 'appointments',
      actionLabel: activeApt
        ? isHi
          ? 'विज़िट सूची खोलें'
          : 'Open Visit Checklist'
        : isHi
          ? 'अपॉइंटमेंट देखें'
          : 'Open Appointments',
    });

    milestones.push({
      id: 'ms-rto-verify',
      title: isHi ? 'RTO सत्यापन' : 'RTO Verification',
      status: isCompletedApp || completedApt
        ? 'Completed'
        : activeApt
          ? 'In Progress'
          : 'Pending',
      explanation: isHi
        ? 'मूल कागज़ों और बायोमेट्रिक का सत्यापन चुने गए RTO कार्यालय में होता है।'
        : `Original document check and counter verification at ${app.rtoName}.`,
    });
  }

  if (requiresSkillOrKnowledgeTest) {
    milestones.push({
      id: 'ms-test',
      title: isHi ? 'परीक्षा / सत्यापन पूर्ण' : 'Test or Verification Completed',
      status: isCompletedApp || completedApt ? 'Completed' : 'Pending',
      explanation:
        app.category === 'learners'
          ? isHi
            ? 'सड़क चिह्न ज्ञान परीक्षा (योग्य राज्यों में ऑनलाइन उपलब्ध)।'
            : 'Road-signs knowledge test (online via Aadhaar e-KYC in eligible states).'
          : isHi
            ? 'चयनित वाहन श्रेणी के लिए व्यावहारिक ड्राइविंग कौशल परीक्षा।'
            : `Practical driving skill test for ${app.formData.vehicleClasses.join(', ') || 'selected class'}.`,
      actionPage: app.category === 'learners' ? 'help' : undefined,
      actionLabel: app.category === 'learners' ? (isHi ? 'सड़क चिह्न अभ्यास' : 'Practice Signs') : undefined,
    });
  }

  milestones.push({
    id: 'ms-approved',
    title: isHi ? 'आवेदन स्वीकृत' : 'Application Approved',
    status: isCompletedApp ? 'Completed' : 'Pending',
    explanation: isCompletedApp
      ? isHi
        ? 'डेमो रिकॉर्ड स्वीकृत दिखाया गया है — आधिकारिक स्थिति Parivahan पर होती है।'
        : 'Marked approved in demo mode — official approvals occur solely on Parivahan / Sarathi.'
      : isHi
        ? 'सत्यापन और आवश्यक परीक्षा पूर्ण होने के बाद लाइसेंस अधिकारी स्वीकृत करते हैं।'
        : 'Granted by the Licensing Authority after verification and applicable tests.',
  });

  milestones.push({
    id: 'ms-issued',
    title: isHi ? 'लाइसेंस जारी' : 'Licence Issued',
    status: isCompletedApp ? 'Completed' : 'Pending',
    explanation: isCompletedApp
      ? isHi
        ? 'नमूना यात्रा पूर्ण। वास्तविक डिजिटल लाइसेंस DigiLocker / mParivahan में दिखता है।'
        : 'Demo journey complete. Official digital licences appear on DigiLocker / mParivahan.'
      : isHi
        ? 'जारी होने के बाद डिजिटल और स्मार्ट कार्ड वितरण शुरू होता है।'
        : 'Digital issuance and smart card dispatch follow official approval.',
  });

  return milestones.map((m, idx) => ({ ...m, stepNumber: idx + 1 }));
}

/**
 * Merges real logged activity events with live document, payment, and appointment records.
 */
export function buildApplicationActivityHistory(
  app: ApplicationRecord,
  loggedEvents: TrackerActivityEvent[],
  docs: DocumentItem[],
  payments: PaymentRecord[],
  appointments: AppointmentRecord[],
  language: AppLanguage = 'en'
): TrackerActivityEvent[] {
  const isHi = language === 'hi';
  const combined: TrackerActivityEvent[] = [
    ...loggedEvents.filter((e) => e.applicationId === app.id),
  ];

  // Ensure baseline creation event exists
  if (!combined.some((e) => e.id === `base-create-${app.id}`)) {
    combined.push({
      id: `base-create-${app.id}`,
      applicationId: app.id,
      category: 'application',
      title: isHi ? 'आवेदन बनाया गया' : 'Application created',
      description: `${app.serviceName} (${app.referenceNumber}) · ${app.rtoCode}`,
      timestamp: app.createdAt,
      actionPage: app.status === 'Draft' ? 'apply' : 'journey',
      actionLabel: app.status === 'Draft' ? (isHi ? 'जारी रखें' : 'Resume') : isHi ? 'देखें' : 'View',
    });
  }

  for (const doc of docs.filter((d) => d.applicationId === app.id && d.uploadedAt)) {
    const id = `derived-doc-${doc.id}`;
    if (!combined.some((e) => e.id === id)) {
      combined.push({
        id,
        applicationId: app.id,
        category: 'documents',
        title: `${doc.title} · ${doc.status}`,
        description: doc.fileName ? `${doc.fileName} (${doc.fileSize || ''})` : doc.reviewerNote || '',
        timestamp: doc.uploadedAt || app.updatedAt,
        actionPage: 'documents',
        actionLabel: isHi ? 'दस्तावेज़ खोलें' : 'Open Document Centre',
      });
    }
  }

  for (const pay of payments.filter((p) => p.applicationId === app.id)) {
    const id = `derived-pay-${pay.id}`;
    if (!combined.some((e) => e.id === id)) {
      combined.push({
        id,
        applicationId: app.id,
        category: 'payment',
        title: isHi
          ? `भुगतान ${pay.status}: ₹${pay.totalAmount}`
          : `Payment ${pay.status}: ₹${pay.totalAmount}`,
        description: `${pay.referenceNumber} · ${pay.method}`,
        timestamp: pay.date,
        actionPage: 'payments',
        actionLabel: pay.status === 'Failed' ? (isHi ? 'पुनः प्रयास करें' : 'Retry Payment') : isHi ? 'रसीद देखें' : 'View Receipt',
      });
    }
  }

  for (const apt of appointments.filter((a) => a.applicationId === app.id)) {
    const id = `derived-apt-${apt.id}`;
    if (!combined.some((e) => e.id === id)) {
      combined.push({
        id,
        applicationId: app.id,
        category: 'appointment',
        title: isHi ? `अपॉइंटमेंट ${apt.status}` : `Appointment ${apt.status}`,
        description: `${apt.purpose} · ${apt.date} (${apt.timeSlot})`,
        timestamp: apt.date,
        actionPage: apt.status === 'Cancelled' ? 'appointments' : 'rto-assistant',
        actionLabel: apt.status === 'Cancelled' ? (isHi ? 'स्लॉट देखें' : 'View Slots') : isHi ? 'विज़िट सूची' : 'Visit Checklist',
      });
    }
  }

  return combined.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 12);
}
