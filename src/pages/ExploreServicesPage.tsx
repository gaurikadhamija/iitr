import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  BookOpen,
  Car,
  Check,
  ClipboardCheck,
  Copy,
  Globe,
  Info,
  MapPin,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ASSET_PATHS,
  LICENCE_SERVICES,
  SERVICE_CATEGORY_LABELS,
  STATES_AND_RTOS,
} from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { LicenceService, ServiceCategory } from '../types/driveease';
import { SafeImage } from '../components/ui/SafeImage';
import { TiltCard } from '../components/ui/TiltCard';

const SERVICE_ICONS: Record<string, typeof Car> = {
  book: BookOpen,
  car: Car,
  refresh: RefreshCw,
  copy: Copy,
  'map-pin': MapPin,
  globe: Globe,
};

const SERVICE_VISUALS: Record<ServiceCategory, string> = {
  learners: ASSET_PATHS.roadSigns,
  driving: ASSET_PATHS.roadTest,
  renewal: ASSET_PATHS.dlCard,
  duplicate: ASSET_PATHS.docScan,
  address: ASSET_PATHS.roadmap,
  other: ASSET_PATHS.calendar,
};

const CATEGORIES: (ServiceCategory | 'all')[] = [
  'all',
  'learners',
  'driving',
  'renewal',
  'duplicate',
  'address',
  'other',
];

