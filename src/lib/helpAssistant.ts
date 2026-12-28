import { FAQS, LICENCE_SERVICES } from '../data/officialData';
import type {
  AppLanguage,
  ApplicationRecord,
  AppointmentRecord,
  AssistantAction,
  AssistantMessage,
  DocumentItem,
  PageId,
  PaymentRecord,
} from '../types/driveease';
import { computeDocumentReadiness } from './documentReadiness';

export interface AssistantContext {
  currentPage: PageId;
  language: AppLanguage;
  activeApplication: ApplicationRecord | null;
  allApplications: ApplicationRecord[];
  allDocuments: DocumentItem[];
  allPayments: PaymentRecord[];
  allAppointments: AppointmentRecord[];
}

export function getSuggestedQuestions(ctx: AssistantContext): string[] {
  const isHi = ctx.language === 'hi';
  if (ctx.currentPage === 'documents') {
    return isHi
      ? [
          'मेरा दस्तावेज़ अपलोड क्यों विफल हुआ?',
          'मुझे कौन से दस्तावेज़ चाहिए?',
          'मैं अपनी RTO विज़िट की तैयारी कैसे करूँ?',
        ]
      : [
          'Why did my document upload fail?',
          'Which documents do I need?',
          'How can I check my application status?',
        ];
  }
  if (ctx.currentPage === 'payments') {
    return isHi
      ? [
          'विफल भुगतान को कैसे ठीक करें?',
          'मुझे कौन से दस्तावेज़ चाहिए?',
          'मैं RTO अपॉइंटमेंट कैसे बुक करूँ?',
        ]
      : [
          'How can I recover a failed payment?',
          'How can I check my application status?',
          'How do I book an RTO appointment?',
        ];
  }
  if (ctx.currentPage === 'appointments' || ctx.currentPage === 'rto-assistant') {
    return isHi
      ? [
          'RTO विज़िट में क्या लेकर जाऊँ?',
          'मैं RTO अपॉइंटमेंट कैसे बुक करूँ?',
          'मैं आवेदन का विवरण कैसे बदलूँ?',
        ]
      : [
          'What should I carry to my RTO visit?',
          'How do I book an RTO appointment?',
          'How can I change my application details?',
        ];
  }
  return isHi
    ? [
        'लर्नर लाइसेंस के लिए आवेदन कैसे करें?',
        'मुझे कौन से दस्तावेज़ चाहिए?',
        'मेरा दस्तावेज़ अपलोड क्यों विफल हुआ?',
        'विफल भुगतान को कैसे ठीक करें?',
        'मैं RTO अपॉइंटमेंट कैसे बुक करूँ?',
        'RTO विज़िट में क्या लेकर जाऊँ?',
        'मैं आवेदन की स्थिति कैसे देखूँ?',
        'मैं आवेदन का विवरण कैसे बदलूँ?',
      ]
    : [
        "How do I apply for a learner's licence?",
        'Which documents do I need?',
        'Why did my document upload fail?',
        'How can I recover a failed payment?',
        'How do I book an RTO appointment?',
        'What should I carry to my RTO visit?',
        'How can I check my application status?',
        'How can I change my application details?',
      ];
}

function makeDisclaimer(language: AppLanguage): string {
  return language === 'hi'
    ? 'यह संरचित प्रोटोटाइप सहायता सहायक है (कोई बाहरी AI API जुड़ा नहीं है)। आधिकारिक नियम, शुल्क और अनुमोदन हमेशा Parivahan / Sarathi से सत्यापित करें।'
    : 'Structured prototype assistant (no external AI API connected). Official rules, fees, and approvals must always be verified on Parivahan / Sarathi.';
}

/**
 * Generates an honest, context-aware, guided-resolution answer using only
 * existing DriveEase knowledge base and live workspace records.
 * Never fabricates laws, claims approval, or pretends to contact an RTO.
 */
