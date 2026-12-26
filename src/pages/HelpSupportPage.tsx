import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckCircle2,
  ChevronDown,
  Compass,
  HelpCircle,
  Search,
  XCircle,
} from 'lucide-react';
import { ASSET_PATHS, FAQS, ROAD_SIGN_QUIZ } from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { FaqItem } from '../types/driveease';
import { SafeImage } from '../components/ui/SafeImage';

const FAQ_CATEGORIES: { id: 'all' | FaqItem['category']; label: string }[] = [
  { id: 'all', label: 'All Topics' },
  { id: 'applications', label: 'Applications' },
  { id: 'documents', label: 'Documents' },
  { id: 'payments', label: 'Payments' },
  { id: 'appointments', label: 'Appointments' },
  { id: 'tracking', label: 'Tracking' },
];

function RoadSignGraphic({ signKey }: { signKey: 'stop' | 'no-uturn' | 'pedestrian' | 'school' }) {
  if (signKey === 'stop') {
    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24" aria-label="Stop traffic sign">
        <polygon points="30,8 70,8 92,30 92,70 70,92 30,92 8,70 8,30" fill="#9c4332" stroke="#F6F1E6" strokeWidth="4" />
        <text x="50" y="57" textAnchor="middle" fill="#F6F1E6" fontSize="20" fontWeight="700" fontFamily="DM Sans, sans-serif">
          STOP
        </text>
      </svg>
    );
  }
  if (signKey === 'no-uturn') {
    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24" aria-label="No U-turn traffic sign">
        <circle cx="50" cy="50" r="42" fill="#FBF8F1" stroke="#9c4332" strokeWidth="9" />
        <path d="M36 72V44a14 14 0 0 1 28 0v18" fill="none" stroke="#3B2A20" strokeWidth="7" strokeLinecap="round" />
        <polygon points="56,56 72,56 64,69" fill="#3B2A20" />
        <line x1="22" y1="22" x2="78" y2="78" stroke="#9c4332" strokeWidth="8" strokeLinecap="round" />
      </svg>
    );
  }
  if (signKey === 'pedestrian') {
    return (
      <svg viewBox="0 0 100 100" className="h-24 w-24" aria-label="Pedestrian crossing ahead warning sign">
        <polygon points="50,10 92,86 8,86" fill="#FBF8F1" stroke="#9c4332" strokeWidth="8" strokeLinejoin="round" />
        <circle cx="50" cy="40" r="6" fill="#3B2A20" />
        <path d="M50 47v14m0-12-9 9m9-9 9 8m-9 4-7 13m7-13 7 13" stroke="#3B2A20" strokeWidth="4.5" strokeLinecap="round" fill="none" />
        <path d="M26 80h48" stroke="#3B2A20" strokeWidth="3.5" strokeDasharray="7 5" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 100 100" className="h-24 w-24" aria-label="School zone ahead warning sign">
      <polygon points="50,10 92,86 8,86" fill="#FBF8F1" stroke="#9c4332" strokeWidth="8" strokeLinejoin="round" />
      <circle cx="43" cy="43" r="5" fill="#3B2A20" />
      <circle cx="59" cy="48" r="4" fill="#3B2A20" />
      <path d="M43 49v16m0 0-6 11m6-11 6 11m-6-13 8-4" stroke="#3B2A20" strokeWidth="4" strokeLinecap="round" />
      <path d="M59 53v13m0 0-5 9m5-9 5 9" stroke="#3B2A20" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  );
}

