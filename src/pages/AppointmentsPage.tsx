import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Calendar,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Clock,
  Info,
  MapPin,
} from 'lucide-react';
import { ASSET_PATHS, DEMO_AVAILABLE_SLOTS, STATES_AND_RTOS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const AVAILABLE_DATE_MAP = new Map<string, string[]>(
  DEMO_AVAILABLE_SLOTS.map((d) => [d.date, d.slots])
);

function buildCalendarDays(year: number, monthIndex: number) {
  const firstOfMonth = new Date(year, monthIndex, 1);
  const startOffset = (firstOfMonth.getDay() + 6) % 7; // Monday start
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cells: (null | { iso: string; day: number })[] = [];

  for (let i = 0; i < startOffset; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    const mm = String(monthIndex + 1).padStart(2, '0');
    const dd = String(day).padStart(2, '0');
    cells.push({ iso: `${year}-${mm}-${dd}`, day });
  }
  return cells;
}

export function AppointmentsPage() {
  const {
    allAppointments,
    activeApplication,
    selectedStateCode,
    selectedRtoCode,
    bookDemoAppointment,
    rescheduleDemoAppointment,
    cancelDemoAppointment,
    navigate,
    authReady,
    user,
    isDataLoading,
    dataError,
    retryLoadData,
    t,
  } = useApp();

  // Interactive month calendar (Dec 2026 / Jan 2027 matching demo slots)
  const [monthOffset, setMonthOffset] = useState(0); // 0 = Dec 2026, 1 = Jan 2027
  const viewYear = monthOffset === 0 ? 2026 : 2027;
  const viewMonthIndex = monthOffset === 0 ? 11 : 0;
  const viewMonthLabel = monthOffset === 0 ? 'December 2026' : 'January 2027';

  const calendarCells = useMemo(
    () => buildCalendarDays(viewYear, viewMonthIndex),
    [viewYear, viewMonthIndex]
  );

  const [selectedDateIso, setSelectedDateIso] = useState<string>(DEMO_AVAILABLE_SLOTS[0].date);
  const activeSlots = AVAILABLE_DATE_MAP.get(selectedDateIso) || [];
  const [selectedSlot, setSelectedSlot] = useState<string>(DEMO_AVAILABLE_SLOTS[0].slots[0]);
  const [rescheduleId, setRescheduleId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);

  const stateObj = STATES_AND_RTOS.find((s) => s.code === selectedStateCode) || STATES_AND_RTOS[0];
  const rtoObj = stateObj.rtos.find((r) => r.code === selectedRtoCode) || stateObj.rtos[0];

  const handleSelectDate = (iso: string) => {
    const slots = AVAILABLE_DATE_MAP.get(iso);
    if (!slots || slots.length === 0) return;
    setSelectedDateIso(iso);
    setSelectedSlot(slots[0]);
  };

  const handleBookSlot = () => {
    const appId = activeApplication?.id || 'local-preview';
    const targetRtoCode = activeApplication?.rtoCode || rtoObj.code;
    const targetRtoName = activeApplication?.rtoName || rtoObj.name;
    const purpose =
      activeApplication?.category === 'learners'
        ? 'Learner’s Licence Knowledge Test / Verification'
        : 'Practical Driving Skill Test';

    if (rescheduleId) {
      rescheduleDemoAppointment(rescheduleId, selectedDateIso, selectedSlot);
      setRescheduleId(null);
    } else {
      bookDemoAppointment(appId, selectedDateIso, selectedSlot, purpose, targetRtoCode, targetRtoName);
    }
  };

  return (
    <div className="space-y-8">
      {/* Banner Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 overflow-hidden shadow-warm-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('apt.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed max-w-xl">
            {t('apt.subtitle')}
          </p>
          <div className="pt-1 flex flex-wrap gap-2.5">
            <button
              onClick={() => navigate('rto-assistant')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t('apt.openAssistant')}</span>
            </button>
            <button
              onClick={() => navigate('journey')}
              className="px-4 py-2 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
            >
              {t('home.openJourney')}
            </button>
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 h-full min-h-[220px] bg-beige">
          <SafeImage
            src={ASSET_PATHS.calendar}
            alt="3D isometric cream desk calendar with clock and brass car key"
            fallbackTitle="Appointments"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {authReady && !user && (
        <AuthPromptCard
          compact
          title="Save demo slot previews to your account"
          description="Slot bookings shown here are demonstration previews — not live government RTO bookings."
        />
      )}

      {/* Prototype notice */}
      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold text-espresso">Demonstration slot calendar:</strong> Live RTO slot availability is hosted exclusively on Parivahan / Sarathi. Booking, rescheduling, and cancellation below operate locally as a preview.
        </span>
      </div>

      {/* Upcoming & Previous Appointments */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-espresso">{t('apt.upcomingTitle')}</h2>
          <span className="text-xs text-espresso-soft tabular-nums">
            {allAppointments.filter((a) => a.status === 'Confirmed' || a.status === 'Rescheduled' || a.status === 'Pending Slot').length} upcoming
          </span>
        </div>

        {isDataLoading ? (
          <CardListSkeleton rows={2} />
        ) : allAppointments.length === 0 ? (
          <div className="rounded-[20px] bg-cream-light border border-beige-deep/80 p-8 text-center shadow-warm-sm">
            <Calendar className="h-8 w-8 text-coffee mx-auto mb-3 opacity-80" aria-hidden="true" />
            <p className="font-display text-xl text-espresso">{t('apt.emptyTitle')}</p>
            <p className="mt-1.5 text-sm text-espresso-muted">
              {t('apt.emptyDesc')}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {allAppointments
              .filter((a) => a.status === 'Confirmed' || a.status === 'Rescheduled' || a.status === 'Pending Slot')
              .map((apt) => (
                <div
                  key={apt.id}
                  className="rounded-[22px] bg-cream-light border border-beige-deep/85 p-6 sm:p-7 doc-stack-card"
                >
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-5 pb-5 border-b border-beige-deep/70">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-3">
                        <h3 className="font-display text-xl font-semibold text-espresso">{apt.purpose}</h3>
                        <StatusIndicator status={`${apt.status}${apt.isDemo ? ' (Demo)' : ''}`} />
                        {apt.isDemo && (
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-coffee">
                            Simulation
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-espresso-muted">
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Calendar className="h-4 w-4 text-coffee" aria-hidden="true" />
                          {apt.date}
                        </span>
                        <span className="inline-flex items-center gap-1.5 tabular-nums">
                          <Clock className="h-4 w-4 text-coffee" aria-hidden="true" />
                          {apt.timeSlot}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-coffee" aria-hidden="true" />
                          {apt.rtoCode} — {apt.rtoName}
                        </span>
                      </div>
                      <p className="text-xs font-mono text-espresso-soft tabular-nums">
                        Booking ref: {apt.bookingRef}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      <button
                        onClick={() => navigate('rto-assistant')}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                      >
                        <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t('apt.openAssistant')}</span>
                      </button>
                      <button
                        onClick={() => {
                          setRescheduleId(apt.id);
                          document.getElementById('slot-picker')?.scrollIntoView({ behavior: 'smooth' });
                        }}
                        className="px-4 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                      >
                        {t('apt.rescheduleDemo')}
                      </button>
                      <button
                        onClick={() => setCancelId(apt.id)}
                        className="px-4 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-[#963d2c] hover:bg-[#f8e8e4] transition-colors whitespace-nowrap"
                      >
                        {t('common.cancel')}
                      </button>
                    </div>
                  </div>

                  <div className="pt-5">
                    <p className="text-xs font-semibold text-espresso mb-3">Preparation checklist</p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-espresso-muted">
                      {apt.checklist.map((item) => (
                        <li key={item} className="flex items-start gap-2">
                          <Check className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                          <span>{item}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              ))}

            {allAppointments.some((a) => a.status === 'Completed' || a.status === 'Cancelled') && (
              <div className="pt-4 space-y-4">
                <h2 className="font-display text-2xl font-semibold text-espresso">Previous &amp; cancelled appointments</h2>
                {allAppointments
                  .filter((a) => a.status === 'Completed' || a.status === 'Cancelled')
                  .map((apt) => (
                    <div
                      key={apt.id}
                      className="rounded-[22px] bg-cream-light/85 border border-beige-deep/75 p-5 sm:p-6 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-3">
                            <h3 className="font-display text-lg font-semibold text-espresso">{apt.purpose}</h3>
                            <StatusIndicator status={`${apt.status}${apt.isDemo ? ' (Demo)' : ''}`} />
                          </div>
                          <p className="text-xs text-espresso-muted tabular-nums">
                            {apt.date} · {apt.timeSlot} · {apt.rtoCode} — {apt.rtoName} · Ref: {apt.bookingRef}
                          </p>
                        </div>
                      </div>
                      <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-espresso-muted pt-2 border-t border-beige-deep/60">
                        {apt.checklist.map((item) => (
                          <li key={item} className="flex items-start gap-2">
                            <Check className="h-3.5 w-3.5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Interactive Monthly Calendar + Slot Panel */}
      <section
        id="slot-picker"
        className="rounded-[24px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-beige-deep/70">
          <div>
            <h2 className="font-display text-2xl font-semibold text-espresso">
              {rescheduleId ? 'Choose a new demonstration slot' : 'Interactive slot calendar'}
            </h2>
            <p className="text-sm text-espresso-muted mt-1">
              {activeApplication?.rtoCode || rtoObj.code} — {activeApplication?.rtoName || rtoObj.name} · Highlighted dates have sample slots
            </p>
          </div>
          {rescheduleId && (
            <button
              onClick={() => setRescheduleId(null)}
              className="text-xs font-medium text-coffee hover:underline"
            >
              Cancel reschedule
            </button>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Calendar Grid */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-display text-xl font-semibold text-espresso">{viewMonthLabel}</h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={monthOffset === 0}
                  onClick={() => setMonthOffset(0)}
                  aria-label="Previous month"
                  className="p-2 rounded-lg border border-beige-deep text-espresso hover:bg-beige/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={monthOffset === 1}
                  onClick={() => setMonthOffset(1)}
                  aria-label="Next month"
                  className="p-2 rounded-lg border border-beige-deep text-espresso hover:bg-beige/60 disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-medium text-espresso-soft mb-2">
              {WEEKDAYS.map((wd) => (
                <div key={wd} className="py-1">{wd}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {calendarCells.map((cell, i) => {
                if (!cell) return <div key={`empty-${i}`} />;
                const slotsForDay = AVAILABLE_DATE_MAP.get(cell.iso);
                const available = Boolean(slotsForDay && slotsForDay.length > 0);
                const selected = cell.iso === selectedDateIso;

                return (
                  <button
                    type="button"
                    key={cell.iso}
                    disabled={!available}
                    onClick={() => handleSelectDate(cell.iso)}
                    className={`relative h-11 sm:h-12 rounded-xl text-sm font-medium tabular-nums transition-all duration-150 ${
                      selected
                        ? 'bg-coffee text-cream-light shadow-warm-sm scale-[1.04]'
                        : available
                        ? 'bg-beige/80 border border-latte text-espresso hover:bg-latte/50 hover:scale-[1.03]'
                        : 'text-espresso-soft/45 cursor-default'
                    }`}
                  >
                    <span>{cell.day}</span>
                    {available && !selected && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-1.5 left-1/2 -translate-x-1/2 h-1 w-1 rounded-full bg-caramel"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <p className="mt-4 text-xs text-espresso-soft flex items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-beige border border-latte" />
                Sample slots available
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-coffee" />
                Selected date
              </span>
            </p>
          </div>

          {/* Slot Picker Side Panel */}
          <div className="lg:col-span-5 rounded-2xl bg-beige/55 border border-latte/50 p-5 sm:p-6 space-y-5">
            <div>
              <p className="text-xs text-espresso-soft">Selected date</p>
              <p className="font-display text-2xl font-semibold text-espresso tabular-nums mt-0.5">
                {selectedDateIso}
              </p>
            </div>

            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-espresso">Choose time window</p>
              {activeSlots.length === 0 ? (
                <p className="text-xs text-espresso-muted">Pick a highlighted date on the calendar.</p>
              ) : (
                <div className="space-y-2">
                  {activeSlots.map((slot) => {
                    const active = slot === selectedSlot;
                    return (
                      <motion.button
                        whileTap={{ scale: 0.98 }}
                        type="button"
                        key={slot}
                        onClick={() => setSelectedSlot(slot)}
                        className={`w-full px-4 py-3 rounded-xl border text-sm font-medium tabular-nums flex items-center justify-between transition-colors ${
                          active
                            ? 'bg-coffee text-cream-light border-coffee shadow-warm-sm'
                            : 'bg-cream-light border-beige-deep text-espresso hover:border-latte'
                        }`}
                      >
                        <span className="inline-flex items-center gap-2">
                          <Clock className="h-4 w-4" aria-hidden="true" />
                          {slot}
                        </span>
                        {active && <Check className="h-4 w-4" aria-hidden="true" />}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="button"
              disabled={activeSlots.length === 0}
              onClick={handleBookSlot}
              className="w-full py-3 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm disabled:opacity-50"
            >
              {rescheduleId ? t('apt.confirmReschedule') : t('apt.saveDemoSlot')}
            </button>
          </div>
        </div>
      </section>

      <ConfirmModal
        open={Boolean(cancelId)}
        title="Cancel demonstration appointment?"
        description="This updates the local sample appointment status to Cancelled. No real RTO booking is affected."
        confirmLabel="Cancel Slot"
        destructive
        onCancel={() => setCancelId(null)}
        onConfirm={() => {
          if (cancelId) cancelDemoAppointment(cancelId);
          setCancelId(null);
        }}
      />
    </div>
  );
}