export function answerCitizenQuestion(rawQuery: string, ctx: AssistantContext): AssistantMessage {
  const isHi = ctx.language === 'hi';
  const q = rawQuery.toLowerCase().trim();
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const draftApp = ctx.allApplications.find((a) => a.status === 'Draft');
  const failedPay = ctx.allPayments.find((p) => p.status === 'Failed');
  const activeApt = ctx.allAppointments.find(
    (a) => a.status === 'Confirmed' || a.status === 'Rescheduled' || a.status === 'Pending Slot'
  );
  const activeDocs = ctx.activeApplication
    ? ctx.allDocuments.filter((d) => d.applicationId === ctx.activeApplication!.id)
    : ctx.allDocuments;
  const docSummary = activeDocs.length > 0 ? computeDocumentReadiness(activeDocs) : null;

  const reply = (
    text: string,
    bullets: string[],
    actions: AssistantAction[]
  ): AssistantMessage => ({
    id: `ast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    role: 'assistant',
    text,
    bullets,
    actions,
    timestamp,
    disclaimer: makeDisclaimer(ctx.language),
  });

  // 1. Payment failure / pending / retry (check before upload/fail so "failed payment" routes here)
  if (/(pay|payment|fee|receipt|refund|retry|pending|भुगतान|शुल्क|रसीद|पैसे|फ़ीस)/.test(q)) {
    return reply(
      isHi
        ? failedPay
          ? `एक असफल सिम्युलेटेड भुगतान (${failedPay.referenceNumber}) मौजूद है। चिंता न करें — आपका आवेदन और दस्तावेज़ सुरक्षित हैं।`
          : 'DriveEase में भुगतान केवल सुरक्षित डेमो सिम्युलेशन है — कोई वास्तविक पैसे नहीं कटते।'
        : failedPay
          ? `I see a failed simulated payment (${failedPay.referenceNumber}). Your application and uploaded documents remain safely saved.`
          : 'All payments inside DriveEase are safe simulations with duplicate-payment protection — no real bank charge occurs.',
      isHi
        ? [
            'यदि वास्तविक Parivahan पोर्टल पर पैसे कट जाएं, तो तुरंत दोबारा भुगतान न करें।',
            '20–30 मिनट प्रतीक्षा करें और आधिकारिक Fee Payment Verification से स्थिति जांचें।',
            'यहाँ भुगतान पृष्ठ पर आप सुरक्षित रूप से Retry Payment का अभ्यास कर सकते हैं।',
          ]
        : [
            'On the real Parivahan portal, never pay twice immediately after a bank debit.',
            'Wait 20–30 minutes and check official Fee Payment Verification first.',
            'Use Payments here to test Retry Payment recovery safely.',
          ],
      [
        { label: isHi ? 'भुगतान और रिकवरी खोलें' : 'Open Payments', page: 'payments' },
        { label: isHi ? 'आवेदन स्थिति देखें' : 'Track Application', page: 'applications' },
      ]
    );
  }

  // 2. Document upload failure / validation
  if (/(upload|doc.*fail|file|size|blur|format|अपलोड|फ़ाइल|फाइल|साइज|दस्तावेज़.*विफल|दस्तावेज.*विफल)/.test(q)) {
    const flaggedCount = docSummary?.invalidCount || 0;
    return reply(
      isHi
        ? flaggedCount > 0
          ? `आपके वर्तमान कार्यक्षेत्र में ${flaggedCount} दस्तावेज़ में सुधार की आवश्यकता दिख रही है। सामान्यतः अपलोड फ़ाइल आकार, प्रारूप या धुंधले स्कैन के कारण रुकता है।`
          : 'ऑनलाइन दस्तावेज़ अपलोड सामान्यतः फ़ाइल आकार सीमा, असमर्थित प्रारूप (केवल PDF/JPG/PNG) या अस्थिर नेटवर्क के कारण विफल होते हैं।'
        : flaggedCount > 0
          ? `I found ${flaggedCount} flagged document item(s) in your workspace. Upload issues usually come from oversized files, unsupported formats, or unreadable scans.`
          : 'Document uploads typically fail due to file-size limits, unsupported formats (use PDF, JPG, or PNG), corrupted files, or brief network interruptions.',
      isHi
        ? [
            'फ़ोटो सामान्यतः JPG/JPEG में 20–50 KB और हस्ताक्षर 10–20 KB के बीच रखें।',
            'अन्य दस्तावेज़ों को 500 KB से कम रखें और फ़ाइल नाम सरल रखें।',
            'अपलोड विफल होने पर आपका आवेदन ड्राफ़्ट सुरक्षित रहता है — दस्तावेज़ केंद्र से फिर प्रयास करें।',
          ]
        : [
            'Keep passport photos around 20–50 KB (JPG) and signatures 10–20 KB (JPG).',
            'Compress ID/address proofs under 500 KB with simple filenames.',
            'Your application details remain safely saved — retry right from the Document Centre.',
          ],
      [
        { label: isHi ? 'दस्तावेज़ केंद्र खोलें' : 'Open Document Centre', page: 'documents' },
        ...(draftApp
          ? [{ label: isHi ? 'ड्राफ़्ट जारी रखें' : 'Resume Draft', page: 'apply' as PageId, applicationId: draftApp.id }]
          : []),
      ]
    );
  }

  // 3. What to carry / RTO visit preparation
  if (/(carry|visit|bring|checklist|track|prepare|साथ|जाऊँ|जाऊं|विज़िट|चेकलिस्ट|तैयारी|लेकर)/.test(q)) {
    return reply(
      isHi
        ? activeApt
          ? `आपका अगला अपॉइंटमेंट ${activeApt.date} (${activeApt.timeSlot}, ${activeApt.rtoCode}) को निर्धारित है। अपनी व्यक्तिगत चेकलिस्ट से सभी कागज़ मिला लें।`
          : 'RTO विज़िट से पहले मूल दस्तावेज़, उनकी फ़ोटोकॉपी और भुगतान/अपॉइंटमेंट पुष्टि साथ रखना ज़रूरी है।'
        : activeApt
          ? `Your next appointment is on ${activeApt.date} (${activeApt.timeSlot} at ${activeApt.rtoCode}). Review every item in your personalized visit checklist.`
          : 'Before visiting an RTO, carry original proofs, photocopies, your printed acknowledgement, and fee/slot confirmations.',
      isHi
        ? [
            'मूल आयु/पता प्रमाण और वैध लर्नर/ड्राइविंग लाइसेंस साथ रखें।',
            'आवेदन पावती और शुल्क रसीद का प्रिंटआउट ले जाएँ।',
            'ड्राइविंग टेस्ट के लिए वैध RC, बीमा, PUC और L-स्टीकर वाला वाहन लाएँ।',
          ]
        : [
            'Carry original age/address proofs and existing Learner’s or Driving Licence.',
            'Bring printed application acknowledgement and fee receipt.',
            'For a driving test, bring a road-worthy vehicle with valid RC, insurance, PUC, and L-plate.',
          ],
      [
        { label: isHi ? 'RTO विज़िट सहायक खोलें' : 'Open RTO Visit Preparation', page: 'rto-assistant' },
        { label: isHi ? 'अपॉइंटमेंट जानकारी देखें' : 'View Appointments', page: 'appointments' },
      ]
    );
  }

  // 4. Book / reschedule appointment
  if (/(book|slot|appointment|schedule|reschedule|अपॉइंटमेंट|स्लॉट|बुक|समय)/.test(q)) {
    return reply(
      isHi
        ? 'आप अपॉइंटमेंट पृष्ठ के इंटरैक्टिव कैलेंडर से नमूना तिथि और समय स्लॉट चुन सकते हैं या बदल सकते हैं।'
        : 'You can browse sample dates and book, reschedule, or cancel demonstration slots from the Appointments page.',
      isHi
        ? [
            'अधिकांश राज्यों में स्थायी DL के लिए स्लॉट बुक करना आवश्यक होता है।',
            'बुक करने के बाद DriveEase अपने आप आपकी RTO विज़िट चेकलिस्ट तैयार करता है।',
            'वास्तविक बुकिंग केवल आधिकारिक Parivahan / Sarathi पोर्टल पर होती है।',
          ]
        : [
            'Permanent DL and IDP flows commonly require an in-person RTO slot.',
            'Once booked, DriveEase automatically links your visit to the RTO Visit Preparation Assistant.',
            'Official live slot bookings occur only on Parivahan / Sarathi.',
          ],
      [
        { label: isHi ? 'अपॉइंटमेंट खोलें' : 'Open Appointments', page: 'appointments' },
        { label: isHi ? 'RTO विज़िट तैयारी' : 'RTO Visit Preparation', page: 'rto-assistant' },
      ]
    );
  }

  // 5. Required documents
  if (/(which document|documents do i need|document list|form 1|proof|कौन से दस्तावेज़|दस्तावेज़|प्रमाण|कागज़)/.test(q)) {
    const svc = ctx.activeApplication
      ? LICENCE_SERVICES.find((s) => s.id === ctx.activeApplication!.serviceId)
      : LICENCE_SERVICES[0];
    return reply(
      isHi
        ? `${svc?.name || 'ड्राइविंग लाइसेंस सेवा'} के लिए आवश्यक दस्तावेज़ों की मुख्य सूची नीचे है। सटीक राज्य नियम आधिकारिक पोर्टल पर सत्यापित करें।`
        : `Here are the typical documents listed for ${svc?.name || 'this driving licence service'}. Exact requirements vary slightly by State/RTO.`,
      svc ? svc.requiredDocuments : [],
      [
        { label: isHi ? 'दस्तावेज़ केंद्र खोलें' : 'Open Document Centre', page: 'documents' },
        { label: isHi ? 'सही सेवा खोजें' : 'Find My Service', page: 'service-finder' },
      ]
    );
  }

  // 6. Learner's licence application
  if (/(learner|first time|new ll|apply|लर्नर|नया आवेदन|आवेदन कैसे)/.test(q)) {
    const ll = LICENCE_SERVICES.find((s) => s.id === 'new-ll')!;
    return reply(
      isHi
        ? 'लर्नर लाइसेंस पहला कदम है। मार्गदर्शित आवेदन विज़ार्ड आपको चरण-दर-चरण आगे ले जाता है और हर बदलाव स्वतः सहेजता है।'
        : 'A Learner’s Licence is the first step before a permanent driving licence. DriveEase guides you step by step with auto-save.',
      ll.officialProcessSteps.slice(0, 4),
      [
        { label: isHi ? 'लर्नर आवेदन शुरू करें' : "Start Learner's Application", page: 'apply', serviceId: 'new-ll' },
        { label: isHi ? 'पात्रता जांचें' : 'Check Eligibility', page: 'service-finder' },
      ]
    );
  }

  // 7. Check application status / tracking
  if (/(status|track|progress|where|stage|स्थिति|ट्रैक|प्रगति|कहाँ)/.test(q)) {
    return reply(
      isHi
        ? ctx.activeApplication
          ? `आपका सक्रिय आवेदन ${ctx.activeApplication.referenceNumber} (${ctx.activeApplication.serviceName}) अभी "${ctx.activeApplication.status}" स्थिति में है।`
          : 'मेरे आवेदन और मेरी लाइसेंस यात्रा में आपको प्रत्येक चरण का सरल अर्थ और अगला कार्य दिखाई देता है।'
        : ctx.activeApplication
          ? `Your active application ${ctx.activeApplication.referenceNumber} (${ctx.activeApplication.serviceName}) is currently "${ctx.activeApplication.status}" in this prototype.`
          : 'Open My Applications or My Licence Journey to see plain-language status explanations, applicable milestones, and smart next actions.',
      isHi
        ? [
            'सभी स्थिति अपडेट यहाँ प्रोटोटाइप/डेमो जानकारी हैं।',
            'वास्तविक सरकारी आवेदन स्थिति केवल Parivahan / Sarathi पर दिखती है।',
          ]
        : [
            'Statuses shown here are prototype/demonstration companion records.',
            'Always confirm official government application status on Parivahan / Sarathi.',
          ],
      [
        { label: isHi ? 'मेरे आवेदन खोलें' : 'Open My Applications', page: 'applications' },
        { label: isHi ? 'लाइसेंस यात्रा देखें' : 'Open Licence Journey', page: 'journey' },
      ]
    );
  }

  // 8. Change details / address / update / resume
  if (/(change|edit|update|address|detail|resume|बदल|अपडेट|पता|सुधार|जारी)/.test(q)) {
    return reply(
      isHi
        ? 'यदि आपका आवेदन अभी ड्राफ़्ट में है, तो आप सीधे विज़ार्ड खोलकर विवरण बदल सकते हैं। जारी लाइसेंस पर पता बदलने के लिए "Change of Address" सेवा चुनें।'
        : 'If your application is still a draft, you can edit details anytime in the Guided Application Wizard. To update an already issued licence, use Change of Address.',
      isHi
        ? [
            'ड्राफ़्ट में किए गए सभी बदलाव स्वतः सहेजे जाते हैं।',
            'जारी लाइसेंस में नाम/पते के आधिकारिक बदलाव के लिए सहायक प्रमाण आवश्यक होता है।',
          ]
        : [
            'All edits inside a draft auto-save safely without losing earlier steps.',
            'Updating an issued licence requires supporting proof matching the new RTO jurisdiction.',
          ],
      [
        ...(draftApp
          ? [{ label: isHi ? 'ड्राफ़्ट संपादित करें' : 'Resume Draft', page: 'apply' as PageId, applicationId: draftApp.id }]
          : [{ label: isHi ? 'आवेदन शुरू करें' : 'Start Application', page: 'apply' as PageId }]),
        { label: isHi ? 'पता बदलाव सेवा' : 'Address Change Service', page: 'apply', serviceId: 'address-change' },
      ]
    );
  }

  // 9. Eligibility / service finder
  if (/(which service|eligible|eligibility|not sure|find service|पात्र|कौन सी सेवा|सेवा खोज)/.test(q)) {
    return reply(
      isHi
        ? 'स्मार्ट पात्रता और सेवा खोजक कुछ आसान सवालों के आधार पर आपके लिए सबसे उपयुक्त सेवा सुझाता है।'
        : 'The Smart Eligibility & Service Finder asks a few simple questions and recommends the matching service with honest guidance.',
      isHi
        ? ['आपके उत्तर सुरक्षित रूप से आवेदन विज़ार्ड में पहले से भर जाते हैं।']
        : ['Your selected service and state carry smoothly into the Application Wizard without erasing existing work.'],
      [{ label: isHi ? 'मेरी सेवा खोजें' : 'Find My Service', page: 'service-finder' }]
    );
  }

  // 10. Search existing FAQ knowledge base for best overlap
  const faqMatch = FAQS.find((f) => {
    const words = q.split(/\s+/).filter((w) => w.length > 3);
    return words.some((w) => f.question.toLowerCase().includes(w) || f.answer.toLowerCase().includes(w));
  });

  if (faqMatch) {
    return reply(
      isHi
        ? `सहायता केंद्र से संबंधित जानकारी: ${faqMatch.simpleAnswer}`
        : faqMatch.answer,
      [],
      [
        { label: isHi ? 'सहायता और FAQ देखें' : 'Open Help & FAQs', page: 'help' },
        { label: isHi ? 'मेरी सेवा खोजें' : 'Find My Service', page: 'service-finder' },
      ]
    );
  }

  // 11. Graceful unknown question fallback
  return reply(
    isHi
      ? 'मुझे इस प्रश्न का सटीक उत्तर नहीं मिला, क्योंकि मैं नियमों का अनुमान नहीं लगाता। आप सहायता केंद्र, सेवा खोजक या आधिकारिक Parivahan / Sarathi पोर्टल पर विवरण देख सकते हैं।'
      : "I don't have a verified answer for that specific question, and I won't guess government rules. Please browse Help & FAQs, use the Service Finder, or verify directly on the official Parivahan / Sarathi portal.",
    isHi
      ? ['मैं आपके दस्तावेज़, भुगतान रिकवरी, अपॉइंटमेंट, विज़िट सूची और आवेदन स्थिति में मदद कर सकता हूँ।']
      : ['I can help with document issues, payment recovery, RTO visit preparation, appointments, and tracking your application.'],
    [
      { label: isHi ? 'सहायता और FAQ देखें' : 'Browse Help & FAQs', page: 'help' },
      { label: isHi ? 'मेरी सेवा खोजें' : 'Find My Service', page: 'service-finder' },
    ]
  );
}