export function ExploreServicesPage() {
  const {
    navigate,
    simpleMode,
    selectedCategoryFilter,
    setSelectedCategoryFilter,
    selectedStateCode,
    selectedRtoCode,
    setStateAndRto,
    t,
  } = useApp();

  const [query, setQuery] = useState('');
  const [detailService, setDetailService] = useState<LicenceService | null>(null);

  const activeState = STATES_AND_RTOS.find((s) => s.code === selectedStateCode) || STATES_AND_RTOS[0];

  const filteredServices = useMemo(() => {
    const q = query.trim().toLowerCase();
    return LICENCE_SERVICES.filter((svc) => {
      const catMatch = selectedCategoryFilter === 'all' || svc.category === selectedCategoryFilter;
      const qMatch =
        !q ||
        svc.name.toLowerCase().includes(q) ||
        svc.summary.toLowerCase().includes(q) ||
        svc.intendedFor.toLowerCase().includes(q);
      return catMatch && qMatch;
    });
  }, [query, selectedCategoryFilter]);

  return (
    <div id="tour-services" className="space-y-8">
      {/* Header Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 overflow-hidden shadow-warm-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-4">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso leading-tight">
            {t('services.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed max-w-xl">
            {simpleMode ? t('services.subtitleSimple') : t('services.subtitle')}
          </p>
          <div className="flex flex-wrap sm:flex-nowrap items-end gap-3 pt-1">
            <label className="flex flex-col gap-1.5 text-xs font-medium text-espresso-muted min-w-[155px]">
              <span>{t('services.stateLabel')}</span>
              <select
                value={selectedStateCode}
                onChange={(e) => setStateAndRto(e.target.value)}
                className="rounded-xl bg-cream border border-latte/75 px-3.5 py-2.5 text-sm text-espresso focus:outline-coffee"
              >
                {STATES_AND_RTOS.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5 text-xs font-medium text-espresso-muted min-w-[180px]">
              <span>{t('services.rtoLabel')}</span>
              <select
                value={selectedRtoCode}
                onChange={(e) => setStateAndRto(selectedStateCode, e.target.value)}
                className="rounded-xl bg-cream border border-latte/75 px-3.5 py-2.5 text-sm text-espresso focus:outline-coffee"
              >
                {activeState.rtos.map((r) => (
                  <option key={r.code} value={r.code}>
                    {r.code} · {r.city}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => navigate('service-finder')}
              className="inline-flex items-center gap-2 rounded-xl bg-coffee px-4 py-2 text-xs sm:text-sm font-medium text-cream-light hover:bg-coffee-dark transition-colors shadow-warm-sm"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t('finder.homeCardCta')}</span>
            </button>
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 h-full min-h-[240px] bg-beige relative">
          <SafeImage
            src={ASSET_PATHS.roadSigns}
            alt="3D illustration of traffic safety signs and rulebook"
            fallbackTitle="Explore Services"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {/* Animated State-specific note */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeState.code}
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -4 }}
          transition={{ duration: 0.2 }}
          className="rounded-2xl bg-beige/70 border border-latte/50 p-4 sm:p-5 flex items-start gap-3"
        >
          <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
          <div className="text-xs sm:text-sm text-espresso leading-relaxed">
            <span className="font-semibold">{activeState.name} note: </span>
            <span className="text-espresso-muted">
              {activeState.contactlessAadhaarNote} {activeState.stateSpecificNotice}
            </span>
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Search & Category Filter Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {CATEGORIES.map((cat) => {
            const active = selectedCategoryFilter === cat;
            return (
              <button
                key={cat}
                onClick={() => setSelectedCategoryFilter(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-coffee text-cream-light shadow-warm-sm'
                    : 'bg-cream-light/85 text-espresso-muted border border-beige-deep/70 hover:text-espresso hover:bg-beige/60'
                }`}
              >
                {SERVICE_CATEGORY_LABELS[cat]}
              </button>
            );
          })}
        </div>

        <label className="relative w-full md:w-64 shrink-0">
          <span className="sr-only">Search services</span>
          <Search className="h-4 w-4 text-espresso-soft absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('services.searchPlaceholder')}
            className="w-full rounded-xl bg-cream-light border border-latte/70 pl-10 pr-4 py-2.5 text-sm text-espresso placeholder:text-espresso-soft/80 focus:outline-coffee"
          />
        </label>
      </div>

      {/* Layered 3D Service Grid */}
      {filteredServices.length === 0 ? (
        <div className="rounded-2xl bg-cream-light border border-beige-deep/80 p-10 text-center">
          <p className="font-display text-xl text-espresso">No matching services found</p>
          <p className="mt-2 text-sm text-espresso-muted">Try clearing your search or choosing &ldquo;All Services&rdquo;.</p>
          <button
            onClick={() => {
              setQuery('');
              setSelectedCategoryFilter('all');
            }}
            className="mt-5 px-4 py-2 rounded-lg bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
          >
            Show All Services
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredServices.map((service) => {
            const Icon = SERVICE_ICONS[service.iconKey] || Car;
            const thumb = SERVICE_VISUALS[service.category];
            return (
              <TiltCard
                key={service.id}
                className="group rounded-[22px] bg-cream-light/95 border border-beige-deep/85 overflow-hidden doc-stack-card flex flex-col"
              >
                <div className="h-40 w-full bg-beige overflow-hidden relative">
                  <SafeImage
                    src={thumb}
                    alt={service.name}
                    fallbackTitle={service.shortTitle}
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                  />
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-gradient-to-t from-cream-light/85 via-transparent to-transparent"
                  />
                  <div className="absolute bottom-3 left-5 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-cream-light border border-latte/70 text-coffee shadow-warm-sm">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                </div>

                <div className="p-6 pt-4 flex flex-col flex-1">
                  <p className="text-xs text-espresso-soft">
                    {SERVICE_CATEGORY_LABELS[service.category]}
                    {service.isContactlessEligible ? ' · Aadhaar e-KYC varies by state' : ` · ${t('services.visitRequiredNote')}`}
                  </p>
                  <h2 className="mt-1.5 font-display text-2xl font-semibold text-espresso leading-snug">
                    {service.name}
                  </h2>
                  <p className="mt-2 text-sm text-espresso-muted leading-relaxed">
                    {simpleMode ? service.simpleSummary : service.summary}
                  </p>

                  <div className="mt-4 pt-4 border-t border-beige-deep/65 space-y-2 text-xs sm:text-sm text-espresso-muted flex-1">
                    <p>
                      <span className="font-medium text-espresso">Who it is for: </span>
                      {service.intendedFor}
                    </p>
                    <p className="tabular-nums">
                      <span className="font-medium text-espresso">Indicative base fee: </span>
                      From ₹{service.estimatedBaseFee} <span className="text-espresso-soft">(state/RTO charges apply)</span>
                    </p>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <button
                      onClick={() => navigate('apply', { serviceId: service.id })}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                    >
                      <span>{t('common.continue')}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      onClick={() => setDetailService(service)}
                      className="px-4 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                    >
                      {t('common.viewDetails')}
                    </button>
                    {!service.isContactlessEligible && (
                      <button
                        onClick={() => navigate('rto-assistant')}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-coffee hover:text-espresso underline underline-offset-4 whitespace-nowrap"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('services.prepareVisit')}</span>
                      </button>
                    )}
                  </div>
                </div>
              </TiltCard>
            );
          })}
        </div>
      )}

      {/* Service Detail Slide-Over Modal */}
      <AnimatePresence>
        {detailService && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="service-detail-title"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDetailService(null)}
              className="absolute inset-0 bg-espresso/40 backdrop-blur-[2px]"
            />
            <motion.div
              initial={{ opacity: 0, y: 16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-[24px] bg-cream-light border border-latte/65 p-6 sm:p-8 shadow-warm-lg"
            >
              <div className="flex items-start justify-between gap-4 pb-5 border-b border-beige-deep/70">
                <div>
                  <p className="text-xs text-espresso-soft">
                    {SERVICE_CATEGORY_LABELS[detailService.category]} · {activeState.name}
                  </p>
                  <h2 id="service-detail-title" className="mt-1 font-display text-2xl sm:text-3xl font-semibold text-espresso">
                    {detailService.name}
                  </h2>
                </div>
                <button
                  onClick={() => setDetailService(null)}
                  aria-label="Close service details"
                  className="p-2 rounded-lg text-espresso-soft hover:text-espresso hover:bg-beige/60 transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-6 space-y-6 text-sm">
                <p className="text-espresso-muted leading-relaxed">{detailService.summary}</p>

                <div>
                  <h3 className="font-semibold text-espresso mb-2.5">Eligibility overview</h3>
                  <ul className="space-y-2">
                    {detailService.eligibility.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-espresso-muted">
                        <Check className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold text-espresso mb-2.5">Preparation &amp; documents checklist</h3>
                  <ul className="space-y-2">
                    {detailService.requiredDocuments.map((doc) => (
                      <li key={doc} className="flex items-start gap-2.5 text-espresso-muted">
                        <span className="h-1.5 w-1.5 rounded-full bg-caramel mt-2 shrink-0" aria-hidden="true" />
                        <span>{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <h3 className="font-semibold text-espresso mb-2.5">Typical official process</h3>
                  <ol className="space-y-2.5">
                    {detailService.officialProcessSteps.map((step, i) => (
                      <li key={step} className="flex items-start gap-3 text-espresso-muted">
                        <span className="text-xs font-semibold text-coffee tabular-nums mt-0.5 shrink-0">
                          0{i + 1}.
                        </span>
                        <span>{step}</span>
                      </li>
                    ))}
                  </ol>
                </div>

                <div className="rounded-xl bg-beige/60 p-4 text-xs text-espresso-muted leading-relaxed">
                  <p className="font-medium text-espresso mb-1">State &amp; Fee Disclaimer</p>
                  <p>{detailService.stateVariationNote} {detailService.baseFeeNote}</p>
                </div>
              </div>

              <div className="mt-7 pt-5 border-t border-beige-deep/70 flex flex-wrap items-center justify-end gap-3">
                <button
                  onClick={() => setDetailService(null)}
                  className="px-4 py-2.5 rounded-xl border border-beige-deep text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
                >
                  Close
                </button>
                <button
                  onClick={() => {
                    const id = detailService.id;
                    setDetailService(null);
                    navigate('apply', { serviceId: id });
                  }}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors"
                >
                  <span>Start Application</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
