import type { AppLanguage } from '../types/driveease';

export type TranslationKey =
  // Brand & global nav
  | 'nav.home'
  | 'nav.services'
  | 'nav.serviceFinder'
  | 'nav.apply'
  | 'nav.applications'
  | 'nav.documents'
  | 'nav.payments'
  | 'nav.appointments'
  | 'nav.rtoAssistant'
  | 'nav.notifications'
  | 'nav.journey'
  | 'nav.help'
  | 'nav.settings'
  | 'nav.more'
  | 'nav.demoWorkspace'
  | 'nav.simpleMode'
  | 'nav.signIn'
  | 'nav.signOut'
  | 'nav.startApplication'
  | 'nav.on'
  | 'nav.off'
  | 'nav.offlineBanner'
  | 'nav.demoBanner'
  | 'nav.exitDemo'
  // Common actions
  | 'common.continue'
  | 'common.back'
  | 'common.save'
  | 'common.cancel'
  | 'common.close'
  | 'common.reset'
  | 'common.delete'
  | 'common.viewDetails'
  | 'common.resumeApplication'
  | 'common.viewAll'
  | 'common.all'
  | 'common.mandatory'
  | 'common.optional'
  | 'common.original'
  | 'common.copy'
  | 'common.markAllRead'
  | 'common.markRead'
  | 'common.unreadOnly'
  | 'common.printChecklist'
  | 'common.exploreAppointments'
  | 'common.viewVisitChecklist'
  | 'common.language'
  // Home page
  | 'home.heroTitle'
  | 'home.heroSubtitle'
  | 'home.heroSubtitleSimple'
  | 'home.exploreServices'
  | 'home.exploreDemo'
  | 'home.viewDemoJourney'
  | 'home.rtoCardTitle'
  | 'home.rtoCardDescUpcoming'
  | 'home.rtoCardDescEmpty'
  | 'home.rtoCardCta'
  | 'home.checkDocuments'
  | 'home.openJourney'
  | 'home.recentActivity'
  | 'home.workspaceOverview'
  | 'home.continueTitle'
  // Explore Services
  | 'services.title'
  | 'services.subtitle'
  | 'services.subtitleSimple'
  | 'services.stateLabel'
  | 'services.rtoLabel'
  | 'services.searchPlaceholder'
  | 'services.visitRequiredNote'
  | 'services.prepareVisit'
  // Application Wizard
  | 'wizard.title'
  | 'wizard.subtitle'
  | 'wizard.saveDraft'
  | 'wizard.nextStep'
  | 'wizard.submitPrototype'
  | 'wizard.prepareRtoCta'
  // My Applications
  | 'apps.title'
  | 'apps.subtitle'
  | 'apps.newApplication'
  | 'apps.searchPlaceholder'
  | 'apps.documents'
  | 'apps.timeline'
  | 'apps.visitChecklist'
  // Document Centre
  | 'docs.title'
  | 'docs.subtitle'
  | 'docs.simpleTip'
  // Payments
  | 'payments.title'
  | 'payments.subtitle'
  | 'payments.estimatorTitle'
  | 'payments.transactionsTitle'
  // Appointments
  | 'apt.title'
  | 'apt.subtitle'
  | 'apt.upcomingTitle'
  | 'apt.emptyTitle'
  | 'apt.emptyDesc'
  | 'apt.openAssistant'
  | 'apt.rescheduleDemo'
  | 'apt.saveDemoSlot'
  | 'apt.confirmReschedule'
  // RTO Visit Assistant
  | 'rto.title'
  | 'rto.subtitle'
  | 'rto.emptyTitle'
  | 'rto.emptyDesc'
  | 'rto.emptyCta'
  | 'rto.verifiedDetails'
  | 'rto.unavailable'
  | 'rto.checklistTitle'
  | 'rto.timelineTitle'
  | 'rto.resetChecklist'
  | 'rto.illustrativeNotice'
  | 'rto.remainingCount'
  | 'rto.cat.documents'
  | 'rto.cat.confirmations'
  | 'rto.cat.service'
  | 'rto.cat.day-of'
  | 'rto.status.Not Started'
  | 'rto.status.Preparation in Progress'
  | 'rto.status.Almost Ready'
  | 'rto.status.Ready for Visit'
  // Notifications
  | 'notif.title'
  | 'notif.subtitle'
  | 'notif.bellLabel'
  | 'notif.dropdownTitle'
  | 'notif.viewAll'
  | 'notif.emptyTitle'
  | 'notif.emptyDesc'
  | 'notif.cat.all'
  | 'notif.cat.applications'
  | 'notif.cat.documents'
  | 'notif.cat.payments'
  | 'notif.cat.appointments'
  // Journey
  | 'journey.title'
  | 'journey.subtitle'
  | 'journey.subtitleSimple'
  // Help
  | 'help.title'
  | 'help.subtitle'
  // Settings & Accessibility
  | 'settings.title'
  | 'settings.subtitle'
  | 'settings.personalTitle'
  | 'settings.savePrefs'
  | 'settings.langTitle'
  | 'settings.langDesc'
  | 'settings.notifTitle'
  | 'settings.notifDesc'
  | 'settings.a11yTitle'
  | 'settings.a11yDesc'
  | 'settings.simpleModeTitle'
  | 'settings.simpleModeDesc'
  | 'settings.largeTextTitle'
  | 'settings.largeTextDesc'
  | 'settings.highContrastTitle'
  | 'settings.highContrastDesc'
  | 'settings.reducedMotionTitle'
  | 'settings.reducedMotionDesc'
  | 'settings.simplifiedNavTitle'
  | 'settings.simplifiedNavDesc'
  | 'settings.pref.applicationUpdates'
  | 'settings.pref.documentAlerts'
  | 'settings.pref.paymentReceipts'
  | 'settings.pref.appointmentReminders'
  // Validation / Recovery messages
  | 'msg.draftSavedTitle'
  | 'msg.draftSavedDesc'
  | 'msg.offlineSaved'
  | 'msg.recoveryTitle'
  // Phase 3: Service Finder
  | 'finder.title'
  | 'finder.subtitle'
  | 'finder.homeCardTitle'
  | 'finder.homeCardDesc'
  | 'finder.homeCardCta'
  | 'finder.progressLabel'
  | 'finder.seeRecommendation'
  | 'finder.startOver'
  | 'finder.whyMatch'
  | 'finder.eligibilityNotes'
  | 'finder.prepNotes'
  | 'finder.docsToCheck'
  | 'finder.nextSteps'
  | 'finder.startApplication'
  | 'finder.viewDocs'
  | 'finder.exploreDetails'
  | 'finder.saveRecommendation'
  | 'finder.savedBadge'
  | 'finder.returnHome'
  | 'finder.savedTitle'
  | 'finder.existingAppTitle'
  | 'finder.existingAppDesc'
  | 'finder.resumeExisting'
  | 'finder.disclaimer'
  // Phase 3: Intelligent Tracker
  | 'tracker.smartNextAction'
  | 'tracker.statusExplanation'
  | 'tracker.whatItMeans'
  | 'tracker.whatHappened'
  | 'tracker.whatIsHappening'
  | 'tracker.actionRequired'
  | 'tracker.nextExpected'
  | 'tracker.yes'
  | 'tracker.no'
  | 'tracker.activityHistory'
  | 'tracker.milestonesTitle'
  | 'tracker.demoNotice'
  | 'tracker.viewExplanation'
  | 'tracker.hideExplanation'
  | 'tracker.viewHistory'
  | 'tracker.hideHistory'
  | 'tracker.created'
  | 'tracker.updated'
  // Phase 3: Help Assistant
  | 'assistant.fabLabel'
  | 'assistant.title'
  | 'assistant.subtitle'
  | 'assistant.placeholder'
  | 'assistant.send'
  | 'assistant.clear'
  | 'assistant.minimize'
  | 'assistant.suggestedTitle'
  | 'assistant.welcome'
  | 'assistant.contextLabel'
  | 'assistant.disclaimer';