export function HelpSupportPage() {
  const { simpleMode, replayTour, setDemoMode, isDemoMode } = useApp();
  const [category, setCategory] = useState<'all' | FaqItem['category']>('all');
  const [query, setQuery] = useState('');
  const [openId, setOpenId] = useState<string | null>(FAQS[0].id);

  // Interactive Road Sign Practice Quiz
  const [quizIdx, setQuizIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const currentQuiz = ROAD_SIGN_QUIZ[quizIdx];

  const filteredFaqs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((item) => {
      const catMatch = category === 'all' || item.category === category;
      const qMatch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [category, query]);

  return (
    <div id="tour-help" className="space-y-8">
      {/* Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 overflow-hidden shadow-warm-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            Help &amp; Support
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed max-w-xl">
            Plain-language FAQs, an interactive road-signs refresher for Learner&apos;s Licence tests, and a one-click replay of the guided tour.
          </p>
          <button
            onClick={replayTour}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap shadow-warm-sm"
          >
            <Compass className="h-4 w-4" aria-hidden="true" />
            <span>Take a guided tour again</span>
          </button>
        </div>
        <div className="hidden lg:block lg:col-span-5 h-full min-h-[220px] bg-beige">
          <SafeImage
            src={ASSET_PATHS.roadSigns}
            alt="3D illustration of road safety traffic signs and driving handbook"
            fallbackTitle="Help & Support"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Interactive Road Signs Practice Simulator */}
      <section className="rounded-[24px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-beige-deep/70">
          <div>
            <h2 className="font-display text-2xl font-semibold text-espresso">
              Road signs quick practice
            </h2>
            <p className="text-sm text-espresso-muted mt-0.5">
              A short interactive refresher to prepare for your Learner&apos;s Licence knowledge test.
            </p>
          </div>
          <span className="text-xs font-medium text-espresso-soft tabular-nums">
            Sign {quizIdx + 1} of {ROAD_SIGN_QUIZ.length}
          </span>
        </div>

        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuiz.id}
            initial={{ opacity: 0, x: 10 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -10 }}
            transition={{ duration: 0.2 }}
            className="mt-6 grid grid-cols-1 md:grid-cols-12 gap-6 items-center"
          >
            <div className="md:col-span-4 flex flex-col items-center justify-center rounded-2xl bg-beige/65 border border-latte/45 p-6">
              <RoadSignGraphic signKey={currentQuiz.signKey} />
            </div>

            <div className="md:col-span-8 space-y-4">
              <p className="text-base font-semibold text-espresso leading-snug">
                {currentQuiz.question}
              </p>

              <div className="space-y-2.5">
                {currentQuiz.options.map((opt, idx) => {
                  const answered = selectedOption !== null;
                  const chosen = selectedOption === idx;
                  const isCorrect = idx === currentQuiz.correctIndex;

                  let style = 'bg-cream border-beige-deep text-espresso hover:border-latte hover:bg-beige/40';
                  if (answered && isCorrect) {
                    style = 'bg-[#eef2ec] border-[#4a6b48] text-[#2e4d2c]';
                  } else if (answered && chosen && !isCorrect) {
                    style = 'bg-[#f8e8e4] border-[#9c4332] text-[#7c3022]';
                  }

                  return (
                    <button
                      type="button"
                      key={opt}
                      onClick={() => setSelectedOption(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 transition-colors ${style}`}
                    >
                      <span>{opt}</span>
                      {answered && isCorrect && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {answered && chosen && !isCorrect && <XCircle className="h-4 w-4 shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {selectedOption !== null && (
                <div className="rounded-xl bg-beige/55 px-4 py-3 text-xs sm:text-sm text-espresso-muted flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <span>{currentQuiz.explanation}</span>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedOption(null);
                      setQuizIdx((prev) => (prev + 1) % ROAD_SIGN_QUIZ.length);
                    }}
                    className="px-4 py-2 rounded-lg bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark whitespace-nowrap shrink-0 self-start sm:self-center"
                  >
                    Next Sign
                  </button>
                </div>
              )}
            </div>
          </motion.div>
        </AnimatePresence>
      </section>

      {/* Search & Categories */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {FAQ_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id)}
              className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-coffee text-cream-light'
                  : 'bg-cream-light text-espresso-muted border border-beige-deep/70 hover:bg-beige/60 hover:text-espresso'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <label className="relative w-full md:w-64 shrink-0">
          <span className="sr-only">Search FAQs</span>
          <Search className="h-4 w-4 text-espresso-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search help articles..."
            className="w-full rounded-xl bg-cream-light border border-latte/70 pl-10 pr-4 py-2.5 text-sm text-espresso placeholder:text-espresso-soft/80 focus:outline-coffee"
          />
        </label>
      </div>

      {/* FAQ Accordion */}
      <div className="rounded-[22px] bg-cream-light border border-beige-deep/85 overflow-hidden shadow-warm-sm divide-y divide-beige-deep/70">
        {filteredFaqs.length === 0 ? (
          <div className="p-10 text-center">
            <HelpCircle className="h-8 w-8 text-coffee mx-auto mb-3 opacity-75" aria-hidden="true" />
            <p className="font-display text-xl text-espresso">No matching questions</p>
            <p className="mt-1.5 text-sm text-espresso-muted">Try a simpler keyword or browse All Topics.</p>
          </div>
        ) : (
          filteredFaqs.map((faq) => {
            const expanded = openId === faq.id;
            return (
              <div key={faq.id}>
                <button
                  type="button"
                  aria-expanded={expanded}
                  onClick={() => setOpenId(expanded ? null : faq.id)}
                  className="w-full px-6 py-5 flex items-center justify-between gap-4 text-left hover:bg-cream/60 transition-colors"
                >
                  <div>
                    <h2 className="text-sm sm:text-base font-semibold text-espresso leading-snug">
                      {faq.question}
                    </h2>
                    <p className="text-xs text-espresso-soft mt-1 capitalize">{faq.category}</p>
                  </div>
                  <ChevronDown
                    className={`h-5 w-5 text-espresso-soft shrink-0 transition-transform duration-200 ${
                      expanded ? 'rotate-180 text-coffee' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
                <AnimatePresence initial={false}>
                  {expanded && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="px-6 pb-5 text-sm text-espresso-muted leading-relaxed">
                        {simpleMode ? faq.simpleAnswer : faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })
        )}
      </div>

      {/* Troubleshooting & Official Guidance */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-[20px] bg-beige/60 border border-beige-deep/80 p-6 sm:p-7 space-y-2.5">
          <h2 className="font-display text-xl font-semibold text-espresso">Troubleshooting tips</h2>
          <ul className="space-y-2 text-sm text-espresso-muted leading-relaxed">
            <li>• If an upload fails, compress scans under 500 KB and use plain filenames without special characters.</li>
            <li>• If a payment stays pending after bank debit, verify status before paying a second time.</li>
            <li>• Check your Learner’s Licence expiry window before booking a permanent test slot.</li>
          </ul>
        </div>

        <div className="rounded-[20px] bg-beige/60 border border-beige-deep/80 p-6 sm:p-7 space-y-3">
          <h2 className="font-display text-xl font-semibold text-espresso">Want to practise safely?</h2>
          <p className="text-sm text-espresso-muted leading-relaxed">
            Explore the Demo Workspace to click through a realistic sample application, documents, receipts, and journey timeline without submitting any personal data.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              onClick={() => setDemoMode(!isDemoMode)}
              className="px-4 py-2 rounded-xl border border-latte bg-cream-light text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
            >
              {isDemoMode ? 'Exit Demo Workspace' : 'Open Demo Workspace'}
            </button>
            <button
              onClick={replayTour}
              className="px-4 py-2 rounded-xl text-xs sm:text-sm font-medium text-coffee hover:underline"
            >
              Replay Tour
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
