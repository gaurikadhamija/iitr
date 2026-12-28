import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Calendar,
  CheckCheck,
  CreditCard,
  FileText,
  FolderOpen,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { NotificationCategory, NotificationItem } from '../../types/driveease';

const CATEGORY_ICONS: Record<NotificationCategory, typeof FileText> = {
  applications: FileText,
  documents: FolderOpen,
  payments: CreditCard,
  appointments: Calendar,
};

function formatRelativeTime(iso: string): string {
  try {
    const diffMs = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diffMs / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return new Date(iso).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
  } catch {
    return '';
  }
}

export function NotificationBell() {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    navigate,
    t,
  } = useApp();

  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const latest = notifications.slice(0, 5);

  const handleOpenItem = (item: NotificationItem) => {
    markNotificationRead(item.id);
    setOpen(false);
    navigate(item.actionPage, { applicationId: item.applicationId });
  };

  return (
    <div ref={containerRef} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`${t('notif.bellLabel')}${unreadNotificationsCount > 0 ? ` (${unreadNotificationsCount} unread)` : ''}`}
        aria-expanded={open}
        aria-haspopup="dialog"
        className="relative h-9 w-9 rounded-lg border border-beige-deep/85 bg-cream-light flex items-center justify-center text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
      >
        <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
        {unreadNotificationsCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coffee text-cream-light text-[10px] font-semibold flex items-center justify-center tabular-nums shadow-warm-sm"
          >
            {unreadNotificationsCount > 9 ? '9+' : unreadNotificationsCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label={t('notif.dropdownTitle')}
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="absolute right-0 mt-2 w-[320px] sm:w-[360px] max-w-[90vw] rounded-2xl border border-latte/75 bg-cream-light shadow-warm-lg overflow-hidden z-50"
          >
            <div className="px-4 py-3 border-b border-beige-deep/75 flex items-center justify-between gap-2 bg-cream/70">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-espresso">{t('notif.dropdownTitle')}</h2>
                {unreadNotificationsCount > 0 && (
                  <span className="text-[11px] font-semibold text-coffee tabular-nums">
                    ({unreadNotificationsCount})
                  </span>
                )}
              </div>
              {unreadNotificationsCount > 0 && (
                <button
                  type="button"
                  onClick={markAllNotificationsRead}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-coffee hover:text-espresso transition-colors cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t('common.markAllRead')}</span>
                </button>
              )}
            </div>

            {latest.length === 0 ? (
              <div className="p-6 text-center space-y-1">
                <p className="text-sm font-medium text-espresso">{t('notif.emptyTitle')}</p>
                <p className="text-xs text-espresso-soft leading-relaxed">{t('notif.emptyDesc')}</p>
              </div>
            ) : (
              <ul className="divide-y divide-beige-deep/65 max-h-[320px] overflow-y-auto">
                {latest.map((item) => {
                  const Icon = CATEGORY_ICONS[item.category];
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleOpenItem(item)}
                        className={`w-full px-4 py-3 text-left flex items-start gap-3 hover:bg-beige/45 transition-colors cursor-pointer ${
                          item.read ? 'opacity-80' : 'bg-cream/65'
                        }`}
                      >
                        <span
                          className={`mt-0.5 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 ${
                            item.read ? 'bg-beige/70 text-espresso-soft' : 'bg-latte/35 text-coffee'
                          }`}
                        >
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-xs font-semibold leading-snug ${item.read ? 'text-espresso-muted' : 'text-espresso'}`}>
                              {item.title}
                            </p>
                            {!item.read && (
                              <span
                                aria-label="Unread"
                                className="h-2 w-2 rounded-full bg-coffee shrink-0 mt-1"
                              />
                            )}
                          </div>
                          <p className="text-[11px] text-espresso-soft mt-0.5 line-clamp-2 leading-relaxed">
                            {item.description}
                          </p>
                          <p className="text-[10px] text-espresso-soft mt-1 tabular-nums">
                            {formatRelativeTime(item.timestamp)}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="px-4 py-2.5 border-t border-beige-deep/75 bg-cream/70">
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  navigate('notifications');
                }}
                className="w-full py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors cursor-pointer"
              >
                {t('notif.viewAll')}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
