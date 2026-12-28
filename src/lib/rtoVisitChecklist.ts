import { LICENCE_SERVICES, STATES_AND_RTOS } from '../data/officialData';
import type {
  AppLanguage,
  ApplicationRecord,
  AppointmentRecord,
  DocumentReadinessSummary,
  VisitChecklistItem,
  VisitChecklistSummary,
  VisitReadinessStatus,
  VisitTimelineStep,
} from '../types/driveease';

/**
 * Finds verified RTO metadata from the existing official dataset.
 * Never fabricates street addresses or phone numbers.
 */
export function findRtoMetadata(rtoCode: string, stateCode?: string) {
  const statesToSearch = stateCode
    ? [
        ...STATES_AND_RTOS.filter((s) => s.code === stateCode),
        ...STATES_AND_RTOS.filter((s) => s.code !== stateCode),
      ]
    : STATES_AND_RTOS;

  for (const st of statesToSearch) {
    const rto = st.rtos.find((r) => r.code === rtoCode);
    if (rto) {
      return { state: st, rto };
    }
  }
  return null;
}

/**
 * Generates a personalized, service-aware RTO visit checklist linked to
 * existing document readiness and appointment purpose.
 */
export function buildVisitChecklist(
  appointment: AppointmentRecord,
  application: ApplicationRecord | null,
  readiness: DocumentReadinessSummary | null,
  hasSuccessfulPayment: boolean,
  language: AppLanguage = 'en'
): VisitChecklistItem[] {
  const isHi = language === 'hi';
  const service = application
    ? LICENCE_SERVICES.find((s) => s.id === application.serviceId)
    : undefined;
  const rtoMeta = findRtoMetadata(appointment.rtoCode, application?.stateCode);
  const items: VisitChecklistItem[] = [];

  // 1. Documents to carry (synced directly with Smart Document Readiness Checker)
  if (readiness && readiness.items.length > 0) {
    for (const entry of readiness.items) {
      items.push({
        id: `doc-${entry.doc.id}`,
        category: 'documents',
        title: entry.doc.title,
        description:
          entry.bucket === 'missing'
            ? isHi
              ? `ऑनलाइन अपलोड अभी बाकी है। RTO जाने से पहले इसे तैयार करें और सत्यापन हेतु मूल प्रति साथ लाएँ।`
              : `Still missing online. Prepare this before your visit and carry the original for counter verification.`
            : entry.bucket === 'invalid'
              ? isHi
                ? `ऑनलाइन फ़ाइल में समस्या पाई गई (${entry.issues[0] || 'जांच आवश्यक'})। कृपया सही फ़ाइल अपलोड करें और मूल प्रति साथ रखें।`
                : `Flagged in online check (${entry.issues[0] || 'needs attention'}). Replace online and carry the original copy.`
              : isHi
                ? entry.doc.simpleDescription
                : entry.doc.preparationTip || entry.doc.description,
        mandatory: entry.doc.required,
        needsOriginal: true,
        needsCopy: entry.doc.category !== 'Photo & Signature',
        isIllustrative: Boolean(entry.doc.isPrototypeRule),
        sourceTag: entry.doc.isPrototypeRule
          ? isHi
            ? 'उदाहरणात्मक नियम — आधिकारिक सूची से पुष्टि करें'
            : 'Illustrative rule — verify officially'
          : isHi
            ? 'आवेदन दस्तावेज़ चेकलिस्ट'
            : 'Application document checklist',
        linkedDocStatus: entry.bucket,
      });
    }
  } else if (service) {
    service.requiredDocuments.forEach((docTitle, idx) => {
      items.push({
        id: `svc-doc-${service.id}-${idx}`,
        category: 'documents',
        title: docTitle,
        description: isHi
          ? 'सत्यापन के लिए मूल प्रति और एक स्व-सत्यापित फ़ोटोकॉपी साथ रखें।'
          : 'Carry the original for verification along with one self-attested photocopy where applicable.',
        mandatory: true,
        needsOriginal: true,
        needsCopy: true,
        isIllustrative: true,
        sourceTag: isHi
          ? 'सेवा सारांश (उदाहरणात्मक — आधिकारिक पुष्टि करें)'
          : 'Service checklist (verify officially)',
      });
    });
  } else {
    items.push({
      id: 'generic-id-proof',
      category: 'documents',
      title: isHi ? 'वैध आयु एवं पता प्रमाण' : 'Valid proof of age & address',
      description: isHi
        ? 'आधिकारिक Parivahan सूची के अनुसार मूल दस्तावेज़ और स्व-सत्यापित प्रति साथ रखें।'
        : 'Carry original proofs and self-attested photocopies matching your application.',
      mandatory: true,
      needsOriginal: true,
      needsCopy: true,
      isIllustrative: true,
      sourceTag: isHi ? 'उदाहरणात्मक मार्गदर्शन' : 'Illustrative guide',
    });
  }

  // 2. Confirmations & receipts
  items.push({
    id: 'conf-ack',
    category: 'confirmations',
    title: isHi ? 'आवेदन पावती / संदर्भ संख्या' : 'Application acknowledgement / reference',
    description: application
      ? isHi
        ? `संदर्भ संख्या ${application.referenceNumber} का प्रिंट या डिजिटल स्क्रीनशॉट साथ रखें।`
        : `Carry a printed copy or digital snapshot showing reference ${application.referenceNumber}.`
      : isHi
        ? 'आवेदन संदर्भ संख्या की प्रिंट कॉपी साथ रखें।'
        : 'Carry a printed copy of your application acknowledgement slip.',
    mandatory: true,
    needsOriginal: false,
    needsCopy: true,
    isIllustrative: false,
    sourceTag: isHi ? 'आवेदन रिकॉर्ड' : 'Application record',
  });

  items.push({
    id: 'conf-apt-slip',
    category: 'confirmations',
    title: isHi ? 'अपॉइंटमेंट पुष्टि पर्ची' : 'Appointment confirmation slip',
    description: isHi
      ? `बुकिंग संदर्भ ${appointment.bookingRef} (${appointment.date} · ${appointment.timeSlot}) साथ रखें।`
      : `Carry confirmation for booking ${appointment.bookingRef} (${appointment.date} · ${appointment.timeSlot}).`,
    mandatory: true,
    needsOriginal: false,
    needsCopy: true,
    isIllustrative: false,
    sourceTag: isHi ? 'अपॉइंटमेंट रिकॉर्ड' : 'Appointment record',
  });

  items.push({
    id: 'conf-payment-receipt',
    category: 'confirmations',
    title: isHi ? 'शुल्क भुगतान रसीद' : 'Fee payment receipt',
    description: hasSuccessfulPayment
      ? isHi
        ? 'भुगतान स्थिति सफल (डेमो) दिख रही है। वास्तविक प्रक्रिया में Parivahan की आधिकारिक रसीद प्रिंट रखें।'
        : 'Simulated payment is recorded. On a real portal, print and carry the official Parivahan fee receipt.'
      : isHi
        ? 'अभी कोई सफल भुगतान दर्ज नहीं है। वास्तविक विज़िट से पहले शुल्क भुगतान और रसीद पुष्टि करें।'
        : 'No successful fee payment is recorded yet. Confirm payment and print the official receipt before visiting.',
    mandatory: true,
    needsOriginal: false,
    needsCopy: true,
    isIllustrative: true,
    sourceTag: isHi
      ? 'भुगतान स्थिति (आधिकारिक सत्यापन आवश्यक)'
      : 'Payment status (verify official receipt)',
  });

  // 3. Service-specific preparation
  const isDrivingTest =
    appointment.purpose.toLowerCase().includes('driving') ||
    appointment.purpose.toLowerCase().includes('practical') ||
    service?.category === 'driving';

  if (isDrivingTest) {
    items.push({
      id: 'svc-vehicle-papers',
      category: 'service',
      title: isHi
        ? 'परीक्षा वाहन के कागज़ात (RC, बीमा, PUC)'
        : 'Test vehicle documents (RC, insurance, PUC)',
      description: isHi
        ? 'यदि आप अपना वाहन ला रहे हैं, तो वैध RC, बीमा, PUC और L-बोर्ड स्टिकर सुनिश्चित करें।'
        : 'If bringing your own vehicle for the practical test, verify valid RC, insurance, PUC, and L-plate display.',
      mandatory: false,
      needsOriginal: true,
      needsCopy: false,
      isIllustrative: true,
      sourceTag: isHi ? 'उदाहरणात्मक मार्गदर्शन — RTO नियम जांचें' : 'Illustrative guide — check RTO rules',
    });
  }

  if (rtoMeta?.rto.testTrackNote) {
    items.push({
      id: 'svc-rto-note',
      category: 'service',
      title: isHi
        ? `${rtoMeta.rto.code} केंद्र नोट की समीक्षा`
        : `Review ${rtoMeta.rto.code} office note`,
      description: rtoMeta.rto.testTrackNote,
      mandatory: false,
      needsOriginal: false,
      needsCopy: false,
      isIllustrative: true,
      sourceTag: isHi ? 'RTO डेटासेट नोट' : 'RTO dataset note',
    });
  }

  // 4. Day-of-visit reminders
  items.push({
    id: 'day-arrive-early',
    category: 'day-of',
    title: isHi ? 'समय से 20–30 मिनट पहले पहुँचें' : 'Arrive 20–30 minutes early',
    description: isHi
      ? 'काउंटर जाँच और बायोमेट्रिक प्रक्रिया में समय लग सकता है। निर्धारित समय से थोड़ा पहले पहुँचें।'
      : 'Allow buffer time for entry screening, token collection, and document counter queues.',
    mandatory: false,
    needsOriginal: false,
    needsCopy: false,
    isIllustrative: true,
    sourceTag: isHi ? 'सुविधा अनुस्मारक' : 'Citizen tip',
  });

  items.push({
    id: 'day-mobile-sync',
    category: 'day-of',
    title: isHi ? 'पंजीकृत मोबाइल नंबर सक्रिय रखें' : 'Keep registered mobile phone charged & handy',
    description: isHi
      ? 'आधिकारिक OTP या काउंटर सूचना के लिए अपना पंजीकृत मोबाइल नंबर साथ रखें।'
      : 'Bring the mobile number linked to your application in case counter staff send an OTP or update.',
    mandatory: false,
    needsOriginal: false,
    needsCopy: false,
    isIllustrative: true,
    sourceTag: isHi ? 'सुविधा अनुस्मारक' : 'Citizen tip',
  });

  return items;
}

