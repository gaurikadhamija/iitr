import { useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  ClipboardCheck,
  Compass,
  CreditCard,
  Eye,
  FileText,
  FolderOpen,
  HelpCircle,
  Home,
  LogIn,
  LogOut,
  Menu,
  PlayCircle,
  Route,
  Settings,
  Sparkles,
  UserCircle2,
  WifiOff,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import { IS_FILE_PROTOCOL } from '../../lib/firebase';
import type { TranslationKey } from '../../lib/i18n';
import type { PageId } from '../../types/driveease';
import { NotificationBell } from '../notifications/NotificationBell';
import { BrandLogo } from '../ui/BrandLogo';
import { LanguageSwitcher } from '../ui/LanguageSwitcher';

interface NavEntry {
  id: PageId;
  labelKey: TranslationKey;
  shortLabelKey: TranslationKey;
  icon: typeof Home;
  essential: boolean;
}

const NAV_ITEMS: NavEntry[] = [
  { id: 'home', labelKey: 'nav.home', shortLabelKey: 'nav.home', icon: Home, essential: true },
  { id: 'services', labelKey: 'nav.services', shortLabelKey: 'nav.services', icon: Compass, essential: true },
  { id: 'service-finder', labelKey: 'nav.serviceFinder', shortLabelKey: 'nav.serviceFinder', icon: Sparkles, essential: true },
  { id: 'apply', labelKey: 'nav.apply', shortLabelKey: 'nav.apply', icon: FileText, essential: true },
  { id: 'applications', labelKey: 'nav.applications', shortLabelKey: 'nav.applications', icon: FolderOpen, essential: true },
  { id: 'documents', labelKey: 'nav.documents', shortLabelKey: 'nav.documents', icon: FolderOpen, essential: true },
  { id: 'payments', labelKey: 'nav.payments', shortLabelKey: 'nav.payments', icon: CreditCard, essential: false },
  { id: 'appointments', labelKey: 'nav.appointments', shortLabelKey: 'nav.appointments', icon: Calendar, essential: false },
  { id: 'rto-assistant', labelKey: 'nav.rtoAssistant', shortLabelKey: 'nav.rtoAssistant', icon: ClipboardCheck, essential: true },
  { id: 'notifications', labelKey: 'nav.notifications', shortLabelKey: 'nav.notifications', icon: Bell, essential: true },
  { id: 'journey', labelKey: 'nav.journey', shortLabelKey: 'nav.journey', icon: Route, essential: false },
  { id: 'help', labelKey: 'nav.help', shortLabelKey: 'nav.help', icon: HelpCircle, essential: false },
  { id: 'settings', labelKey: 'nav.settings', shortLabelKey: 'nav.settings', icon: Settings, essential: true },
];

const MOBILE_BOTTOM_TABS: PageId[] = ['home', 'services', 'apply', 'rto-assistant'];

const PAGE_TITLE_KEYS: Record<PageId, TranslationKey> = {
  home: 'nav.home',
  services: 'nav.services',
  'service-finder': 'nav.serviceFinder',
  apply: 'wizard.title',
  applications: 'apps.title',
  documents: 'docs.title',
  payments: 'nav.payments',
  appointments: 'apt.title',
  'rto-assistant': 'nav.rtoAssistant',
  notifications: 'nav.notifications',
  journey: 'journey.title',
  help: 'help.title',
  settings: 'settings.title',
};

export function AppShell({ children }: { children: ReactNode }) {
  const {
    currentPage,
    navigate,
    simpleMode,
    setSimpleMode,
    accessibilityPrefs,
    isDemoMode,
    setDemoMode,
    user,
    isAuthBusy,
    signInWithGoogle,
    signOutUser,
    isOnline,
    unreadNotificationsCount,
    t,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const visibleNavItems = accessibilityPrefs.simplifiedNav
    ? NAV_ITEMS.filter((item) => item.essential)
    : NAV_ITEMS;

  const handleNav = (id: PageId) => {
    navigate(id);
    setMobileMenuOpen(false);
  };

  return (
    <div id="driveease-app-shell" className="min-h-screen flex flex-col lg:flex-row text-espresso">
      {/* Desktop Left Sidebar */}
      <aside
        aria-label="Primary navigation"
        className="no-print hidden lg:flex lg:flex-col lg:w-[268px] lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-cream-light/85 backdrop-blur-md border-r border-beige-deep/75 px-4 py-6 z-20"
      >
        <button
          onClick={() => handleNav('home')}
          className="px-2.5 pb-6 text-left rounded-lg focus-visible:outline-coffee"
        >
          <BrandLogo size="md" />
        </button>

        <nav className="flex-1 overflow-y-auto space-y-1 pr-1">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = currentPage === item.id;
            const isNotifications = item.id === 'notifications';
            return (
              <button
                key={item.id}
                onClick={() => handleNav(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 whitespace-nowrap ${
                  active
                    ? 'bg-coffee text-cream-light shadow-warm-sm'
                    : 'text-espresso-muted hover:text-espresso hover:bg-beige/55'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span className="truncate">{t(item.labelKey)}</span>
                </span>
                {isNotifications && unreadNotificationsCount > 0 && (
                  <span
                    className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                      active ? 'bg-cream-light text-coffee' : 'bg-[#9c4332] text-cream-light'
                    }`}
                  >
                    {unreadNotificationsCount > 99 ? '99+' : unreadNotificationsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Quiet workspace controls inside sidebar footer */}
        <div className="pt-4 mt-4 border-t border-beige-deep/70 space-y-2">
          <button
            onClick={() => setDemoMode(!isDemoMode)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              isDemoMode
                ? 'bg-latte/35 text-espresso border border-caramel/40'
                : 'text-espresso-muted hover:bg-beige/60 border border-transparent'
            }`}
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <PlayCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('nav.demoWorkspace')}</span>
            </span>
            <span className="font-semibold text-[11px]">{isDemoMode ? t('nav.on') : t('nav.off')}</span>
          </button>

          <button
            onClick={() => setSimpleMode(!simpleMode)}
            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors ${
              simpleMode
                ? 'bg-beige text-espresso border border-latte/70'
                : 'text-espresso-muted hover:bg-beige/60 border border-transparent'
            }`}
          >
            <span className="inline-flex items-center gap-2 whitespace-nowrap">
              <Eye className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{t('nav.simpleMode')}</span>
            </span>
            <span className="font-semibold text-[11px]">{simpleMode ? t('nav.on') : t('nav.off')}</span>
          </button>

          {IS_FILE_PROTOCOL ? (
            <div className="px-3 py-2 mt-2 rounded-xl bg-beige/65 border border-latte/45 text-[11px] text-espresso-muted leading-snug">
              <strong className="text-espresso font-semibold block">Standalone Demo Mode</strong>
              Saved locally in this browser.
            </div>
          ) : user ? (
            <div className="pt-2 mt-2 border-t border-beige-deep/60 space-y-1.5">
              <button
                onClick={() => handleNav('settings')}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-beige/60 text-left transition-colors"
              >
                <UserCircle2 className="h-5 w-5 text-coffee shrink-0" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-espresso truncate">
                    {user.displayName || 'Signed in citizen'}
                  </p>
                  <p className="text-[11px] text-espresso-soft truncate">{user.email || 'Cloud sync active'}</p>
                </div>
              </button>
              <button
                onClick={() => void signOutUser()}
                disabled={isAuthBusy}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-espresso-muted hover:text-espresso hover:bg-beige/60 transition-colors disabled:opacity-60"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('nav.signOut')}</span>
              </button>
            </div>
          ) : (
            <button
              onClick={() => void signInWithGoogle()}
              disabled={isAuthBusy}
              className="w-full flex items-center justify-center gap-2 px-3 py-2.5 mt-2 rounded-xl bg-espresso text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors disabled:opacity-60"
            >
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{isAuthBusy ? '...' : t('nav.signIn')}</span>
            </button>
          )}
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Clean Single-Row Top Bar */}
        <header className="no-print sticky top-0 z-30 h-14 lg:h-16 px-3 sm:px-6 lg:px-10 flex items-center justify-between gap-2 sm:gap-4 bg-cream/85 backdrop-blur-md border-b border-beige-deep/65">
          {/* Mobile Brand / Desktop Breadcrumb */}
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => handleNav('home')}
              className="lg:hidden whitespace-nowrap shrink-0"
              aria-label="Go to DriveEase Home"
            >
              <BrandLogo size="sm" />
            </button>
            <div className="hidden lg:flex items-center gap-2 text-sm text-espresso-muted whitespace-nowrap">
              <button
                onClick={() => handleNav('home')}
                className="hover:text-espresso transition-colors"
              >
                DriveEase
              </button>
              <span aria-hidden="true" className="text-latte">/</span>
              <span className="font-medium text-espresso">{t(PAGE_TITLE_KEYS[currentPage])}</span>
            </div>
          </div>

          {/* Right Controls: Language Switcher + Notification Bell + Primary CTA */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
            <LanguageSwitcher compact />
            <NotificationBell />
            {currentPage !== 'apply' ? (
              <button
                onClick={() => handleNav('apply')}
                className="hidden sm:inline-flex px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-coffee text-cream-light hover:bg-coffee-dark transition-colors whitespace-nowrap shrink-0 shadow-warm-sm"
              >
                {t('nav.startApplication')}
              </button>
            ) : (
              <button
                onClick={() => handleNav('applications')}
                className="hidden sm:inline-flex px-4 py-2 text-xs sm:text-sm font-medium rounded-lg border border-latte text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap shrink-0"
              >
                {t('nav.applications')}
              </button>
            )}
          </div>
        </header>

        {/* Offline recovery notice strip */}
        {!isOnline && (
          <div
            role="status"
            className="no-print bg-[#fcf3e2] border-b border-[#b57a2e]/35 px-4 sm:px-6 lg:px-10 py-2 flex items-center gap-2 text-xs text-[#6d4512]"
          >
            <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('nav.offlineBanner')}</span>
          </div>
        )}

        {/* Quiet Demo Mode notice strip (below top bar when enabled) */}
        {isDemoMode && (
          <div className="no-print bg-beige/75 border-b border-latte/50 px-4 sm:px-6 lg:px-10 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-espresso">
            <span>
              <strong className="font-semibold">{t('nav.demoWorkspace')}:</strong> {t('nav.demoBanner')}
            </span>
            <button
              onClick={() => setDemoMode(false)}
              className="underline font-medium text-coffee hover:text-espresso whitespace-nowrap"
            >
              {t('nav.exitDemo')}
            </button>
          </div>
        )}

        {/* Main Viewport */}
        <main className="flex-1 w-full max-w-[1180px] mx-auto px-4 sm:px-6 lg:px-10 py-6 lg:py-10 pb-24 lg:pb-12">
          <motion.div
            key={currentPage}
            initial={{ opacity: 1, y: accessibilityPrefs.reducedMotion ? 0 : 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: accessibilityPrefs.reducedMotion ? 0 : 0.18, ease: [0.16, 1, 0.3, 1] }}
          >
            {children}
          </motion.div>
        </main>

        {/* Calm minimal footer */}
        <footer className="no-print hidden lg:block border-t border-beige-deep/60 px-10 py-6 text-xs text-espresso-soft">
          <div className="max-w-[1180px] mx-auto flex items-center justify-between gap-6">
            <p>
              DriveEase · A citizen-first UX redesign prototype. Official driving licence rules, fees, and approvals are governed by your State Transport Department and Parivahan / Sarathi.
            </p>
            <div className="flex items-center gap-5 whitespace-nowrap shrink-0">
              <button onClick={() => handleNav('help')} className="hover:text-espresso transition-colors">
                {t('nav.help')}
              </button>
              <button onClick={() => handleNav('settings')} className="hover:text-espresso transition-colors">
                {t('nav.settings')}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 inset-x-0 z-30 h-14 bg-cream-light/95 backdrop-blur-md border-t border-beige-deep/80 grid grid-cols-5 items-center"
      >
        {MOBILE_BOTTOM_TABS.map((id) => {
          const item = NAV_ITEMS.find((n) => n.id === id)!;
          const Icon = item.icon;
          const active = currentPage === id;
          return (
            <button
              key={id}
              onClick={() => handleNav(id)}
              aria-current={active ? 'page' : undefined}
              className={`flex flex-col items-center justify-center gap-0.5 h-full px-1 text-[10px] font-medium transition-colors ${
                active ? 'text-coffee' : 'text-espresso-soft hover:text-espresso'
              }`}
            >
              <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span className="truncate max-w-full">{t(item.shortLabelKey)}</span>
            </button>
          );
        })}
        <button
          onClick={() => setMobileMenuOpen(true)}
          aria-label="Open full navigation menu"
          className={`flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
            !MOBILE_BOTTOM_TABS.includes(currentPage) ? 'text-coffee' : 'text-espresso-soft hover:text-espresso'
          }`}
        >
          <Menu className="h-[18px] w-[18px]" aria-hidden="true" />
          <span>{t('nav.more')}</span>
        </button>
      </nav>

      {/* Mobile Slide-Over Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="no-print lg:hidden fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-label="Navigation menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="absolute inset-0 bg-espresso/40 backdrop-blur-[2px]"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ duration: accessibilityPrefs.reducedMotion ? 0 : 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="relative w-72 max-w-[85vw] h-full bg-cream-light border-r border-beige-deep flex flex-col p-5 shadow-warm-lg"
            >
              <div className="flex items-center justify-between pb-5 border-b border-beige-deep/70">
                <BrandLogo size="sm" />
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close navigation menu"
                  className="p-2 rounded-lg text-espresso-muted hover:bg-beige/60"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex-1 overflow-y-auto py-4 space-y-1">
                {visibleNavItems.map((item) => {
                  const Icon = item.icon;
                  const active = currentPage === item.id;
                  const isNotifications = item.id === 'notifications';
                  return (
                    <button
                      key={item.id}
                      onClick={() => handleNav(item.id)}
                      className={`w-full flex items-center justify-between gap-3 px-3 py-3 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? 'bg-coffee text-cream-light'
                          : 'text-espresso-muted hover:text-espresso hover:bg-beige/60'
                      }`}
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                        <span className="truncate">{t(item.labelKey)}</span>
                      </span>
                      {isNotifications && unreadNotificationsCount > 0 && (
                        <span
                          className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-semibold tabular-nums flex items-center justify-center shrink-0 ${
                            active ? 'bg-cream-light text-coffee' : 'bg-[#9c4332] text-cream-light'
                          }`}
                        >
                          {unreadNotificationsCount}
                        </span>
                      )}
                    </button>
                  );
                })}
              </nav>
              <div className="pt-4 border-t border-beige-deep/70 space-y-2">
                <button
                  onClick={() => {
                    setDemoMode(!isDemoMode);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-beige/60 text-xs font-medium text-espresso"
                >
                  <span>{t('nav.demoWorkspace')}</span>
                  <span className="font-semibold">{isDemoMode ? t('nav.on') : t('nav.off')}</span>
                </button>
                <button
                  onClick={() => {
                    setSimpleMode(!simpleMode);
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl bg-beige/60 text-xs font-medium text-espresso"
                >
                  <span>{t('nav.simpleMode')}</span>
                  <span className="font-semibold">{simpleMode ? t('nav.on') : t('nav.off')}</span>
                </button>
                {IS_FILE_PROTOCOL ? (
                  <div className="px-3 py-2.5 rounded-xl bg-beige/65 border border-latte/45 text-[11px] text-espresso-muted">
                    <strong className="text-espresso font-semibold block">Standalone Demo Mode</strong>
                    Saved locally in this browser.
                  </div>
                ) : user ? (
                  <div className="pt-2 mt-1 border-t border-beige-deep/70 space-y-2">
                    <div className="flex items-center gap-2 px-2 py-1">
                      <UserCircle2 className="h-5 w-5 text-coffee shrink-0" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-espresso truncate">
                          {user.displayName || 'Signed in citizen'}
                        </p>
                        <p className="text-[11px] text-espresso-soft truncate">{user.email || 'Cloud synced'}</p>
                      </div>
                    </div>
                    <button
                      onClick={() => {
                        setMobileMenuOpen(false);
                        void signOutUser();
                      }}
                      disabled={isAuthBusy}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl border border-latte/70 text-xs font-medium text-espresso"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{t('nav.signOut')}</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      setMobileMenuOpen(false);
                      void signInWithGoogle();
                    }}
                    disabled={isAuthBusy}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl bg-coffee text-cream-light text-xs font-medium"
                  >
                    <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isAuthBusy ? '...' : t('nav.signIn')}</span>
                  </button>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