const EN: Record<TranslationKey, string> = {
  'nav.home': 'Home',
  'nav.services': 'Explore Services',
  'nav.serviceFinder': 'Service Finder',
  'nav.apply': 'Apply for Licence',
  'nav.applications': 'My Applications',
  'nav.documents': 'Document Centre',
  'nav.payments': 'Payments',
  'nav.appointments': 'Appointments',
  'nav.rtoAssistant': 'RTO Visit Assistant',
  'nav.notifications': 'Notifications',
  'nav.journey': 'My Licence Journey',
  'nav.help': 'Help & Support',
  'nav.settings': 'Profile & Settings',
  'nav.more': 'More',
  'nav.demoWorkspace': 'Demo Workspace',
  'nav.simpleMode': 'Simple Mode',
  'nav.signIn': 'Sign in with Google',
  'nav.signOut': 'Sign out',
  'nav.startApplication': 'Start Application',
  'nav.on': 'On',
  'nav.off': 'Off',
  'nav.offlineBanner':
    "You appear to be offline. Don't worry — your application drafts continue saving locally in this browser.",
  'nav.demoBanner':
    'Sample application, documents, receipts, notifications, and appointments are shown for preview only — no real government submission, SMS, or payment occurs.',
  'nav.exitDemo': 'Exit Demo',

  'common.continue': 'Continue',
  'common.back': 'Back',
  'common.save': 'Save',
  'common.cancel': 'Cancel',
  'common.close': 'Close',
  'common.reset': 'Reset',
  'common.delete': 'Delete',
  'common.viewDetails': 'View Details',
  'common.resumeApplication': 'Resume Application',
  'common.viewAll': 'View all',
  'common.all': 'All',
  'common.mandatory': 'Mandatory',
  'common.optional': 'Optional',
  'common.original': 'Original',
  'common.copy': 'Photocopy',
  'common.markAllRead': 'Mark All as Read',
  'common.markRead': 'Mark as read',
  'common.unreadOnly': 'Unread only',
  'common.printChecklist': 'Download / Print Visit Checklist',
  'common.exploreAppointments': 'Explore Appointments',
  'common.viewVisitChecklist': 'View My Visit Checklist',
  'common.language': 'Language',

  'home.heroTitle': 'Your driving licence journey, made simpler.',
  'home.heroSubtitle':
    'Everything you need to apply, manage and track your driving licence — with clear guidance and interactive previews.',
  'home.heroSubtitleSimple':
    'Apply for a licence, keep your papers ready, and check every step easily — all from one calm screen.',
  'home.exploreServices': 'Explore Services',
  'home.exploreDemo': 'Explore Demo',
  'home.viewDemoJourney': 'View Demo Journey',
  'home.rtoCardTitle': 'Prepare for Your RTO Visit',
  'home.rtoCardDescUpcoming':
    'Check what originals, copies, and confirmations to carry for your scheduled RTO appointment.',
  'home.rtoCardDescEmpty':
    'Once you schedule an RTO slot, DriveEase builds a personalized checklist to help you arrive prepared.',
  'home.rtoCardCta': 'View My Visit Checklist',
  'home.checkDocuments': 'Check Documents',
  'home.openJourney': 'Open Licence Journey',
  'home.recentActivity': 'Recent activity',
  'home.workspaceOverview': 'Your workspace overview',
  'home.continueTitle': 'Continue where you left off',

  'services.title': 'Explore Services',
  'services.subtitle':
    'Understand eligibility, required documents, and official steps before you begin. Requirements adapt to your selected State and RTO.',
  'services.subtitleSimple':
    'Pick what you need to do with your driving licence. Select your state to see local notes.',
  'services.stateLabel': 'State / UT',
  'services.rtoLabel': 'RTO Office',
  'services.searchPlaceholder': 'Search services...',
  'services.visitRequiredNote': 'RTO visit required',
  'services.prepareVisit': 'Visit Guide',

  'wizard.title': 'Guided Application',
  'wizard.subtitle': 'Complete your application step by step with auto-save and readiness checks.',
  'wizard.saveDraft': 'Save Draft',
  'wizard.nextStep': 'Save & Continue',
  'wizard.submitPrototype': 'Submit Prototype Application',
  'wizard.prepareRtoCta': 'Prepare for Your RTO Visit',

  'apps.title': 'My Applications',
  'apps.subtitle':
    'Saved drafts, prototype submissions, and connected sample demo records in one calm list.',
  'apps.newApplication': 'New Application',
  'apps.searchPlaceholder': 'Search service, ref, RTO...',
  'apps.documents': 'Documents',
  'apps.timeline': 'Timeline',
  'apps.visitChecklist': 'Visit Checklist',

  'docs.title': 'Document Centre',
  'docs.subtitle':
    'Upload, inspect, and locally validate required proofs before your submission or RTO visit.',
  'docs.simpleTip': 'Upload clear PDF, JPG, or PNG files. We check format and size right away.',

  'payments.title': 'Payments & Fee Guide',
  'payments.subtitle':
    'Estimate indicative statutory charges, simulate payment outcomes, and test safe Retry Payment recovery without risking real funds.',
  'payments.estimatorTitle': 'Interactive fee estimator & recovery simulator',
  'payments.transactionsTitle': 'Transactions & receipts',

  'apt.title': 'Appointments',
  'apt.subtitle':
    'Pick a sample date on the interactive calendar, explore slot times, and prepare for your RTO visit.',
  'apt.upcomingTitle': 'Upcoming appointments',
  'apt.emptyTitle': 'No appointments scheduled',
  'apt.emptyDesc':
    'Select a highlighted date in the calendar below to preview a simulated booking and preparation checklist.',
  'apt.openAssistant': 'View My Visit Checklist',
  'apt.rescheduleDemo': 'Reschedule (Demo)',
  'apt.saveDemoSlot': 'Save Demo Slot',
  'apt.confirmReschedule': 'Confirm Reschedule (Demo)',

  'rto.title': 'RTO Visit Preparation Assistant',
  'rto.subtitle':
    'Arrive calm and ready with your personalized document list, appointment timeline, and printable checklist.',
  'rto.emptyTitle': "You haven't scheduled an RTO visit yet.",
  'rto.emptyDesc':
    'Book a demonstration appointment slot first so DriveEase can build a tailored checklist for your exact service and RTO.',
  'rto.emptyCta': 'Explore Appointments',
  'rto.verifiedDetails': 'Your RTO & appointment details',
  'rto.unavailable': 'Unavailable in dataset — verify on Parivahan',
  'rto.checklistTitle': 'Smart visit checklist',
  'rto.timelineTitle': 'Appointment preparation timeline',
  'rto.resetChecklist': 'Reset Checklist',
  'rto.illustrativeNotice':
    'Items marked as Illustrative Guide are helpful citizen reminders and should be verified against your State Transport Department / Parivahan guidance before travel.',
  'rto.remainingCount': 'remaining',
  'rto.cat.documents': 'Documents to carry',
  'rto.cat.confirmations': 'Confirmations & receipts',
  'rto.cat.service': 'Service-specific preparation',
  'rto.cat.day-of': 'Day-of-visit reminders',
  'rto.status.Not Started': 'Not Started',
  'rto.status.Preparation in Progress': 'Preparation in Progress',
  'rto.status.Almost Ready': 'Almost Ready',
  'rto.status.Ready for Visit': 'Ready for Visit',

  'notif.title': 'Citizen Notification Centre',
  'notif.subtitle':
    'Live updates triggered directly by your applications, document checks, payments, and RTO appointments.',
  'notif.bellLabel': 'Open notifications',
  'notif.dropdownTitle': 'Notifications',
  'notif.viewAll': 'View All Notifications',
  'notif.emptyTitle': 'You are all caught up',
  'notif.emptyDesc':
    'Notifications appear automatically as you save drafts, check documents, test payments, or manage RTO appointments.',
  'notif.cat.all': 'All',
  'notif.cat.applications': 'Applications',
  'notif.cat.documents': 'Documents',
  'notif.cat.payments': 'Payments',
  'notif.cat.appointments': 'Appointments',

  'journey.title': 'My Licence Journey',
  'journey.subtitle':
    'An interactive visual timeline showing completed milestones, active checkpoints, and what needs your attention next.',
  'journey.subtitleSimple':
    'Follow each step of your application from start to finish. Click any milestone to read simple instructions.',

  'help.title': 'Help & Support',
  'help.subtitle': 'Plain-language answers, road signs practice, and guidance for every step.',

  'settings.title': 'Profile & Settings',
  'settings.subtitle':
    'Manage your default State/RTO, language, accessibility controls, and in-app notification preferences.',
  'settings.personalTitle': 'Personal preferences',
  'settings.savePrefs': 'Save Preferences',
  'settings.langTitle': 'Language / भाषा',
  'settings.langDesc':
    'Switch the entire DriveEase interface between English and Hindi while keeping your form data and progress intact.',
  'settings.notifTitle': 'Notification Preferences',
  'settings.notifDesc':
    'In-app preferences saved locally in this browser. No real SMS or emails are sent in this prototype.',
  'settings.a11yTitle': 'Accessibility & Simple Mode',
  'settings.a11yDesc':
    'Customize readability, contrast, motion, and navigation complexity. All preferences persist across refreshes.',
  'settings.simpleModeTitle': 'Simple Mode',
  'settings.simpleModeDesc':
    'Uses simpler language, gentler spacing, and reduces visual extras.',
  'settings.largeTextTitle': 'Larger Text',
  'settings.largeTextDesc': 'Increases base text size across forms, checklists, and guides.',
  'settings.highContrastTitle': 'High Contrast',
  'settings.highContrastDesc': 'Strengthens borders, ink contrast, and focus outlines for clearer reading.',
  'settings.reducedMotionTitle': 'Reduced Animation',
  'settings.reducedMotionDesc': 'Pauses background drift and card transitions for a calmer screen.',
  'settings.simplifiedNavTitle': 'Simplified Navigation',
  'settings.simplifiedNavDesc':
    'Shows only the essential daily sections in the sidebar menu.',
  'settings.pref.applicationUpdates': 'Application updates',
  'settings.pref.documentAlerts': 'Document reminders',
  'settings.pref.paymentReceipts': 'Payment updates',
  'settings.pref.appointmentReminders': 'Appointment reminders',

  'msg.draftSavedTitle': 'Draft saved',
  'msg.draftSavedDesc': 'Your progress has been saved safely.',
  'msg.offlineSaved': 'Offline — saved locally',
  'msg.recoveryTitle': "Don't worry! Your application progress has been saved.",

  'finder.title': 'Smart Eligibility & Service Finder',
  'finder.subtitle':
    'Answer a few simple questions to find the most suitable licence service and check preliminary guidance before you start.',
  'finder.homeCardTitle': 'Not Sure Which Service You Need?',
  'finder.homeCardDesc':
    'Answer 3–5 quick questions to discover the matching service, honest eligibility notes, and documents to prepare.',
  'finder.homeCardCta': 'Find My Service',
  'finder.progressLabel': 'Question',
  'finder.seeRecommendation': 'See My Recommendation',
  'finder.startOver': 'Start Over',
  'finder.whyMatch': 'Why this service matches',
  'finder.eligibilityNotes': 'Eligibility guidance',
  'finder.prepNotes': 'Preparation summary',
  'finder.docsToCheck': 'Documents to prepare & check',
  'finder.nextSteps': 'Recommended next steps',
  'finder.startApplication': 'Start Application',
  'finder.viewDocs': 'View Required Documents',
  'finder.exploreDetails': 'Explore Service Details',
  'finder.saveRecommendation': 'Save Recommendation',
  'finder.savedBadge': 'Saved',
  'finder.returnHome': 'Return to Dashboard',
  'finder.savedTitle': 'Saved recommendations',
  'finder.existingAppTitle': 'Matching application already found',
  'finder.existingAppDesc':
    'You already have an active or draft record for this service. Resume it or start a fresh draft.',
  'finder.resumeExisting': 'Resume Existing Application',
  'finder.disclaimer':
    'DriveEase provides preliminary guidance based strictly on listed service rules. Official eligibility, fees, and approvals are always decided on Parivahan / Sarathi.',

  'tracker.smartNextAction': 'Smart Next Action',
  'tracker.statusExplanation': 'Plain-language status explanation',
  'tracker.whatItMeans': 'What this status means',
  'tracker.whatHappened': 'What has happened',
  'tracker.whatIsHappening': 'What is happening now',
  'tracker.actionRequired': 'Citizen action required?',
  'tracker.nextExpected': 'Next expected step',
  'tracker.yes': 'Yes',
  'tracker.no': 'No',
  'tracker.activityHistory': 'Application activity history',
  'tracker.milestonesTitle': 'Applicable tracking milestones',
  'tracker.demoNotice': 'Demo / Prototype status — not an official government approval.',
  'tracker.viewExplanation': 'Explain Status',
  'tracker.hideExplanation': 'Hide Explanation',
  'tracker.viewHistory': 'Activity History',
  'tracker.hideHistory': 'Hide History',
  'tracker.created': 'Created',
  'tracker.updated': 'Updated',

  'assistant.fabLabel': 'Help Assistant',
  'assistant.title': 'DriveEase Help Assistant',
  'assistant.subtitle': 'Structured guidance · Prototype mode',
  'assistant.placeholder': 'Ask about documents, payments, RTO visits, or status...',
  'assistant.send': 'Send',
  'assistant.clear': 'Clear chat',
  'assistant.minimize': 'Minimize',
  'assistant.suggestedTitle': 'Suggested for this page',
  'assistant.welcome':
    'Hello! I can guide you through DriveEase using your current page and saved workspace records — ask about documents, payment recovery, RTO visits, or application status.',
  'assistant.contextLabel': 'Context',
  'assistant.disclaimer':
    'Structured rule-based prototype assistant (no external AI API connected). Verify official rules on Parivahan / Sarathi.',
};