export function computeVisitReadiness(
  items: VisitChecklistItem[],
  completedMap: Record<string, boolean>
): VisitChecklistSummary {
  const totalCount = items.length;
  const completedCount = items.filter((i) => Boolean(completedMap[i.id])).length;
  const mandatoryItems = items.filter((i) => i.mandatory);
  const mandatoryTotal = mandatoryItems.length;
  const mandatoryCompleted = mandatoryItems.filter((i) => Boolean(completedMap[i.id])).length;
  const remainingItems = items.filter((i) => !completedMap[i.id]);
  const percent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  let status: VisitReadinessStatus = 'Not Started';
  if (completedCount === 0) {
    status = 'Not Started';
  } else if (mandatoryTotal > 0 && mandatoryCompleted === mandatoryTotal && percent >= 80) {
    status = 'Ready for Visit';
  } else if (percent >= 65 || (mandatoryTotal > 0 && mandatoryCompleted === mandatoryTotal)) {
    status = 'Almost Ready';
  } else {
    status = 'Preparation in Progress';
  }

  return {
    totalCount,
    completedCount,
    mandatoryTotal,
    mandatoryCompleted,
    percent,
    remainingItems,
    status,
  };
}

export function buildVisitTimeline(
  application: ApplicationRecord | null,
  appointment: AppointmentRecord,
  docReadiness: DocumentReadinessSummary | null,
  visitSummary: VisitChecklistSummary,
  language: AppLanguage = 'en'
): VisitTimelineStep[] {
  const isHi = language === 'hi';
  const appSubmitted = Boolean(application && application.status !== 'Draft');
  const aptScheduled =
    appointment.status === 'Confirmed' ||
    appointment.status === 'Rescheduled' ||
    appointment.status === 'Completed';
  const docsPrepared = Boolean(docReadiness?.isReadyForSubmission);
  const visitPrepDone = visitSummary.status === 'Ready for Visit';
  const visitDone = appointment.status === 'Completed';
  const nextMilestone = application?.stages.find((s) => s.status !== 'Completed');

  return [
    {
      id: 'vt-submitted',
      stepNumber: 1,
      title: isHi ? 'आवेदन जमा' : 'Application Submitted',
      description: appSubmitted
        ? isHi
          ? `${application!.referenceNumber} दर्ज है।`
          : `Reference ${application!.referenceNumber} recorded in workspace.`
        : isHi
          ? 'आवेदन अभी ड्राफ़्ट स्थिति में है या अलग से जोड़ा गया है।'
          : 'Application is currently in draft or preview mode.',
      status: appSubmitted ? 'Completed' : 'In Progress',
    },
    {
      id: 'vt-scheduled',
      stepNumber: 2,
      title: isHi ? 'अपॉइंटमेंट निर्धारित' : 'Appointment Scheduled',
      description: isHi
        ? `${appointment.date} · ${appointment.timeSlot} (${appointment.rtoCode})`
        : `${appointment.date} · ${appointment.timeSlot} at ${appointment.rtoCode}`,
      status: aptScheduled ? 'Completed' : appointment.status === 'Cancelled' ? 'Action Required' : 'Pending',
    },
    {
      id: 'vt-docs',
      stepNumber: 3,
      title: isHi ? 'दस्तावेज़ तैयार' : 'Documents Prepared',
      description: docsPrepared
        ? isHi
          ? 'सभी अनिवार्य ऑनलाइन दस्तावेज़ स्थानीय रूप से तैयार हैं।'
          : 'Mandatory online documents passed local checks.'
        : docReadiness
          ? isHi
            ? `दस्तावेज़ तैयारी: ${docReadiness.readinessPct}% (${docReadiness.missingCount} बाकी, ${docReadiness.invalidCount} जांच आवश्यक)`
            : `Document readiness at ${docReadiness.readinessPct}% (${docReadiness.missingCount} missing, ${docReadiness.invalidCount} flagged).`
          : isHi
            ? 'विज़िट से पहले दस्तावेज़ केंद्र की जांच करें।'
            : 'Verify your documents in the Document Centre.',
      status: docsPrepared ? 'Completed' : docReadiness && docReadiness.invalidCount > 0 ? 'Action Required' : 'In Progress',
    },
    {
      id: 'vt-prep',
      stepNumber: 4,
      title: isHi ? 'विज़िट तैयारी पूर्ण' : 'Visit Preparation Completed',
      description: isHi
        ? `${visitSummary.completedCount} / ${visitSummary.totalCount} बिंदु पूर्ण (${visitSummary.percent}%)`
        : `${visitSummary.completedCount} of ${visitSummary.totalCount} checklist items ticked (${visitSummary.percent}%).`,
      status: visitPrepDone ? 'Completed' : visitSummary.completedCount > 0 ? 'In Progress' : 'Pending',
    },
    {
      id: 'vt-visit',
      stepNumber: 5,
      title: isHi ? 'RTO विज़िट' : 'RTO Visit',
      description: visitDone
        ? isHi
          ? 'अपॉइंटमेंट पूर्ण चिह्नित।'
          : 'Marked as completed.'
        : isHi
          ? `${appointment.purpose} के लिए ${appointment.rtoCode} जाएँ।`
          : `Attend ${appointment.purpose} at ${appointment.rtoCode}.`,
      status: visitDone ? 'Completed' : visitPrepDone && aptScheduled ? 'In Progress' : 'Pending',
    },
    {
      id: 'vt-next',
      stepNumber: 6,
      title: isHi ? 'अगला आवेदन चरण' : 'Next Application Milestone',
      description: nextMilestone
        ? `${nextMilestone.title} — ${nextMilestone.nextAction}`
        : isHi
          ? 'सभी प्रोटोटाइप चरण पूर्ण हो चुके हैं।'
          : 'All prototype journey milestones completed.',
      status: !nextMilestone && application ? 'Completed' : 'Pending',
    },
  ];
}
