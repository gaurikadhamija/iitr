import { useEffect, useState } from 'react';
import {
  Bell,
  Cloud,
  Compass,
  Contrast,
  Eye,
  Globe,
  LayoutList,
  LogIn,
  LogOut,
  PlayCircle,
  Sparkles,
  Trash2,
  Type,
} from 'lucide-react';
import { DEMO_USER_PROFILE, STATES_AND_RTOS } from '../data/officialData';
import { useApp } from '../context/AppContext';
import { ConfirmModal } from '../components/ui/ConfirmModal';
import { DrivingLicence3DCard } from '../components/ui/DrivingLicence3DCard';
import { LanguageSwitcher } from '../components/ui/LanguageSwitcher';
import { DataErrorBanner } from '../components/auth/AuthPromptCard';
import { IS_FILE_PROTOCOL } from '../lib/firebase';

export function ProfileSettingsPage() {
  const {
    user,
    isAuthBusy,
    signInWithGoogle,
    signOutUser,
    dataError,
    retryLoadData,
    userProfile,
    updateUserProfile,
    notificationPrefs,
    updateNotificationPrefs,
    selectedStateCode,
    selectedRtoCode,
    setStateAndRto,
    simpleMode,
    setSimpleMode,
    accessibilityPrefs,
    updateAccessibilityPrefs,
    isDemoMode,
    setDemoMode,
    replayTour,
    clearAllLocalData,
    t,
  } = useApp();

  const effectiveProfile =
    !user && isDemoMode && !userProfile.fullName && !userProfile.email
      ? DEMO_USER_PROFILE
      : userProfile;
  const isShowingSampleProfile =
    !user && isDemoMode && !userProfile.fullName && !userProfile.email;

  const [fullName, setFullName] = useState(effectiveProfile.fullName);
  const [email, setEmail] = useState(effectiveProfile.email);
  const [mobile, setMobile] = useState(effectiveProfile.mobile);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  useEffect(() => {
    setFullName(effectiveProfile.fullName);
    setEmail(effectiveProfile.email);
    setMobile(effectiveProfile.mobile);
  }, [effectiveProfile.fullName, effectiveProfile.email, effectiveProfile.mobile]);

  const activeState = STATES_AND_RTOS.find((s) => s.code === selectedStateCode) || STATES_AND_RTOS[0];

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateUserProfile({
      fullName: fullName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      defaultStateCode: selectedStateCode,
      defaultRtoCode: selectedRtoCode,
    });
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 p-6 sm:p-8 shadow-warm-sm">
        <div className="lg:col-span-6 space-y-2.5">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('settings.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed">
            {t('settings.subtitle')}
          </p>
        </div>
        <div className="lg:col-span-6 flex justify-center">
          <DrivingLicence3DCard
            compact
            holderName={fullName || userProfile.fullName || user?.displayName || 'Your Profile'}
            rtoCode={selectedRtoCode}
            stateName={activeState.name}
            vehicleClasses={['LMV']}
            bloodGroup="—"
            referenceNumber={`PREF-${selectedRtoCode}`}
            statusLabel="DEFAULT RTO"
          />
        </div>
      </div>

      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {/* Cloud Account Sync */}
      <section className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-6 sm:p-7 shadow-warm-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="h-11 w-11 rounded-xl bg-beige flex items-center justify-center text-coffee shrink-0">
            <Cloud className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-semibold text-espresso">
              {IS_FILE_PROTOCOL
                ? 'Standalone local mode'
                : user
                ? user.displayName || 'Signed-in citizen'
                : 'Cloud account sync'}
            </h2>
            <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">
              {IS_FILE_PROTOCOL
                ? 'Running directly from index.html. Demo records and preferences save in your browser storage. Host over http:// or https:// to enable Google Sign-In.'
                : user
                ? `${user.email || 'Google account connected'} · Private cloud sync enabled`
                : 'Currently using local browser storage only. Sign in with Google to back up your workspace.'}
            </p>
          </div>
        </div>

        {IS_FILE_PROTOCOL ? null : user ? (
          <button
            type="button"
            onClick={() => void signOutUser()}
            disabled={isAuthBusy}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors shrink-0 disabled:opacity-60"
          >
            <LogOut className="h-4 w-4 text-coffee" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={() => void signInWithGoogle()}
            disabled={isAuthBusy}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shrink-0 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{isAuthBusy ? 'Signing in...' : 'Sign in with Google'}</span>
          </button>
        )}
      </section>

      {/* Citizen Preferences Form */}
      <form
        onSubmit={handleSaveProfile}
        className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-6 sm:p-8 shadow-warm-sm space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-2xl font-semibold text-espresso">{t('settings.personalTitle')}</h2>
          {isShowingSampleProfile && (
            <span className="text-[11px] font-semibold uppercase tracking-wider text-coffee">
              Sample Information (Demo)
            </span>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso">
            <span>Preferred Name</span>
            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Optional — pre-fills draft forms"
              className="rounded-xl bg-cream border border-latte/80 px-4 py-2.5 text-sm text-espresso focus:outline-coffee"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso">
            <span>Mobile Number</span>
            <input
              type="tel"
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder="Optional — 10 digits"
              className="rounded-xl bg-cream border border-latte/80 px-4 py-2.5 text-sm text-espresso focus:outline-coffee"
            />
          </label>
          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso sm:col-span-2">
            <span>Email Address</span>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Optional"
              className="rounded-xl bg-cream border border-latte/80 px-4 py-2.5 text-sm text-espresso focus:outline-coffee"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso">
            <span>Default State / UT</span>
            <select
              value={selectedStateCode}
              onChange={(e) => setStateAndRto(e.target.value)}
              className="rounded-xl bg-cream border border-latte/80 px-4 py-2.5 text-sm text-espresso focus:outline-coffee"
            >
              {STATES_AND_RTOS.map((s) => (
                <option key={s.code} value={s.code}>{s.name}</option>
              ))}
            </select>
          </label>

          <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso">
            <span>Default RTO</span>
            <select
              value={selectedRtoCode}
              onChange={(e) => setStateAndRto(selectedStateCode, e.target.value)}
              className="rounded-xl bg-cream border border-latte/80 px-4 py-2.5 text-sm text-espresso focus:outline-coffee"
            >
              {activeState.rtos.map((r) => (
                <option key={r.code} value={r.code}>{r.code} · {r.name}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="px-6 py-2.5 rounded-xl bg-coffee text-cream-light text-sm font-medium hover:bg-coffee-dark transition-colors shadow-warm-sm"
          >
            {t('settings.savePrefs')}
          </button>
        </div>
      </form>

      {/* Language Selector */}
      <section className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-6 sm:p-8 shadow-warm-sm flex flex-col sm:flex-row sm:items-center justify-between gap-5">
        <div className="flex items-start gap-3">
          <Globe className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-espresso">{t('settings.langTitle')}</h2>
            <p className="text-xs sm:text-sm text-espresso-muted mt-0.5 max-w-xl">
              {t('settings.langDesc')}
            </p>
          </div>
        </div>
        <div className="shrink-0">
          <LanguageSwitcher />
        </div>
      </section>

      {/* Notification Preferences (Local Demo Controls) */}
      <section className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-6 sm:p-8 shadow-warm-sm space-y-5">
        <div className="flex items-start gap-3">
          <Bell className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-2xl font-semibold text-espresso">{t('settings.notifTitle')}</h2>
            <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">
              {t('settings.notifDesc')}
            </p>
          </div>
        </div>
        <div className="divide-y divide-beige-deep/70">
          {([
            {
              key: 'applicationUpdates' as const,
              title: t('settings.pref.applicationUpdates'),
              desc: 'Milestone progress notifications for drafts and submitted flows.',
            },
            {
              key: 'documentAlerts' as const,
              title: t('settings.pref.documentAlerts'),
              desc: 'Reminders when a photo, signature, or address proof needs attention.',
            },
            {
              key: 'appointmentReminders' as const,
              title: t('settings.pref.appointmentReminders'),
              desc: 'Checklist alerts ahead of scheduled driving test slots.',
            },
            {
              key: 'paymentReceipts' as const,
              title: t('settings.pref.paymentReceipts'),
              desc: 'Instant summary logs for completed or pending fee demonstrations.',
            },
          ]).map((pref) => {
            const enabled = notificationPrefs[pref.key];
            return (
              <div key={pref.key} className="py-4 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-semibold text-espresso">{pref.title}</p>
                  <p className="text-xs text-espresso-muted mt-0.5">{pref.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() => updateNotificationPrefs({ [pref.key]: !enabled })}
                  className={`px-4 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    enabled ? 'bg-coffee text-cream-light' : 'bg-beige text-espresso hover:bg-beige-deep'
                  }`}
                >
                  {enabled ? t('nav.on') : t('nav.off')}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Inclusive Accessibility & Simple Mode */}
      <section className="rounded-[22px] bg-cream-light border border-beige-deep/80 p-6 sm:p-8 shadow-warm-sm divide-y divide-beige-deep/70">
        <div className="pb-5">
          <h2 className="font-display text-2xl font-semibold text-espresso">{t('settings.a11yTitle')}</h2>
          <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">{t('settings.a11yDesc')}</p>
        </div>

        <div className="py-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Eye className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-espresso">{t('settings.simpleModeTitle')}</h3>
              <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">{t('settings.simpleModeDesc')}</p>
            </div>
          </div>
          <button
            role="switch"
            aria-checked={simpleMode}
            onClick={() => setSimpleMode(!simpleMode)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              simpleMode
                ? 'bg-coffee text-cream-light'
                : 'bg-beige text-espresso hover:bg-beige-deep'
            }`}
          >
            {simpleMode ? t('nav.on') : t('nav.off')}
          </button>
        </div>

        {([
          {
            key: 'largeText' as const,
            icon: Type,
            title: t('settings.largeTextTitle'),
            desc: t('settings.largeTextDesc'),
          },
          {
            key: 'highContrast' as const,
            icon: Contrast,
            title: t('settings.highContrastTitle'),
            desc: t('settings.highContrastDesc'),
          },
          {
            key: 'reducedMotion' as const,
            icon: Sparkles,
            title: t('settings.reducedMotionTitle'),
            desc: t('settings.reducedMotionDesc'),
          },
          {
            key: 'simplifiedNav' as const,
            icon: LayoutList,
            title: t('settings.simplifiedNavTitle'),
            desc: t('settings.simplifiedNavDesc'),
          },
        ]).map((opt) => {
          const Icon = opt.icon;
          const enabled = accessibilityPrefs[opt.key];
          return (
            <div key={opt.key} className="py-5 flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Icon className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
                <div>
                  <h3 className="text-sm sm:text-base font-semibold text-espresso">{opt.title}</h3>
                  <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">{opt.desc}</p>
                </div>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={enabled}
                onClick={() => updateAccessibilityPrefs({ [opt.key]: !enabled })}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  enabled
                    ? 'bg-coffee text-cream-light'
                    : 'bg-beige text-espresso hover:bg-beige-deep'
                }`}
              >
                {enabled ? t('nav.on') : t('nav.off')}
              </button>
            </div>
          );
        })}

        <div className="py-5 flex items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <PlayCircle className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-espresso">Demo Workspace</h3>
              <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">
                Displays a clearly labelled sample application, documents, receipt, and appointment.
              </p>
            </div>
          </div>
          <button
            role="switch"
            aria-checked={isDemoMode}
            onClick={() => setDemoMode(!isDemoMode)}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              isDemoMode
                ? 'bg-coffee text-cream-light'
                : 'bg-beige text-espresso hover:bg-beige-deep'
            }`}
          >
            {isDemoMode ? 'On' : 'Off'}
          </button>
        </div>

        <div className="py-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Compass className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-espresso">Interactive Guided Tour</h3>
              <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">
                Replay the welcome screen and 7-step spotlight walkthrough across DriveEase.
              </p>
            </div>
          </div>
          <button
            onClick={replayTour}
            className="px-4 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
          >
            Take a guided tour again
          </button>
        </div>

        <div className="pt-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Trash2 className="h-5 w-5 text-[#963d2c] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="text-sm sm:text-base font-semibold text-espresso">
                {user ? 'Clear workspace records' : 'Clear local workspace data'}
              </h3>
              <p className="text-xs sm:text-sm text-espresso-muted mt-0.5">
                {user
                  ? 'Removes your saved drafts, document metadata, and demo records from your cloud account.'
                  : 'Removes local drafts, uploaded previews, and demo changes saved in this browser.'}
              </p>
            </div>
          </div>
          <button
            onClick={() => setConfirmClearOpen(true)}
            className="px-4 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-[#963d2c] hover:bg-[#f8e8e4] transition-colors whitespace-nowrap"
          >
            Clear Data
          </button>
        </div>
      </section>

      <ConfirmModal
        open={confirmClearOpen}
        title={user ? 'Clear all workspace records?' : 'Clear all local workspace data?'}
        description={
          user
            ? 'This permanently removes your saved draft applications, document metadata, and demo receipts/appointments from your account.'
            : 'This permanently removes your saved draft applications, local file previews, and preferences from this browser.'
        }
        confirmLabel="Clear Workspace"
        destructive
        onCancel={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearAllLocalData();
          setFullName('');
          setEmail('');
          setMobile('');
          setConfirmClearOpen(false);
        }}
      />
    </div>
  );
}
