import type {
  AppointmentRecord,
  ApplicationRecord,
  DocumentItem,
  FaqItem,
  JourneyStage,
  JourneyTemplateKey,
  LicenceService,
  PaymentRecord,
  StateInfo,
  TourStep,
  UserProfile,
} from '../types/driveease';

import dlCardImg from '../assets/images/dl_card_mockup_1798312290811.jpg';
import roadTestImg from '../assets/images/indian_road_test_1798312291097.jpg';
import roadSignsImg from '../assets/images/learners_road_signs_1798312291222.jpg';
import docScanImg from '../assets/images/doc_scan_upload_1798312292964.jpg';
import calendarImg from '../assets/images/appointment_calendar_1798312292789.jpg';
import roadmapImg from '../assets/images/journey_roadmap_1798312293504.jpg';

export const ASSET_PATHS = {
  dlCard: dlCardImg,
  roadTest: roadTestImg,
  roadSigns: roadSignsImg,
  docScan: docScanImg,
  calendar: calendarImg,
  roadmap: roadmapImg,
};

export interface RoadSignQuizItem {
  id: string;
  signKey: 'stop' | 'no-uturn' | 'pedestrian' | 'school';
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export const ROAD_SIGN_QUIZ: RoadSignQuizItem[] = [
  {
    id: 'rs-1',
    signKey: 'stop',
    question: 'What must you do when you see this octagonal mandatory sign?',
    options: [
      'Slow down only if pedestrians are visible',
      'Come to a complete stop before the stop line',
      'Honk twice and proceed cautiously',
    ],
    correctIndex: 1,
    explanation: 'A Stop sign is mandatory. Always halt completely, check all directions, and proceed only when safe.',
  },
  {
    id: 'rs-2',
    signKey: 'no-uturn',
    question: 'What does a red circle with a crossed U-turn arrow indicate?',
    options: [
      'U-turn permitted for cars only',
      'Sharp curve ahead — slow down',
      'U-turn strictly prohibited here',
    ],
    correctIndex: 2,
    explanation: 'Circular signs with a red border and diagonal slash are mandatory prohibitions — no U-turn is allowed.',
  },
  {
    id: 'rs-3',
    signKey: 'pedestrian',
    question: 'What should a driver prepare for on seeing this triangular warning sign?',
    options: [
      'Pedestrian crossing ahead — slow down and yield',
      'Pedestrians are prohibited from this lane',
      'One-way street begins ahead',
    ],
    correctIndex: 0,
    explanation: 'Triangular warning signs alert you to upcoming road conditions. Reduce speed and yield to pedestrians.',
  },
  {
    id: 'rs-4',
    signKey: 'school',
    question: 'When approaching a School Zone warning sign, what is the safest action?',
    options: [
      'Maintain highway speed and stay in the right lane',
      'Slow down, stay alert for children, and avoid unnecessary honking',
      'Overtake stopped vehicles on the left shoulder',
    ],
    correctIndex: 1,
    explanation: 'Always reduce speed near schools and watch closely for children crossing unexpectedly.',
  },
];

export const STATES_AND_RTOS: StateInfo[] = [
  {
    code: 'DL',
    name: 'Delhi (NCT)',
    contactlessAadhaarNote:
      'Aadhaar-based faceless Learner’s Licence and select renewals are available in Delhi without visiting an office.',
    stateSpecificNotice:
      'Driving skill tests are conducted at Automated Driving Test Tracks (ADTT). Smart card fee and state rules apply per Transport Department GNCTD.',
    rtos: [
      {
        code: 'DL-01',
        name: 'Mall Road Zonal Office',
        city: 'North Delhi',
        hours: 'Mon–Sat · 08:30 AM to 02:00 PM',
        testTrackNote: 'Burari / Mall Road automated track slot required for permanent DL.',
      },
      {
        code: 'DL-03',
        name: 'Sheikh Sarai Zonal Office',
        city: 'South Delhi',
        hours: 'Mon–Sat · 08:30 AM to 02:00 PM',
        testTrackNote: 'Hauz Khas / Sheikh Sarai ADTT appointment booked via Parivahan.',
      },
      {
        code: 'DL-10',
        name: 'Raja Garden Zonal Office',
        city: 'West Delhi',
        hours: 'Mon–Sat · 08:30 AM to 02:00 PM',
        testTrackNote: 'Check slot availability 7–14 days prior for LMV testing.',
      },
    ],
  },
  {
    code: 'MH',
    name: 'Maharashtra',
    contactlessAadhaarNote:
      'Select services (including Learner’s Licence) support Aadhaar e-KYC online; permanent DL requires an in-person driving test.',
    stateSpecificNotice:
      'Form 1A medical certificate is required for applicants aged 40 or above and for commercial categories. Postal dispatch charges vary by district.',
    rtos: [
      {
        code: 'MH-01',
        name: 'Tardeo RTO',
        city: 'Mumbai Central',
        hours: 'Mon–Fri · 10:00 AM to 05:00 PM',
        testTrackNote: 'Carry original ID proofs and vehicle RC/insurance on test day.',
      },
      {
        code: 'MH-02',
        name: 'Andheri RTO',
        city: 'Mumbai West',
        hours: 'Mon–Fri · 10:00 AM to 05:00 PM',
        testTrackNote: 'Track testing runs in morning and afternoon batches.',
      },
      {
        code: 'MH-12',
        name: 'Pune RTO',
        city: 'Pune',
        hours: 'Mon–Fri · 10:00 AM to 05:00 PM',
        testTrackNote: 'Separate track bays for two-wheelers (MCWG) and cars (LMV).',
      },
    ],
  },
  {
    code: 'KA',
    name: 'Karnataka',
    contactlessAadhaarNote:
      'Aadhaar-authenticated online Learner’s Licence test is enabled across Karnataka RTOs.',
    stateSpecificNotice:
      'Smart card fees and test slot calendars are maintained by the Karnataka Transport Department.',
    rtos: [
      {
        code: 'KA-01',
        name: 'Koramangala RTO',
        city: 'Bengaluru South',
        hours: 'Mon–Sat · 10:00 AM to 05:30 PM',
        testTrackNote: 'Automated test track verification before officer approval.',
      },
      {
        code: 'KA-03',
        name: 'Indiranagar RTO',
        city: 'Bengaluru East',
        hours: 'Mon–Sat · 10:00 AM to 05:30 PM',
        testTrackNote: 'Arrive 30 minutes prior to your selected slot time.',
      },
      {
        code: 'KA-09',
        name: 'Mysuru West RTO',
        city: 'Mysuru',
        hours: 'Mon–Sat · 10:00 AM to 05:30 PM',
        testTrackNote: 'Vehicle used for test must display valid L-plate sticker.',
      },
    ],
  },
  {
    code: 'TN',
    name: 'Tamil Nadu',
    contactlessAadhaarNote:
      'Online submission is enabled; some RTOs require biometric verification and original document inspection at the counter.',
    stateSpecificNotice:
      'Confirm whether your chosen RTO requires physical document verification before your appointment.',
    rtos: [
      {
        code: 'TN-01',
        name: 'Chennai Central RTO',
        city: 'Ayanavaram, Chennai',
        hours: 'Mon–Fri · 10:00 AM to 05:45 PM',
        testTrackNote: 'In-person driving track test for LMV and two-wheelers.',
      },
      {
        code: 'TN-07',
        name: 'Chennai South RTO',
        city: 'Thiruvanmiyur, Chennai',
        hours: 'Mon–Fri · 10:00 AM to 05:45 PM',
        testTrackNote: 'Bring printed acknowledgement and payment receipt.',
      },
    ],
  },
  {
    code: 'GJ',
    name: 'Gujarat',
    contactlessAadhaarNote:
      'Faceless options are supported for eligible renewal, duplicate, and Learner’s Licence flows.',
    stateSpecificNotice:
      'Gujarat RTOs may require an approved automated test track slot for new permanent licences.',
    rtos: [
      {
        code: 'GJ-01',
        name: 'Ahmedabad RTO',
        city: 'Subhash Bridge, Ahmedabad',
        hours: 'Mon–Sat · 10:30 AM to 05:30 PM',
        testTrackNote: 'Sensor-based track assessment with instant score recording.',
      },
      {
        code: 'GJ-05',
        name: 'Surat RTO',
        city: 'Surat',
        hours: 'Mon–Sat · 10:30 AM to 05:30 PM',
        testTrackNote: 'Carry valid insurance, PUC, and RC of test vehicle.',
      },
    ],
  },
  {
    code: 'UP',
    name: 'Uttar Pradesh',
    contactlessAadhaarNote:
      'Aadhaar e-KYC Learner’s Licence test is available online from home; permanent DL needs an RTO visit.',
    stateSpecificNotice:
      'Additional state verification rules may apply if changing address across districts or states.',
    rtos: [
      {
        code: 'UP-16',
        name: 'Noida ARTO',
        city: 'Gautam Buddha Nagar',
        hours: 'Mon–Sat · 10:00 AM to 05:00 PM',
        testTrackNote: 'In-person verification and driving test at Sector 32.',
      },
      {
        code: 'UP-32',
        name: 'Lucknow RTO',
        city: 'Transport Nagar, Lucknow',
        hours: 'Mon–Sat · 10:00 AM to 05:00 PM',
        testTrackNote: 'Driving track slot required for permanent DL issuance.',
      },
    ],
  },
];

export const VEHICLE_CLASSES = [
  { code: 'MCWOG', label: 'Motor Cycle Without Gear (Scooter / Moped)' },
  { code: 'MCWG', label: 'Motor Cycle With Gear' },
  { code: 'LMV', label: 'Light Motor Vehicle (Private Car / SUV)' },
  { code: 'INVCRG', label: 'Adapted Vehicle (Invalid Carriage)' },
];

export const LICENCE_SERVICES: LicenceService[] = [
  {
    id: 'new-ll',
    category: 'learners',
    name: 'New Learner’s Licence',
    shortTitle: 'Learner’s Licence',
    summary:
      'First step before getting a permanent driving licence. Authorises you to practise driving with a licensed supervisor and L-sign.',
    simpleSummary:
      'Your first temporary licence so you can safely practise driving before your main test.',
    intendedFor: 'First-time drivers aged 16+ (gearless ≤50cc with guardian consent) or 18+ for geared two-wheelers and cars.',
    eligibility: [
      'Minimum 16 years for gearless motorcycle ≤50cc (with parent/guardian consent).',
      'Minimum 18 years for geared motorcycle (MCWG) and Light Motor Vehicle (LMV).',
      'Familiarity with basic traffic signs, signals, and road safety rules.',
      'Physical fitness self-declaration (Form 1) or Form 1A if aged 40+.',
    ],
    requiredDocuments: [
      'Proof of Age (e.g., Passport, Birth Certificate, PAN, or School Certificate)',
      'Proof of Address (e.g., Aadhaar, Voter ID, Passport, or Utility Bill per state rules)',
      'Passport-size Photograph & Scanned Signature (if non-Aadhaar flow)',
      'Form 1 Self-Declaration (or Form 1A Medical Certificate where applicable)',
    ],
    officialProcessSteps: [
      'Select your State and nearest RTO on Parivahan Sarathi.',
      'Fill Form 2 application details and choose vehicle class(es).',
      'Upload required documents, photograph, and signature (or use Aadhaar e-KYC where enabled).',
      'Pay the applicable statutory fee and complete the road-signs knowledge test.',
      'Download your Learner’s Licence once approved (valid for 6 months).',
    ],
    baseFeeNote: 'Indicative CMVR base fee; Form 7/smart card, test fee, and state service charges vary by State/RTO.',
    estimatedBaseFee: 200,
    stateVariationNote: 'Many states allow completing the Learner’s Licence test online via Aadhaar e-KYC; others require counter verification.',
    iconKey: 'book',
    isContactlessEligible: true,
    journeyTemplate: 'learners',
  },
  {
    id: 'new-dl',
    category: 'driving',
    name: 'Permanent Driving Licence',
    shortTitle: 'Driving Licence',
    summary:
      'Upgrade from a valid Learner’s Licence to a permanent driving licence after completing your practical driving skill test.',
    simpleSummary:
      'Apply for your permanent licence once you have held a Learner’s Licence for at least 30 days.',
    intendedFor: 'Holders of a valid Learner’s Licence who have completed at least 30 days from its issue date (and before its 6-month expiry).',
    eligibility: [
      'Valid Learner’s Licence for the exact vehicle class you are applying for.',
      'Minimum 30 days completed since Learner’s Licence issuance.',
      'Learner’s Licence must still be valid (within 180 days from issue).',
      'In-person driving skill test at your assigned RTO or automated test track.',
    ],
    requiredDocuments: [
      'Valid Learner’s Licence number',
      'Proof of Age & Address (if updated or requested by RTO)',
      'Vehicle documents on test day (RC, valid insurance, PUC, L-plate)',
      'Form 5 driving school certificate (only if applying for transport/commercial category)',
    ],
    officialProcessSteps: [
      'Enter your valid Learner’s Licence number to pre-fill eligible details.',
      'Confirm vehicle classes and RTO location.',
      'Upload any additional required forms or confirm existing uploads.',
      'Pay the applicable driving test and licence issuance fee.',
      'Book your practical driving test slot and appear with a suitable vehicle.',
      'After passing and officer approval, your card is printed and dispatched.',
    ],
    baseFeeNote: 'Indicative CMVR base fee covers single class test & Form 7; smart card/postal fees vary by State/RTO.',
    estimatedBaseFee: 700,
    stateVariationNote: 'Slot availability, automated track requirements, and smart card dispatch timelines depend on your RTO.',
    iconKey: 'car',
    isContactlessEligible: false,
    journeyTemplate: 'driving',
  },
  {
    id: 'dl-renewal',
    category: 'renewal',
    name: 'Driving Licence Renewal',
    shortTitle: 'Licence Renewal',
    summary:
      'Renew an expiring or recently expired driving licence to maintain uninterrupted legal driving validity.',
    simpleSummary:
      'Extend your existing driving licence before it expires (or within the allowed grace window).',
    intendedFor: 'Licence holders whose driving licence is nearing expiry (within 1 year prior) or has expired.',
    eligibility: [
      'Hold an existing Indian driving licence.',
      'Renewal can typically be requested up to 1 year before expiry.',
      'If expired beyond 1 year, a re-test of competence may be required as per Motor Vehicles Act rules.',
      'Form 1A medical certificate is mandatory for applicants aged 40 years or above.',
    ],
    requiredDocuments: [
      'Existing Driving Licence details/copy',
      'Form 1 Self-Declaration (under 40) or Form 1A Medical Certificate (40+ / transport)',
      'Updated Photograph & Signature if requested',
      'Address proof if simultaneously updating address',
    ],
    officialProcessSteps: [
      'Verify your existing DL number and Date of Birth.',
      'Confirm renewal service (and optional address change if needed).',
      'Upload medical Form 1A if aged 40 or above.',
      'Pay applicable renewal fee (additional fee applies if expired past grace period).',
      'Wait for RTO review or attend biometric/test if required by your state.',
    ],
    baseFeeNote: 'Indicative CMVR renewal fee; additional late fee applies per year of delay after grace period.',
    estimatedBaseFee: 400,
    stateVariationNote: 'Some states permit faceless renewal for non-transport licences under age 40 with Aadhaar verification.',
    iconKey: 'refresh',
    isContactlessEligible: true,
    journeyTemplate: 'renewal',
  },
  {
    id: 'duplicate-dl',
    category: 'duplicate',
    name: 'Duplicate Driving Licence',
    shortTitle: 'Duplicate Licence',
    summary:
      'Request a replacement card if your valid driving licence is lost, stolen, damaged, or illegible.',
    simpleSummary:
      'Get a replacement copy of your valid licence if the original card was lost or damaged.',
    intendedFor: 'Citizens with a valid licence whose physical card is missing, torn, faded, or stolen.',
    eligibility: [
      'Existing driving licence must be valid and not suspended/cancelled.',
      'Loss/theft report or FIR/affidavit details may be required depending on state guidelines.',
    ],
    requiredDocuments: [
      'Existing Licence Number & details',
      'Police NCR / Lost Report or Self-Affidavit (for lost/stolen cases)',
      'Damaged licence copy (if replacing a torn or defaced card)',
      'Valid Address / ID proof if records need syncing',
    ],
    officialProcessSteps: [
      'Locate your existing driving licence number.',
      'Specify reason (Lost, Stolen, Torn, or Defaced).',
      'Upload supporting report/affidavit if applicable.',
      'Pay the applicable duplicate issuance and smart card fee.',
      'Track RTO approval and card dispatch.',
    ],
    baseFeeNote: 'Indicative base fee under CMVR; smart card and speed post fees vary by state.',
    estimatedBaseFee: 400,
    stateVariationNote: 'Whether an FIR or simple online lost-report is required depends on your State Transport Department.',
    iconKey: 'copy',
    isContactlessEligible: true,
    journeyTemplate: 'duplicate',
  },
  {
    id: 'address-change',
    category: 'address',
    name: 'Change of Address in DL',
    shortTitle: 'Address Change',
    summary:
      'Update the residential address recorded on your driving licence when moving to a new home or city.',
    simpleSummary:
      'Keep your licence up to date with your current home address.',
    intendedFor: 'Existing licence holders who have permanently moved to a new residential address.',
    eligibility: [
      'Valid driving licence issued in India.',
      'Acceptable proof of the new residential address issued in your name (or permitted family proof per state rules).',
    ],
    requiredDocuments: [
      'Existing Driving Licence copy',
      'New Address Proof (Aadhaar, Passport, Voter ID, Rental Agreement + Utility Bill, etc.)',
      'Updated Photograph & Signature if requested',
    ],
    officialProcessSteps: [
      'Retrieve your existing driving licence details.',
      'Select the RTO covering your new residential address.',
      'Enter the new address accurately and upload proof.',
      'Pay the applicable endorsement and smart card fee.',
      'Track approval and updated card dispatch.',
    ],
    baseFeeNote: 'Indicative base fee; cross-state transfers may involve NOC verification depending on records.',
    estimatedBaseFee: 400,
    stateVariationNote: 'Acceptable address proofs and cross-state NOC requirements vary by state RTO.',
    iconKey: 'map-pin',
    isContactlessEligible: true,
    journeyTemplate: 'address',
  },
  {
    id: 'idp',
    category: 'other',
    name: 'International Driving Permit (IDP)',
    shortTitle: 'International Permit',
    summary:
      'Allows Indian driving licence holders to drive authorised private vehicles in participating countries abroad.',
    simpleSummary:
      'An official companion permit if you plan to drive temporarily while travelling abroad.',
    intendedFor: 'Indian citizens holding a valid permanent DL who are travelling internationally.',
    eligibility: [
      'Must hold a valid permanent Indian Driving Licence.',
      'Valid Indian Passport and Visa / travel itinerary (where applicable).',
      'Form 1A medical certificate may be requested per official rules.',
    ],
    requiredDocuments: [
      'Valid permanent Driving Licence',
      'Valid Indian Passport',
      'Visa / Air ticket (confirm current state requirements)',
      'Recent passport-size photograph & Form 1A',
    ],
    officialProcessSteps: [
      'Enter valid DL and passport details.',
      'Upload passport, visa/travel proof, and medical declaration.',
      'Pay applicable IDP fee.',
      'Attend counter verification if required and collect/receive your IDP.',
    ],
    baseFeeNote: 'Indicative statutory base fee; verify current charges on Parivahan before paying.',
    estimatedBaseFee: 1000,
    stateVariationNote: 'Processing timelines and counter verification steps vary significantly by RTO.',
    iconKey: 'globe',
    isContactlessEligible: false,
    journeyTemplate: 'other',
  },
];

export const SERVICE_CATEGORY_LABELS: Record<string, string> = {
  all: 'All Services',
  learners: 'Learner’s Licence',
  driving: 'Driving Licence',
  renewal: 'Licence Renewal',
  duplicate: 'Duplicate Licence',
  address: 'Address Change',
  other: 'Other Services',
};

export function buildJourneyStages(
  template: JourneyTemplateKey,
  options?: { isDemo?: boolean; stateName?: string; rtoName?: string; isContactless?: boolean }
): JourneyStage[] {
  const isDemo = options?.isDemo ?? false;
  const rtoLabel = options?.rtoName || 'Your selected RTO';
  const stateLabel = options?.stateName || 'your state';

  if (template === 'driving') {
    return [
      {
        id: 'st-service',
        stepNumber: 1,
        title: 'Service Selection',
        status: isDemo ? 'Completed' : 'Completed',
        lastUpdated: isDemo ? '18 Dec 2026' : 'Today',
        shortExplanation: 'Confirmed Permanent Driving Licence (upgrade from Learner’s Licence).',
        responsibleParty: 'Applicant',
        nextAction: 'None — completed',
        instructions: [
          'Ensure your Learner’s Licence covers the vehicle classes you plan to test for.',
        ],
      },
      {
        id: 'st-details',
        stepNumber: 2,
        title: 'Application Details',
        status: isDemo ? 'Completed' : 'In Progress',
        lastUpdated: isDemo ? '18 Dec 2026' : undefined,
        shortExplanation: 'Personal particulars, residential address, and vehicle class confirmation.',
        responsibleParty: 'Applicant',
        nextAction: isDemo ? 'None — saved' : 'Complete wizard steps and save your application',
        instructions: [
          'Double-check spelling of your name and date of birth against your ID proof.',
          'Verify your mobile number to receive official SMS alerts from Parivahan.',
        ],
      },
      {
        id: 'st-docs',
        stepNumber: 3,
        title: 'Document Submission',
        status: isDemo ? 'Completed' : 'Not Started',
        lastUpdated: isDemo ? '19 Dec 2026' : undefined,
        shortExplanation: 'Upload valid proofs, photograph, signature, and applicable medical forms.',
        responsibleParty: 'Applicant',
        nextAction: isDemo ? 'One optional document marked for attention in Document Centre' : 'Upload required proofs in Document Centre',
        instructions: [
          'Keep scans sharp, upright, and free of glare.',
          'Accepted formats generally include JPG, JPEG, PNG, and PDF (up to 500 KB–1 MB depending on category).',
        ],
      },
      {
        id: 'st-payment',
        stepNumber: 4,
        title: 'Payment Confirmation',
        status: isDemo ? 'Completed' : 'Not Started',
        lastUpdated: isDemo ? '19 Dec 2026' : undefined,
        shortExplanation: 'Applicable statutory driving test, Form 7, and smart card charges.',
        responsibleParty: 'Applicant / Payment Gateway',
        nextAction: isDemo ? 'Sample receipt available in Payments' : 'Review fee breakdown and pay via official portal',
        instructions: [
          'Save your official payment receipt PDF for RTO verification day.',
          'If a real payment is pending, verify status before retrying.',
        ],
      },
      {
        id: 'st-review',
        stepNumber: 5,
        title: 'Application Scrutiny & Review',
        status: isDemo ? 'Completed' : 'Not Started',
        lastUpdated: isDemo ? '21 Dec 2026' : undefined,
        shortExplanation: `Uploaded documents and eligibility are reviewed by ${rtoLabel}.`,
        responsibleParty: `RTO Scrutiny Officer (${rtoLabel})`,
        nextAction: isDemo ? 'Proceed to practical driving test appointment' : 'Wait for scrutiny confirmation',
        instructions: [
          'Respond promptly if the RTO flags a blurry scan or mismatched address.',
        ],
      },
      {
        id: 'st-slot',
        stepNumber: 6,
        title: 'Practical Driving Test Appointment',
        status: isDemo ? 'In Progress' : 'Not Started',
        lastUpdated: isDemo ? '22 Dec 2026' : undefined,
        shortExplanation: `Attend the on-ground driving skill test at ${rtoLabel} track.`,
        responsibleParty: 'Applicant & Motor Vehicle Inspector',
        nextAction: isDemo ? 'Review upcoming sample appointment (29 Dec 2026 · 10:30 AM)' : 'Book an available test slot once scrutiny clears',
        instructions: [
          'Arrive 20–30 minutes early with printed acknowledgement and fee receipt.',
          'Bring a road-worthy vehicle with valid RC, Insurance, PUC, and L-sticker.',
        ],
      },
      {
        id: 'st-approval',
        stepNumber: 7,
        title: 'Licence Approval',
        status: 'Not Started',
        shortExplanation: 'Final approval by the licensing authority after test completion.',
        responsibleParty: 'Licensing Authority',
        nextAction: 'Completed after passing the driving skill test',
        instructions: [
          'Once approved, your digital DL typically becomes accessible via DigiLocker / mParivahan.',
        ],
      },
      {
        id: 'st-dispatch',
        stepNumber: 8,
        title: 'Printing & Dispatch',
        status: 'Not Started',
        shortExplanation: `Physical smart card printing and Speed Post dispatch in ${stateLabel}.`,
        responsibleParty: 'State Transport Department / India Post',
        nextAction: 'Awaiting official update',
        instructions: [
          'Keep your registered mobile reachable for India Post delivery updates.',
        ],
      },
    ];
  }

  if (template === 'learners') {
    return [
      {
        id: 'st-service',
        stepNumber: 1,
        title: 'Service Selection',
        status: 'Completed',
        lastUpdated: 'Today',
        shortExplanation: 'Selected New Learner’s Licence.',
        responsibleParty: 'Applicant',
        nextAction: 'None',
        instructions: ['Review age and vehicle class eligibility before applying.'],
      },
      {
        id: 'st-details',
        stepNumber: 2,
        title: 'Application Details & e-KYC',
        status: isDemo ? 'Completed' : 'In Progress',
        shortExplanation: 'Enter personal information and verify identity via Aadhaar e-KYC where offered.',
        responsibleParty: 'Applicant',
        nextAction: 'Complete details in the Guided Wizard',
        instructions: ['In eligible states, Aadhaar authentication enables taking the test from home.'],
      },
      {
        id: 'st-docs',
        stepNumber: 3,
        title: 'Document Submission',
        status: 'Not Started',
        shortExplanation: 'Submit age/address proof, Form 1 self-declaration, photo, and signature.',
        responsibleParty: 'Applicant',
        nextAction: 'Upload required documents',
        instructions: ['Applicants aged 40+ must also upload Form 1A signed by a registered medical practitioner.'],
      },
      {
        id: 'st-payment',
        stepNumber: 4,
        title: 'Fee Payment',
        status: 'Not Started',
        shortExplanation: 'Pay the Learner’s Licence application and knowledge test fee.',
        responsibleParty: 'Applicant',
        nextAction: 'Review indicative breakdown in Payments',
        instructions: ['Fee amounts depend on number of vehicle classes and state rules.'],
      },
      {
        id: 'st-test',
        stepNumber: 5,
        title: 'Road-Signs Knowledge Test',
        status: 'Not Started',
        shortExplanation: options?.isContactless
          ? `Online LL test from home (subject to ${stateLabel} faceless eligibility).`
          : `Appear for the knowledge test at ${rtoLabel}.`,
        responsibleParty: 'Applicant / Transport Authority',
        nextAction: 'Review road signs tutorial before taking the test',
        instructions: ['Questions cover traffic signs, right-of-way rules, and road safety fundamentals.'],
      },
      {
        id: 'st-approval',
        stepNumber: 6,
        title: 'Learner’s Licence Issued',
        status: 'Not Started',
        shortExplanation: 'Download your official Learner’s Licence (valid for 6 months).',
        responsibleParty: 'Licensing Authority',
        nextAction: 'Awaiting official update',
        instructions: ['You may apply for a permanent DL after holding this Learner’s Licence for 30 days.'],
      },
    ];
  }

  return [
    {
      id: 'st-service',
      stepNumber: 1,
      title: 'Service Selection',
      status: 'Completed',
      lastUpdated: 'Today',
      shortExplanation: 'Confirmed licence update/post-issue service.',
      responsibleParty: 'Applicant',
      nextAction: 'None',
      instructions: ['Keep your existing Driving Licence number ready.'],
    },
    {
      id: 'st-details',
      stepNumber: 2,
      title: 'Application Details',
      status: 'In Progress',
      shortExplanation: 'Verify existing DL records and supply updated service fields.',
      responsibleParty: 'Applicant',
      nextAction: 'Complete Guided Application Wizard',
      instructions: ['Ensure your address and contact details match supporting documents.'],
    },
    {
      id: 'st-docs',
      stepNumber: 3,
      title: 'Document Upload',
      status: 'Not Started',
      shortExplanation: 'Upload supporting proofs specific to your selected service.',
      responsibleParty: 'Applicant',
      nextAction: 'Add required scans in Document Centre',
      instructions: ['State RTOs may ask for physical originals only if selected for counter verification.'],
    },
    {
      id: 'st-payment',
      stepNumber: 4,
      title: 'Payment Confirmation',
      status: 'Not Started',
      shortExplanation: 'Pay applicable statutory update and smart card fees.',
      responsibleParty: 'Applicant',
      nextAction: 'Check fee summary in Payments',
      instructions: ['Retain your payment acknowledgement for reference.'],
    },
    {
      id: 'st-review',
      stepNumber: 5,
      title: 'RTO Verification & Approval',
      status: 'Not Started',
      shortExplanation: `${rtoLabel} reviews submitted details and approves the updated licence.`,
      responsibleParty: 'Licensing Authority',
      nextAction: 'Awaiting official update',
      instructions: ['Processing duration varies by RTO workload and whether additional checks are needed.'],
    },
    {
      id: 'st-dispatch',
      stepNumber: 6,
      title: 'Smart Card Dispatch',
      status: 'Not Started',
      shortExplanation: 'Updated licence card printed and dispatched to your recorded address.',
      responsibleParty: 'State Transport Department',
      nextAction: 'Not Started',
      instructions: ['Digital copy updates in DigiLocker / mParivahan after official approval.'],
    },
  ];
}

export const DEMO_APPLICATION_ID = 'app-demo-4812';

export const DEMO_USER_PROFILE: UserProfile = {
  fullName: 'Aarav Sharma (Sample)',
  email: 'sample.citizen@example.org',
  mobile: '98XXXXXX10',
  defaultStateCode: 'DL',
  defaultRtoCode: 'DL-03',
};

export const DEMO_APPLICATION: ApplicationRecord = {
  id: DEMO_APPLICATION_ID,
  referenceNumber: 'DE-DEMO-2026-4812',
  serviceId: 'new-dl',
  serviceName: 'Permanent Driving Licence',
  category: 'driving',
  stateCode: 'DL',
  stateName: 'Delhi (NCT)',
  rtoCode: 'DL-03',
  rtoName: 'Sheikh Sarai Zonal Office',
  status: 'Awaiting Test (Demo)',
  isDemo: true,
  currentWizardStep: 8,
  createdAt: '2026-12-18',
  updatedAt: '2026-12-22',
  formData: {
    fullName: DEMO_USER_PROFILE.fullName,
    dateOfBirth: '2001-05-14',
    gender: 'Prefer not to say',
    relationType: 'Parent / Guardian',
    relationName: 'R. Sharma (Sample)',
    mobile: DEMO_USER_PROFILE.mobile,
    email: DEMO_USER_PROFILE.email,
    bloodGroup: 'O+',
    qualification: 'Graduate',
    presentAddress: '14, Gulmohar Lane, South Delhi (Sample Address)',
    city: 'New Delhi',
    pincode: '110017',
    vehicleClasses: ['MCWG', 'LMV'],
    existingLicenceNumber: 'DL03-LL-2026-0094812',
    existingLicenceExpiry: '2027-04-20',
    changeReason: '',
    selfDeclarationAccepted: true,
    organDonorInterest: 'No',
  },
  stages: buildJourneyStages('driving', {
    isDemo: true,
    stateName: 'Delhi (NCT)',
    rtoName: 'Sheikh Sarai Zonal Office',
  }),
};

export const DEMO_APPLICATIONS: ApplicationRecord[] = [
  DEMO_APPLICATION,
  {
    id: 'app-demo-5204',
    referenceNumber: 'DE-DEMO-2026-5204',
    serviceId: 'address-change',
    serviceName: 'Change of Address on Driving Licence',
    category: 'address',
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    rtoCode: 'DL-01',
    rtoName: 'Mall Road Zonal Office',
    status: 'Action Required (Demo)',
    isDemo: true,
    currentWizardStep: 8,
    createdAt: '2026-12-10',
    updatedAt: '2026-12-20',
    formData: {
      ...DEMO_APPLICATION.formData,
      presentAddress: '8B, Model Town Enclave, North Delhi (Sample Address)',
      city: 'New Delhi',
      pincode: '110009',
      vehicleClasses: ['MCWG', 'LMV'],
      existingLicenceNumber: 'DL03-2023-0041298',
      existingLicenceExpiry: '2043-05-14',
      changeReason: 'Relocated within Delhi NCT (Sample)',
    },
    stages: buildJourneyStages('address', {
      stateName: 'Delhi (NCT)',
      rtoName: 'Mall Road Zonal Office',
    }).map((st, idx) =>
      idx < 2
        ? { ...st, status: 'Completed' as const, lastUpdated: idx === 0 ? '10 Dec 2026' : '11 Dec 2026' }
        : idx === 2
        ? {
            ...st,
            status: 'Action Required' as const,
            lastUpdated: '20 Dec 2026',
            nextAction: 'Re-upload a clear combined front & back PDF of your updated address proof.',
          }
        : st
    ),
  },
  {
    id: 'app-demo-6011',
    referenceNumber: 'DE-DRAFT-DEMO-6011',
    serviceId: 'dl-renewal',
    serviceName: 'Driving Licence Renewal',
    category: 'renewal',
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    rtoCode: 'DL-10',
    rtoName: 'Raja Garden Zonal Office',
    status: 'Draft',
    isDemo: true,
    currentWizardStep: 3,
    createdAt: '2026-12-15',
    updatedAt: '2026-12-21',
    formData: {
      ...DEMO_APPLICATION.formData,
      vehicleClasses: ['LMV'],
      existingLicenceNumber: 'DL10-2006-0019284',
      existingLicenceExpiry: '2027-01-30',
      changeReason: 'Upcoming expiry reminder (Sample Draft)',
      selfDeclarationAccepted: false,
    },
    stages: buildJourneyStages('renewal', {
      stateName: 'Delhi (NCT)',
      rtoName: 'Raja Garden Zonal Office',
      isContactless: true,
    }).map((st, idx) =>
      idx === 0
        ? { ...st, status: 'Completed' as const, lastUpdated: '15 Dec 2026' }
        : idx === 1
        ? { ...st, status: 'In Progress' as const, lastUpdated: '21 Dec 2026' }
        : st
    ),
  },
  {
    id: 'app-demo-3109',
    referenceNumber: 'DE-DEMO-2026-3109',
    serviceId: 'new-ll',
    serviceName: 'New Learner’s Licence',
    category: 'learners',
    stateCode: 'DL',
    stateName: 'Delhi (NCT)',
    rtoCode: 'DL-03',
    rtoName: 'Sheikh Sarai Zonal Office',
    status: 'Completed (Demo)',
    isDemo: true,
    currentWizardStep: 8,
    createdAt: '2026-10-02',
    updatedAt: '2026-10-16',
    formData: {
      ...DEMO_APPLICATION.formData,
      existingLicenceNumber: '',
      existingLicenceExpiry: '',
      vehicleClasses: ['MCWG', 'LMV'],
    },
    stages: buildJourneyStages('learners', {
      isDemo: true,
      stateName: 'Delhi (NCT)',
      rtoName: 'Sheikh Sarai Zonal Office',
      isContactless: true,
    }).map((st, idx) => ({
      ...st,
      status: 'Completed' as const,
      lastUpdated: ['02 Oct 2026', '03 Oct 2026', '05 Oct 2026', '06 Oct 2026', '12 Oct 2026', '16 Oct 2026'][idx] || '16 Oct 2026',
      nextAction: idx === 5 ? 'Eligible to apply for Permanent DL after 30 days (completed).' : 'Completed',
    })),
  },
];

export const DEMO_DOCUMENTS: DocumentItem[] = [
  {
    id: 'doc-demo-1',
    applicationId: DEMO_APPLICATION_ID,
    category: 'Identity & Age',
    title: 'Proof of Age',
    description: 'Passport, Birth Certificate, PAN card, or Class 10th certificate showing date of birth.',
    simpleDescription: 'One official paper that proves your age (like a passport or school certificate).',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Confirms you meet minimum statutory age rules for your vehicle class.',
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Accepted',
    fileName: 'sample_age_proof.pdf',
    fileSize: '312 KB',
    fileSizeBytes: 312 * 1024,
    fileType: 'application/pdf',
    uploadedAt: '19 Dec 2026',
    validationState: 'valid',
    reviewerNote: 'Sample demo state: Document passed local checks. Official verification occurs on Parivahan / Sarathi.',
    preparationTip: 'Ensure all four corners and the issuing authority stamp are clearly visible.',
  },
  {
    id: 'doc-demo-2',
    applicationId: DEMO_APPLICATION_ID,
    category: 'Address',
    title: 'Proof of Address',
    description: 'Aadhaar card, Passport, Voter ID, or accepted utility bill matching your selected RTO jurisdiction.',
    simpleDescription: 'A document showing your current home address.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Confirms which State and RTO office covers your residential address.',
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Under Review',
    fileName: 'sample_address_front_back.jpg',
    fileSize: '428 KB',
    fileSizeBytes: 428 * 1024,
    fileType: 'image/jpeg',
    uploadedAt: '19 Dec 2026',
    validationState: 'pending_review',
    reviewerNote: 'Sample demo state: Queued for routine verification at Sheikh Sarai RTO.',
    preparationTip: 'Combine front and back sides on a single page if uploading as a PDF.',
  },
  {
    id: 'doc-demo-3',
    applicationId: DEMO_APPLICATION_ID,
    category: 'Biometrics & Visuals',
    title: 'Passport-size Photograph',
    description: 'Recent front-facing colour photograph against a plain light background.',
    simpleDescription: 'A clear, recent photo of your face on a plain light background.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Printed onto your driving licence smart card and checked during identity verification.',
    acceptedFormats: ['JPG', 'JPEG'],
    maxSizeLabel: '20 KB – 50 KB (typical Sarathi spec)',
    minSizeBytes: 10 * 1024,
    maxSizeBytes: 50 * 1024,
    status: 'Action Required',
    fileName: 'sample_portrait_shadow.jpg',
    fileSize: '184 KB',
    fileSizeBytes: 184 * 1024,
    fileType: 'image/jpeg',
    uploadedAt: '19 Dec 2026',
    validationState: 'invalid',
    validationIssues: ['File size (184 KB) exceeds the typical Sarathi photo limit (50 KB).'],
    reviewerNote: 'Sample demo feedback: File size exceeds typical portal limit. Try uploading a clearer compressed copy.',
    preparationTip: 'Avoid sunglasses, hats, or heavy background shadows. Face straight at the camera.',
  },
  {
    id: 'doc-demo-4',
    applicationId: DEMO_APPLICATION_ID,
    category: 'Biometrics & Visuals',
    title: 'Scanned Signature',
    description: 'Black or dark blue ink signature on plain white unruled paper.',
    simpleDescription: 'Sign on plain white paper and upload a clear photo or scan.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Printed on your driving licence smart card alongside your photograph.',
    acceptedFormats: ['JPG', 'JPEG'],
    maxSizeLabel: '10 KB – 20 KB (typical Sarathi spec)',
    minSizeBytes: 5 * 1024,
    maxSizeBytes: 25 * 1024,
    status: 'Uploaded',
    fileName: 'sample_signature.jpg',
    fileSize: '16 KB',
    fileSizeBytes: 16 * 1024,
    fileType: 'image/jpeg',
    uploadedAt: '19 Dec 2026',
    validationState: 'valid',
    reviewerNote: 'Passed DriveEase local format & size checks — official verification happens on Parivahan.',
    preparationTip: 'Crop tightly around the signature without cutting off any strokes.',
  },
  {
    id: 'doc-demo-5',
    applicationId: DEMO_APPLICATION_ID,
    category: 'Medical Declaration',
    title: 'Form 1 Self-Declaration (or Form 1A)',
    description: 'Self-declaration of physical fitness. Form 1A signed by a doctor is required for age 40+ or commercial licences.',
    simpleDescription: 'A short health declaration confirming you are fit to drive safely.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Confirms physical fitness under Motor Vehicles rules (doctor-signed Form 1A if 40+).',
    acceptedFormats: ['PDF', 'JPG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Not Uploaded',
    validationState: 'missing',
    preparationTip: 'Download the latest official Form 1 / 1A template from Parivahan before uploading.',
  },
  {
    id: 'doc-demo-6',
    applicationId: 'app-demo-5204',
    category: 'Address',
    title: 'Updated Address Proof (North Delhi)',
    description: 'Aadhaar card, Passport, Voter ID, or registered rental agreement showing your new address.',
    simpleDescription: 'A clear copy showing your new home address.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Verifies your new residential address under the Mall Road (DL-01) RTO.',
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Action Required',
    fileName: 'sample_new_address_blurry.jpg',
    fileSize: '612 KB',
    fileSizeBytes: 612 * 1024,
    fileType: 'image/jpeg',
    uploadedAt: '14 Dec 2026',
    validationState: 'invalid',
    validationIssues: ['File size (612 KB) exceeds the 500 KB limit. Re-upload both sides in one compressed PDF.'],
    reviewerNote: 'Sample demo feedback: Address line appears slightly cropped and file exceeds 500 KB. Re-upload both sides in one PDF.',
    preparationTip: 'Keep all four corners inside frame and scan at 150 DPI.',
  },
  {
    id: 'doc-demo-7',
    applicationId: 'app-demo-5204',
    category: 'Existing Licence',
    title: 'Existing Driving Licence Copy',
    description: 'Front and back scan of your current valid Driving Licence card.',
    simpleDescription: 'A clear photo of both sides of your current licence.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Matches your existing driving licence record before updating your address.',
    acceptedFormats: ['PDF', 'JPG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Uploaded',
    fileName: 'sample_existing_dl_card.pdf',
    fileSize: '214 KB',
    fileSizeBytes: 214 * 1024,
    fileType: 'application/pdf',
    uploadedAt: '11 Dec 2026',
    validationState: 'valid',
    reviewerNote: 'Sample demo record: Passed local file checks for change-of-address review.',
    preparationTip: 'Ensure the DL number and expiry date are legible.',
  },
  {
    id: 'doc-demo-8',
    applicationId: 'app-demo-3109',
    category: 'Identity & Age',
    title: 'Learner’s Licence Age & Address Proof',
    description: 'Verified passport / Aadhaar document submitted with your completed Learner’s Licence.',
    simpleDescription: 'Document used for your completed Learner’s Licence.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Verified identity, age, and residential address for the Learner’s Licence.',
    acceptedFormats: ['PDF', 'JPG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Accepted',
    fileName: 'sample_ll_id_proof.pdf',
    fileSize: '295 KB',
    fileSizeBytes: 295 * 1024,
    fileType: 'application/pdf',
    uploadedAt: '05 Oct 2026',
    validationState: 'valid',
    reviewerNote: 'Sample demo record: Accepted for completed Learner’s Licence application.',
    preparationTip: 'Keep a backup copy for your permanent driving test visit.',
  },
  {
    id: 'doc-demo-9',
    applicationId: 'app-demo-6011',
    category: 'Medical Declaration',
    title: 'Form 1A Medical Certificate (Draft)',
    description: 'Required when renewing a licence for applicants aged 40+ or commercial licence classes.',
    simpleDescription: 'Doctor-signed fitness form needed for renewal if you are 40 or older.',
    required: true,
    isPrototypeRule: true,
    requirementReason: 'Required for licence renewal when aged 40+ or holding commercial classes.',
    acceptedFormats: ['PDF', 'JPG'],
    maxSizeLabel: '500 KB max (prototype limit)',
    maxSizeBytes: 500 * 1024,
    status: 'Not Uploaded',
    validationState: 'missing',
    preparationTip: 'Get Form 1A signed by a registered medical practitioner before uploading.',
  },
];

export const DEFAULT_USER_DOCUMENT_TEMPLATE: Omit<DocumentItem, 'applicationId'>[] = [
  {
    id: 'tpl-age',
    category: 'Identity & Age',
    title: 'Proof of Age',
    description: 'Passport, Birth Certificate, PAN card, or School Certificate showing your date of birth.',
    simpleDescription: 'One official paper that proves your age.',
    required: true,
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (varies by state)',
    status: 'Not Uploaded',
    preparationTip: 'Keep text sharp and ensure the full document border is inside the frame.',
  },
  {
    id: 'tpl-address',
    category: 'Address',
    title: 'Proof of Address',
    description: 'Aadhaar, Passport, Voter ID, or accepted utility/rental document matching your RTO area.',
    simpleDescription: 'A document that shows your current home address.',
    required: true,
    acceptedFormats: ['PDF', 'JPG', 'PNG'],
    maxSizeLabel: '500 KB max (varies by state)',
    status: 'Not Uploaded',
    preparationTip: 'If your address spans two sides, combine them clearly into a single PDF.',
  },
  {
    id: 'tpl-photo',
    category: 'Biometrics & Visuals',
    title: 'Passport-size Photograph',
    description: 'Recent front-facing photo against a light neutral background.',
    simpleDescription: 'A recent clear photo of your face on a plain light background.',
    required: true,
    acceptedFormats: ['JPG', 'JPEG'],
    maxSizeLabel: '20 KB – 50 KB (typical Sarathi spec)',
    status: 'Not Uploaded',
    preparationTip: 'Use natural lighting from the front to avoid shadows on your face.',
  },
  {
    id: 'tpl-sig',
    category: 'Biometrics & Visuals',
    title: 'Scanned Signature',
    description: 'Signature made with dark blue or black ink on plain white paper.',
    simpleDescription: 'Sign on plain white paper and upload a clear photo.',
    required: true,
    acceptedFormats: ['JPG', 'JPEG'],
    maxSizeLabel: '10 KB – 20 KB (typical Sarathi spec)',
    status: 'Not Uploaded',
    preparationTip: 'Avoid ruled notebook paper and keep the image clean and level.',
  },
  {
    id: 'tpl-form1',
    category: 'Medical Declaration',
    title: 'Form 1 / Form 1A Medical Declaration',
    description: 'Self-declaration of fitness (or registered doctor certificate Form 1A for age 40+ / transport class).',
    simpleDescription: 'A short health declaration confirming you are fit to drive.',
    required: true,
    acceptedFormats: ['PDF', 'JPG'],
    maxSizeLabel: '500 KB max',
    status: 'Not Uploaded',
    preparationTip: 'Confirm whether your age or vehicle class requires a doctor’s signature on Form 1A.',
  },
];

export const DEMO_PAYMENTS: PaymentRecord[] = [
  {
    id: 'pay-demo-1',
    applicationId: DEMO_APPLICATION_ID,
    referenceNumber: 'DEMO-RCPT-88341',
    status: 'Successful',
    date: '19 Dec 2026',
    method: 'UPI (Demo Simulation)',
    totalAmount: 1000,
    isDemo: true,
    note: 'Demonstration receipt only — no real money was charged or sent to any government treasury.',
    items: [
      { id: 'f1', label: 'Driving Test Fee (MCWG + LMV)', statutoryRef: 'CMVR Rule 32 (Indicative)', amount: 600 },
      { id: 'f2', label: 'Issue of Driving Licence (Form 7)', statutoryRef: 'CMVR Rule 32 (Indicative)', amount: 200 },
      { id: 'f3', label: 'Smart Card / Service Charge', statutoryRef: 'State-specific indicative', amount: 200 },
    ],
  },
  {
    id: 'pay-demo-2',
    applicationId: DEMO_APPLICATION_ID,
    referenceNumber: 'DEMO-RCPT-77104',
    status: 'Failed',
    date: '18 Dec 2026',
    method: 'Net Banking (Demo Simulation)',
    totalAmount: 1000,
    isDemo: true,
    note: 'Sample failed transaction shown to demonstrate recovery guidance. Never pay twice without verifying status first.',
    items: [
      { id: 'f4', label: 'Attempted Combined Driving Licence Fee', statutoryRef: 'CMVR Rule 32 (Indicative)', amount: 1000 },
    ],
  },
  {
    id: 'pay-demo-3',
    applicationId: 'app-demo-5204',
    referenceNumber: 'DEMO-RCPT-90218',
    status: 'Pending',
    date: '20 Dec 2026',
    method: 'Debit Card (Demo Simulation)',
    totalAmount: 400,
    isDemo: true,
    note: 'Sample pending settlement — check bank confirmation before attempting a retry.',
    items: [
      { id: 'f5', label: 'Change of Address Statutory Fee', statutoryRef: 'CMVR Rule 32 (Indicative)', amount: 200 },
      { id: 'f6', label: 'Smart Card Reprint Charge', statutoryRef: 'State-specific indicative', amount: 200 },
    ],
  },
  {
    id: 'pay-demo-4',
    applicationId: 'app-demo-3109',
    referenceNumber: 'DEMO-RCPT-61209',
    status: 'Successful',
    date: '06 Oct 2026',
    method: 'UPI (Demo Simulation)',
    totalAmount: 350,
    isDemo: true,
    note: 'Sample completed Learner’s Licence fee receipt (MCWG + LMV) — demonstration record only.',
    items: [
      { id: 'f7', label: 'Learner’s Licence Fee (MCWG + LMV)', statutoryRef: 'CMVR Rule 32 (Indicative)', amount: 300 },
      { id: 'f8', label: 'Knowledge Test Fee', statutoryRef: 'State-specific indicative', amount: 50 },
    ],
  },
];

export const DEMO_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: 'apt-demo-1',
    applicationId: DEMO_APPLICATION_ID,
    purpose: 'Practical Driving Skill Test (MCWG + LMV)',
    rtoCode: 'DL-03',
    rtoName: 'Sheikh Sarai Zonal Office',
    date: '2026-12-29',
    timeSlot: '10:30 AM – 11:30 AM',
    status: 'Confirmed',
    bookingRef: 'DEMO-SLOT-4092',
    isDemo: true,
    checklist: [
      'Printed application acknowledgement and fee receipt',
      'Original valid Learner’s Licence and photo ID proof',
      'Road-worthy test vehicle with valid RC, Insurance, and PUC',
      'L-plate displayed clearly on front and rear of the vehicle',
      'Arrive 20–30 minutes before your assigned slot',
    ],
  },
  {
    id: 'apt-demo-2',
    applicationId: 'app-demo-3109',
    purpose: 'Learner’s Licence Knowledge Test & Biometrics',
    rtoCode: 'DL-03',
    rtoName: 'Sheikh Sarai Zonal Office',
    date: '2026-10-12',
    timeSlot: '09:30 AM – 10:30 AM',
    status: 'Completed',
    bookingRef: 'DEMO-SLOT-2841',
    isDemo: true,
    checklist: [
      'Completed Aadhaar e-KYC identity verification',
      'Reviewed mandatory road signs and safety signals',
      'Passed sample knowledge test (simulated record)',
    ],
  },
];

export const DEMO_AVAILABLE_SLOTS = [
  { date: '2026-12-29', dayLabel: 'Tue, 29 Dec', slots: ['09:00 AM – 10:00 AM', '10:30 AM – 11:30 AM', '01:00 PM – 02:00 PM'] },
  { date: '2026-12-30', dayLabel: 'Wed, 30 Dec', slots: ['09:00 AM – 10:00 AM', '11:30 AM – 12:30 PM'] },
  { date: '2027-01-02', dayLabel: 'Sat, 02 Jan', slots: ['09:30 AM – 10:30 AM', '11:00 AM – 12:00 PM', '12:30 PM – 01:30 PM'] },
  { date: '2027-01-04', dayLabel: 'Mon, 04 Jan', slots: ['08:30 AM – 09:30 AM', '10:00 AM – 11:00 AM'] },
];

export const FAQS: FaqItem[] = [
  {
    id: 'faq-1',
    category: 'applications',
    question: 'Does DriveEase change any official driving licence rules or fees?',
    answer:
      'No. DriveEase is a citizen-first UX redesign prototype focused on clarity, calm navigation, and better guidance. Official eligibility rules, statutory fees, required documents, and approvals remain strictly governed by the Motor Vehicles Act and your State Transport Department (Parivahan / Sarathi).',
    simpleAnswer:
      'No. All rules and fees stay the same — DriveEase only makes the steps easier to understand and follow.',
  },
  {
    id: 'faq-2',
    category: 'applications',
    question: 'When can I apply for a Permanent Driving Licence after getting a Learner’s Licence?',
    answer:
      'Under standard Central Motor Vehicles Rules, you must hold a valid Learner’s Licence for at least 30 days before appearing for a permanent driving test, and apply before its 6-month (180-day) validity expires.',
    simpleAnswer:
      'Wait at least 30 days after receiving your Learner’s Licence, and apply before it expires (6 months).',
  },
  {
    id: 'faq-3',
    category: 'applications',
    question: 'Why do some steps look different across states?',
    answer:
      'While the Motor Vehicles Act sets the national framework, each State Transport Department configures Aadhaar contactless eligibility, automated test tracks, smart card charges, and document scrutiny rules differently.',
    simpleAnswer:
      'Every state sets its own rules for online steps, test tracks, and small card charges.',
  },
  {
    id: 'faq-4',
    category: 'documents',
    question: 'Why was my photograph or signature flagged for re-upload?',
    answer:
      'Official portals strictly enforce pixel dimensions, plain light backgrounds, clear dark ink signatures, and low file sizes (often 10–20 KB for signatures and 20–50 KB for photos). Shadows, blurry scans, or oversized files are common reasons for re-upload requests.',
    simpleAnswer:
      'Photos need a bright plain background and small file size. Signatures should be dark ink on plain white paper.',
  },
  {
    id: 'faq-5',
    category: 'documents',
    question: 'Who needs to upload Form 1A (Medical Certificate)?',
    answer:
      'Form 1A signed by a registered medical practitioner is generally mandatory for applicants aged 40 years or above and for transport/commercial driving licence categories. Younger non-transport applicants typically submit the Form 1 self-declaration.',
    simpleAnswer:
      'If you are 40 or older (or applying for a commercial licence), a doctor must sign Form 1A.',
  },
  {
    id: 'faq-6',
    category: 'payments',
    question: 'My online payment was deducted, but the status still shows Pending. What should I do?',
    answer:
      'Avoid paying again immediately. On the official Parivahan portal, use the Fee Payment Verification utility with your application number and transaction reference. Pending settlements typically reconcile automatically or refund to source within bank turnaround timelines.',
    simpleAnswer:
      'Do not pay twice right away. Wait and check the official payment verification option first.',
  },
  {
    id: 'faq-7',
    category: 'payments',
    question: 'Are payments in this DriveEase workspace real transactions?',
    answer:
      'No. This application is an interactive UX prototype and demonstration workspace. Any sample receipts or fee breakdowns shown here are for exploration and never charge your card, UPI, or bank account.',
    simpleAnswer:
      'No real money is charged here — payments shown in this demo are just examples.',
  },
  {
    id: 'faq-8',
    category: 'appointments',
    question: 'What should I bring to my practical driving test at the RTO?',
    answer:
      'Bring your printed application acknowledgement, fee payment receipt, original Learner’s Licence, original ID proof, and a road-worthy test vehicle (with RC, valid insurance, PUC, and L-plate displayed) unless your RTO provides a test vehicle.',
    simpleAnswer:
      'Bring your printed receipt, original Learner’s Licence, ID proof, and a car/bike with valid papers and an L-plate.',
  },
  {
    id: 'faq-9',
    category: 'tracking',
    question: 'How accurate is the My Licence Journey timeline?',
    answer:
      'The timeline adapts visually to the typical stages for your selected service and state/RTO to help you see what comes next. It is a clearer companion guide and does not replace official status records published on Parivahan Sarathi.',
    simpleAnswer:
      'It clearly explains each step ahead, though official status updates always come from Parivahan.',
  },
  {
    id: 'faq-10',
    category: 'tracking',
    question: 'How do I explore the app without entering real personal details?',
    answer:
      'Toggle the Demo Workspace option from the Home page, sidebar, or Settings. It populates a clearly labelled sample application complete with documents, receipt, appointment, and interactive journey timeline.',
    simpleAnswer:
      'Turn on Demo Workspace to safely click through a realistic sample application without typing your own data.',
  },
];

export const TOUR_STEPS: TourStep[] = [
  {
    id: 'step-home',
    targetId: 'tour-home',
    page: 'home',
    title: 'Your journey starts here',
    description:
      'Find the driving licence service you need, explore available options and access your important tasks from one place.',
    iconName: 'home',
    placement: 'bottom',
  },
  {
    id: 'step-services',
    targetId: 'tour-services',
    page: 'services',
    title: 'Find the right service',
    description:
      "Explore Learner's Licence, Driving Licence and other available services with clear descriptions and guidance.",
    iconName: 'compass',
    placement: 'bottom',
  },
  {
    id: 'step-apply',
    targetId: 'tour-apply',
    page: 'apply',
    title: 'Apply step by step',
    description:
      'Follow a structured application process with clear instructions, progress indicators and field-level guidance.',
    iconName: 'file-text',
    placement: 'bottom',
  },
  {
    id: 'step-documents',
    targetId: 'tour-documents',
    page: 'documents',
    title: 'Keep your documents organised',
    description:
      'Understand the required documents, check file formats and view document upload and verification feedback.',
    iconName: 'folder',
    placement: 'bottom',
  },
  {
    id: 'step-payments',
    targetId: 'tour-payments',
    page: 'payments',
    title: 'Manage important steps',
    description:
      'Access applicable payment and appointment information, confirmations and receipts in one organised workspace.',
    iconName: 'credit-card',
    placement: 'bottom',
  },
  {
    id: 'step-journey',
    targetId: 'tour-journey',
    page: 'journey',
    title: 'Track your progress',
    description:
      'See your application journey through a visual timeline, understand completed stages and identify what needs your attention next.',
    iconName: 'route',
    placement: 'bottom',
  },
  {
    id: 'step-help',
    targetId: 'tour-help',
    page: 'help',
    title: "We're here to guide you",
    description:
      'Find answers, understand confusing steps and access contextual guidance whenever you need help.',
    iconName: 'help-circle',
    placement: 'bottom',
  },
];