const HI: Record<TranslationKey, string> = {
  'nav.home': 'होम',
  'nav.services': 'सेवाएँ देखें',
  'nav.serviceFinder': 'सेवा खोजक',
  'nav.apply': 'लाइसेंस हेतु आवेदन',
  'nav.applications': 'मेरे आवेदन',
  'nav.documents': 'दस्तावेज़ केंद्र',
  'nav.payments': 'भुगतान',
  'nav.appointments': 'अपॉइंटमेंट',
  'nav.rtoAssistant': 'RTO विज़िट सहायक',
  'nav.notifications': 'सूचनाएँ',
  'nav.journey': 'मेरी लाइसेंस यात्रा',
  'nav.help': 'सहायता और समर्थन',
  'nav.settings': 'प्रोफ़ाइल और सेटिंग्स',
  'nav.more': 'अधिक',
  'nav.demoWorkspace': 'डेमो कार्यक्षेत्र',
  'nav.simpleMode': 'सरल मोड',
  'nav.signIn': 'Google से साइन इन करें',
  'nav.signOut': 'साइन आउट',
  'nav.startApplication': 'आवेदन शुरू करें',
  'nav.on': 'चालू',
  'nav.off': 'बंद',
  'nav.offlineBanner':
    'आप अभी ऑफ़लाइन प्रतीत होते हैं। चिंता न करें — आपका आवेदन ड्राफ़्ट इस ब्राउज़र में सुरक्षित सहेजा जा रहा है।',
  'nav.demoBanner':
    'नमूना आवेदन, दस्तावेज़, रसीदें, सूचनाएँ और अपॉइंटमेंट केवल पूर्वावलोकन के लिए हैं — कोई वास्तविक सरकारी आवेदन, SMS या भुगतान नहीं होता।',
  'nav.exitDemo': 'डेमो बंद करें',

  'common.continue': 'आगे बढ़ें',
  'common.back': 'पीछे',
  'common.save': 'सहेजें',
  'common.cancel': 'रद्द करें',
  'common.close': 'बंद करें',
  'common.reset': 'रीसेट करें',
  'common.delete': 'हटाएँ',
  'common.viewDetails': 'विवरण देखें',
  'common.resumeApplication': 'आवेदन जारी रखें',
  'common.viewAll': 'सभी देखें',
  'common.all': 'सभी',
  'common.mandatory': 'अनिवार्य',
  'common.optional': 'वैकल्पिक',
  'common.original': 'मूल प्रति',
  'common.copy': 'फ़ोटोकॉपी',
  'common.markAllRead': 'सभी पढ़ा हुआ चिह्नित करें',
  'common.markRead': 'पढ़ा हुआ चिह्नित करें',
  'common.unreadOnly': 'केवल अपठित',
  'common.printChecklist': 'विज़िट सूची डाउनलोड / प्रिंट करें',
  'common.exploreAppointments': 'अपॉइंटमेंट देखें',
  'common.viewVisitChecklist': 'मेरी विज़िट सूची देखें',
  'common.language': 'भाषा',

  'home.heroTitle': 'आपकी ड्राइविंग लाइसेंस यात्रा, अब और सरल।',
  'home.heroSubtitle':
    'ड्राइविंग लाइसेंस के लिए आवेदन, दस्तावेज़ तैयारी और स्थिति ट्रैकिंग — स्पष्ट मार्गदर्शन और आसान पूर्वावलोकन के साथ।',
  'home.heroSubtitleSimple':
    'लाइसेंस के लिए आवेदन करें, अपने कागज़ तैयार रखें और हर चरण आसानी से देखें — एक ही शांत स्क्रीन पर।',
  'home.exploreServices': 'सेवाएँ देखें',
  'home.exploreDemo': 'डेमो देखें',
  'home.viewDemoJourney': 'डेमो यात्रा देखें',
  'home.rtoCardTitle': 'अपनी RTO विज़िट की तैयारी करें',
  'home.rtoCardDescUpcoming':
    'अपने निर्धारित RTO अपॉइंटमेंट के लिए कौन से मूल दस्तावेज़, प्रतियाँ और रसीदें साथ ले जानी हैं, इसकी जांच करें।',
  'home.rtoCardDescEmpty':
    'अपॉइंटमेंट स्लॉट बुक करने के बाद, DriveEase आपके लिए व्यक्तिगत विज़िट चेकलिस्ट तैयार करेगा।',
  'home.rtoCardCta': 'मेरी विज़िट सूची देखें',
  'home.checkDocuments': 'दस्तावेज़ जांचें',
  'home.openJourney': 'लाइसेंस यात्रा खोलें',
  'home.recentActivity': 'हाल की गतिविधि',
  'home.workspaceOverview': 'आपके कार्यक्षेत्र का सारांश',
  'home.continueTitle': 'जहाँ छोड़ा था वहीं से जारी रखें',

  'services.title': 'सेवाएँ देखें',
  'services.subtitle':
    'शुरू करने से पहले पात्रता, आवश्यक दस्तावेज़ और आधिकारिक चरण समझें। आवश्यकताएँ आपके राज्य और RTO के अनुसार दिखती हैं।',
  'services.subtitleSimple':
    'अपने ड्राइविंग लाइसेंस से जुड़ा काम चुनें। स्थानीय जानकारी देखने के लिए अपना राज्य चुनें।',
  'services.stateLabel': 'राज्य / केंद्र शासित प्रदेश',
  'services.rtoLabel': 'RTO कार्यालय',
  'services.searchPlaceholder': 'सेवाएँ खोजें...',
  'services.visitRequiredNote': 'RTO विज़िट आवश्यक',
  'services.prepareVisit': 'विज़िट गाइड',

  'wizard.title': 'मार्गदर्शित आवेदन',
  'wizard.subtitle': 'ऑटो-सेव और दस्तावेज़ जांच के साथ चरण-दर-चरण आवेदन पूरा करें।',
  'wizard.saveDraft': 'ड्राफ़्ट सहेजें',
  'wizard.nextStep': 'सहेजें और आगे बढ़ें',
  'wizard.submitPrototype': 'प्रोटोटाइप आवेदन जमा करें',
  'wizard.prepareRtoCta': 'अपनी RTO विज़िट की तैयारी करें',

  'apps.title': 'मेरे आवेदन',
  'apps.subtitle': 'सहेजे गए ड्राफ़्ट, प्रोटोटाइप आवेदन और नमूना डेमो रिकॉर्ड एक ही सूची में।',
  'apps.newApplication': 'नया आवेदन',
  'apps.searchPlaceholder': 'सेवा, संदर्भ, RTO खोजें...',
  'apps.documents': 'दस्तावेज़',
  'apps.timeline': 'टाइमलाइन',
  'apps.visitChecklist': 'विज़िट सूची',

  'docs.title': 'दस्तावेज़ केंद्र',
  'docs.subtitle':
    'आवेदन या RTO विज़िट से पहले आवश्यक प्रमाण अपलोड करें, देखें और स्थानीय रूप से जांचें।',
  'docs.simpleTip': 'स्पष्ट PDF, JPG या PNG फ़ाइल अपलोड करें। हम फ़ॉर्मेट और आकार तुरंत जांचते हैं।',

  'payments.title': 'भुगतान और शुल्क मार्गदर्शिका',
  'payments.subtitle':
    'अनुमानित शुल्क देखें, भुगतान परिणामों का अभ्यास करें और बिना वास्तविक पैसे के Retry Payment रिकवरी जांचें।',
  'payments.estimatorTitle': 'शुल्क अनुमानक और रिकवरी सिम्युलेटर',
  'payments.transactionsTitle': 'लेनदेन और रसीदें',

  'apt.title': 'अपॉइंटमेंट',
  'apt.subtitle': 'इंटरैक्टिव कैलेंडर पर नमूना तिथि चुनें, समय देखें और RTO विज़िट की तैयारी करें।',
  'apt.upcomingTitle': 'आगामी अपॉइंटमेंट',
  'apt.emptyTitle': 'कोई अपॉइंटमेंट निर्धारित नहीं है',
  'apt.emptyDesc': 'नमूना बुकिंग और तैयारी सूची देखने के लिए नीचे कैलेंडर में उपलब्ध तिथि चुनें।',
  'apt.openAssistant': 'मेरी विज़िट सूची देखें',
  'apt.rescheduleDemo': 'समय बदलें (डेमो)',
  'apt.saveDemoSlot': 'डेमो स्लॉट सहेजें',
  'apt.confirmReschedule': 'नया समय पुष्टि करें (डेमो)',

  'rto.title': 'RTO विज़िट तैयारी सहायक',
  'rto.subtitle':
    'अपनी व्यक्तिगत दस्तावेज़ सूची, अपॉइंटमेंट टाइमलाइन और प्रिंट करने योग्य चेकलिस्ट के साथ निश्चिंत होकर पहुँचें।',
  'rto.emptyTitle': 'आपने अभी तक कोई RTO विज़िट शेड्यूल नहीं की है।',
  'rto.emptyDesc':
    'कृपया पहले एक डेमो अपॉइंटमेंट स्लॉट बुक करें ताकि DriveEase आपकी सेवा और RTO के अनुसार चेकलिस्ट तैयार कर सके।',
  'rto.emptyCta': 'अपॉइंटमेंट देखें',
  'rto.verifiedDetails': 'आपके RTO और अपॉइंटमेंट का विवरण',
  'rto.unavailable': 'डेटासेट में उपलब्ध नहीं — Parivahan पर सत्यापित करें',
  'rto.checklistTitle': 'स्मार्ट विज़िट चेकलिस्ट',
  'rto.timelineTitle': 'अपॉइंटमेंट तैयारी टाइमलाइन',
  'rto.resetChecklist': 'चेकलिस्ट रीसेट करें',
  'rto.illustrativeNotice':
    '‘उदाहरणात्मक मार्गदर्शन’ के रूप में चिह्नित बिंदु नागरिक सुविधा के लिए हैं — यात्रा से पहले कृपया अपने राज्य परिवहन विभाग / Parivahan दिशानिर्देशों से पुष्टि करें।',
  'rto.remainingCount': 'बाकी',
  'rto.cat.documents': 'साथ ले जाने वाले दस्तावेज़',
  'rto.cat.confirmations': 'पुष्टि और रसीदें',
  'rto.cat.service': 'सेवा-विशेष तैयारी',
  'rto.cat.day-of': 'विज़िट के दिन के निर्देश',
  'rto.status.Not Started': 'शुरू नहीं हुआ',
  'rto.status.Preparation in Progress': 'तैयारी जारी है',
  'rto.status.Almost Ready': 'लगभग तैयार',
  'rto.status.Ready for Visit': 'विज़िट के लिए तैयार',

  'notif.title': 'नागरिक सूचना केंद्र',
  'notif.subtitle':
    'आपके आवेदनों, दस्तावेज़ जांच, भुगतान और RTO अपॉइंटमेंट से जुड़े ताज़ा अपडेट एक जगह।',
  'notif.bellLabel': 'सूचनाएँ खोलें',
  'notif.dropdownTitle': 'सूचनाएँ',
  'notif.viewAll': 'सभी सूचनाएँ देखें',
  'notif.emptyTitle': 'आप पूरी तरह अपडेट हैं',
  'notif.emptyDesc':
    'जब आप ड्राफ़्ट सहेजेंगे, दस्तावेज़ जांचेंगे, भुगतान करेंगे या RTO अपॉइंटमेंट लेंगे, तो सूचनाएँ यहाँ दिखाई देंगी।',
  'notif.cat.all': 'सभी',
  'notif.cat.applications': 'आवेदन',
  'notif.cat.documents': 'दस्तावेज़',
  'notif.cat.payments': 'भुगतान',
  'notif.cat.appointments': 'अपॉइंटमेंट',

  'journey.title': 'मेरी लाइसेंस यात्रा',
  'journey.subtitle':
    'एक इंटरैक्टिव टाइमलाइन जो पूरे हुए चरण, सक्रिय बिंदु और अगले आवश्यक कार्य दिखाती है।',
  'journey.subtitleSimple':
    'अपने आवेदन का हर चरण शुरू से अंत तक देखें। आसान निर्देश पढ़ने के लिए किसी भी चरण पर क्लिक करें।',

  'help.title': 'सहायता और समर्थन',
  'help.subtitle': 'आसान भाषा में जवाब, सड़क चिह्न अभ्यास और हर कदम के लिए मार्गदर्शन।',

  'settings.title': 'प्रोफ़ाइल और सेटिंग्स',
  'settings.subtitle':
    'अपना डिफ़ॉल्ट राज्य/RTO, भाषा, सुगम्यता नियंत्रण और इन-ऐप सूचना प्राथमिकताएँ यहाँ बदलें।',
  'settings.personalTitle': 'व्यक्तिगत प्राथमिकताएँ',
  'settings.savePrefs': 'प्राथमिकताएँ सहेजें',
  'settings.langTitle': 'भाषा / Language',
  'settings.langDesc':
    'अपना फ़ॉर्म डेटा और प्रगति सुरक्षित रखते हुए DriveEase को अंग्रेज़ी और हिंदी के बीच बदलें।',
  'settings.notifTitle': 'सूचना प्राथमिकताएँ',
  'settings.notifDesc':
    'ये इन-ऐप प्राथमिकताएँ इस ब्राउज़र में सहेजी जाती हैं। इस प्रोटोटाइप में वास्तविक SMS या ईमेल नहीं भेजे जाते।',
  'settings.a11yTitle': 'सुगम्यता और सरल मोड',
  'settings.a11yDesc':
    'पठनीयता, कॉन्ट्रास्ट, एनिमेशन और नेविगेशन को अपनी सुविधा के अनुसार समायोजित करें।',
  'settings.simpleModeTitle': 'सरल मोड',
  'settings.simpleModeDesc': 'सरल भाषा, आरामदायक स्पेसिंग और कम दृश्य अतिरिक्त सामग्री दिखाता है।',
  'settings.largeTextTitle': 'बड़ा टेक्स्ट',
  'settings.largeTextDesc': 'फ़ॉर्म, चेकलिस्ट और मार्गदर्शिकाओं में अक्षरों का आकार बढ़ाता है।',
  'settings.highContrastTitle': 'हाई कॉन्ट्रास्ट',
  'settings.highContrastDesc': 'साफ़ पढ़ाई के लिए बॉर्डर, टेक्स्ट कॉन्ट्रास्ट और फ़ोकस आउटलाइन को मज़बूत करता है।',
  'settings.reducedMotionTitle': 'कम एनिमेशन',
  'settings.reducedMotionDesc': 'शांत अनुभव के लिए पृष्ठभूमि और कार्ड एनिमेशन को रोकता है।',
  'settings.simplifiedNavTitle': 'सरल नेविगेशन',
  'settings.simplifiedNavDesc': 'साइडबार मेनू में केवल सबसे आवश्यक मुख्य अनुभाग दिखाता है।',
  'settings.pref.applicationUpdates': 'आवेदन अपडेट',
  'settings.pref.documentAlerts': 'दस्तावेज़ अनुस्मारक',
  'settings.pref.paymentReceipts': 'भुगतान अपडेट',
  'settings.pref.appointmentReminders': 'अपॉइंटमेंट अनुस्मारक',

  'msg.draftSavedTitle': 'ड्राफ़्ट सहेजा गया',
  'msg.draftSavedDesc': 'आपकी प्रगति सुरक्षित रूप से सहेजी गई है।',
  'msg.offlineSaved': 'ऑफ़लाइन — स्थानीय रूप से सहेजा गया',
  'msg.recoveryTitle': 'चिंता न करें! आपके आवेदन की प्रगति सहेजी गई है।',

  'finder.title': 'स्मार्ट पात्रता और सेवा खोजक',
  'finder.subtitle':
    'शुरू करने से पहले सबसे उपयुक्त लाइसेंस सेवा और प्रारंभिक पात्रता जानकारी जानने के लिए कुछ आसान सवालों के उत्तर दें।',
  'finder.homeCardTitle': 'पता नहीं कौन सी सेवा चुनें?',
  'finder.homeCardDesc':
    '3–5 आसान सवालों के उत्तर दें और उपयुक्त सेवा, ईमानदार पात्रता नोट्स तथा आवश्यक दस्तावेज़ जानें।',
  'finder.homeCardCta': 'मेरी सेवा खोजें',
  'finder.progressLabel': 'प्रश्न',
  'finder.seeRecommendation': 'मेरा सुझाव देखें',
  'finder.startOver': 'फिर से शुरू करें',
  'finder.whyMatch': 'यह सेवा क्यों उपयुक्त है',
  'finder.eligibilityNotes': 'पात्रता मार्गदर्शन',
  'finder.prepNotes': 'तैयारी सारांश',
  'finder.docsToCheck': 'तैयार और जांचने योग्य दस्तावेज़',
  'finder.nextSteps': 'सुझाए गए अगले कदम',
  'finder.startApplication': 'आवेदन शुरू करें',
  'finder.viewDocs': 'आवश्यक दस्तावेज़ देखें',
  'finder.exploreDetails': 'सेवा विवरण देखें',
  'finder.saveRecommendation': 'सुझाव सहेजें',
  'finder.savedBadge': 'सहेजा गया',
  'finder.returnHome': 'डैशबोर्ड पर लौटें',
  'finder.savedTitle': 'सहेजे गए सुझाव',
  'finder.existingAppTitle': 'मिलता-जुलता आवेदन पहले से मौजूद है',
  'finder.existingAppDesc':
    'इस सेवा के लिए आपके पास पहले से सक्रिय या ड्राफ़्ट आवेदन है। उसे जारी रखें या नया शुरू करें।',
  'finder.resumeExisting': 'मौजूदा आवेदन जारी रखें',
  'finder.disclaimer':
    'DriveEase सूचीबद्ध सेवा नियमों के आधार पर प्रारंभिक मार्गदर्शन देता है। आधिकारिक पात्रता, शुल्क और अनुमोदन हमेशा Parivahan / Sarathi पर तय होते हैं।',

  'tracker.smartNextAction': 'स्मार्ट अगला कदम',
  'tracker.statusExplanation': 'आसान भाषा में स्थिति विवरण',
  'tracker.whatItMeans': 'इस स्थिति का अर्थ',
  'tracker.whatHappened': 'अभी तक क्या हुआ है',
  'tracker.whatIsHappening': 'अभी क्या हो रहा है',
  'tracker.actionRequired': 'क्या आपकी कार्यवाही आवश्यक है?',
  'tracker.nextExpected': 'अगला अपेक्षित चरण',
  'tracker.yes': 'हाँ',
  'tracker.no': 'नहीं',
  'tracker.activityHistory': 'आवेदन गतिविधि इतिहास',
  'tracker.milestonesTitle': 'लागू ट्रैकिंग चरण',
  'tracker.demoNotice': 'डेमो / प्रोटोटाइप स्थिति — वास्तविक सरकारी अनुमोदन नहीं है।',
  'tracker.viewExplanation': 'स्थिति समझें',
  'tracker.hideExplanation': 'विवरण छिपाएँ',
  'tracker.viewHistory': 'गतिविधि इतिहास',
  'tracker.hideHistory': 'इतिहास छिपाएँ',
  'tracker.created': 'बनाया गया',
  'tracker.updated': 'अपडेट किया गया',

  'assistant.fabLabel': 'सहायता सहायक',
  'assistant.title': 'DriveEase सहायता सहायक',
  'assistant.subtitle': 'संरचित मार्गदर्शन · प्रोटोटाइप मोड',
  'assistant.placeholder': 'दस्तावेज़, भुगतान, RTO विज़िट या स्थिति के बारे में पूछें...',
  'assistant.send': 'भेजें',
  'assistant.clear': 'चैट साफ़ करें',
  'assistant.minimize': 'छोटा करें',
  'assistant.suggestedTitle': 'इस पृष्ठ के लिए सुझाव',
  'assistant.welcome':
    'नमस्ते! मैं आपके वर्तमान पृष्ठ और सहेजे गए कार्यक्षेत्र रिकॉर्ड के आधार पर DriveEase में आपकी सहायता कर सकता हूँ — दस्तावेज़, भुगतान रिकवरी, RTO विज़िट या आवेदन स्थिति के बारे में पूछें।',
  'assistant.contextLabel': 'संदर्भ',
  'assistant.disclaimer':
    'संरचित नियम-आधारित प्रोटोटाइप सहायक (कोई बाहरी AI API जुड़ा नहीं है)। आधिकारिक नियम Parivahan / Sarathi पर सत्यापित करें।',
};

const DICTIONARIES: Record<AppLanguage, Record<TranslationKey, string>> = {
  en: EN,
  hi: HI,
};

export function translate(language: AppLanguage, key: TranslationKey): string {
  return DICTIONARIES[language]?.[key] ?? EN[key] ?? key;
}
