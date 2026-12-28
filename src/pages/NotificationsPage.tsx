import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCheck,
  CreditCard,
  FileText,
  FolderOpen,
  Info,
  Trash2,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import type { NotificationCategory } from '../types/driveease';

const CATEGORY_ICONS: Record<NotificationCategory, typeof FileText> = {
  applications: FileText,
  documents: FolderOpen,
  payments: CreditCard,
  appointments: Calendar,
};

const CATEGORIES: ('all' | NotificationCategory)[] = [
  'all',
  'applications',
  'documents',
  'payments',
  'appointments',
];

function formatTimestamp(iso: string): string {
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export function NotificationsPage() {
  const {
    notifications,
    unreadNotificationsCount,
    markNotificationRead,
    markAllNotificationsRead,
    deleteNotification,
    navigate,
    t,
  } = useApp();

  const [category, setCategory] = useState<'all' | NotificationCategory>('all');
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (category !== 'all' && n.category !== category) return false;
      if (unreadOnly && n.read) return false;
      return true;
    });
  }, [notifications, category, unreadOnly]);

  return (
    <div className="space-y-8">
      <div className="rounded-[26px] border border-latte/60 bg-cream-light/90 p-6 sm:p-8 lg:p-10 shadow-warm-sm flex flex-col sm:flex-row sm:items-end justify-between gap-5">
        <div className="space-y-2.5 max-w-2xl">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            {t('notif.title')}
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed">
            {t('notif.subtitle')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {unreadNotificationsCount > 0 && (
            <button
              type="button"
              onClick={markAllNotificationsRead}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap cursor-pointer"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t('common.markAllRead')}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => navigate('settings')}
            className="px-4 py-2.5 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap cursor-pointer"
          >
            {t('settings.notifTitle')}
          </button>
        </div>
      </div>

      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 text-xs text-espresso-muted flex items-start gap-2.5 leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          These in-app notifications are generated locally from your actual DriveEase actions (drafts, uploads, simulated payments, and appointments). No real SMS or email alerts are dispatched.
        </span>
      </div>

      {/* Category Tabs + Unread Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 flex-wrap">
          {CATEGORIES.map((cat) => {
            const count =
              cat === 'all'
                ? notifications.length
                : notifications.filter((n) => n.category === cat).length;
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3.5 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-coffee text-cream-light shadow-warm-sm'
                    : 'bg-cream-light text-espresso-muted border border-beige-deep/75 hover:bg-beige/60 hover:text-espresso'
                }`}
              >
                {t(`notif.cat.${cat}`)} ({count})
              </button>
            );
          })}
        </div>

        <label className="inline-flex items-center gap-2 text-xs sm:text-sm text-espresso cursor-pointer self-start sm:self-auto">
          <input
            type="checkbox"
            checked={unreadOnly}
            onChange={(e) => setUnreadOnly(e.target.checked)}
            className="h-4 w-4 accent-coffee rounded cursor-pointer"
          />
          <span>{t('common.unreadOnly')} ({unreadNotificationsCount})</span>
        </label>
      </div>

      {filtered.length === 0 ? (
        <section className="rounded-[22px] bg-cream-light border border-beige-deep/85 p-10 text-center shadow-warm-sm space-y-3">
          <span className="h-12 w-12 rounded-2xl bg-beige/75 text-coffee flex items-center justify-center mx-auto">
            <Bell className="h-6 w-6" aria-hidden="true" />
          </span>
          <h2 className="font-display text-2xl font-semibold text-espresso">
            {t('notif.emptyTitle')}
          </h2>
          <p className="text-sm text-espresso-muted max-w-md mx-auto leading-relaxed">
            {t('notif.emptyDesc')}
          </p>
          {(category !== 'all' || unreadOnly) && (
            <button
              type="button"
              onClick={() => {
                setCategory('all');
                setUnreadOnly(false);
              }}
              className="mt-2 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors cursor-pointer"
            >
              Show All Notifications
            </button>
          )}
        </section>
      ) : (
        <ul className="space-y-3">
          {filtered.map((item) => {
            const Icon = CATEGORY_ICONS[item.category];
            return (
              <li
                key={item.id}
                className={`rounded-[20px] border p-5 sm:p-6 transition-all flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  item.read
                    ? 'bg-cream-light/85 border-beige-deep/75'
                    : 'bg-cream-light border-latte shadow-warm-sm'
                }`}
              >
                <div className="flex items-start gap-4 min-w-0 flex-1">
                  <span
                    className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                      item.read ? 'bg-beige/70 text-espresso-soft' : 'bg-coffee text-cream-light'
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-semibold text-espresso leading-snug">
                        {item.title}
                      </h3>
                      {!item.read && (
                        <span className="h-2 w-2 rounded-full bg-coffee shrink-0" aria-label="Unread" />
                      )}
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-beige text-coffee">
                        {t(`notif.cat.${item.category}`)}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-espresso-muted leading-relaxed">
                      {item.description}
                    </p>
                    <p className="text-[11px] text-espresso-soft tabular-nums">
                      {formatTimestamp(item.timestamp)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      markNotificationRead(item.id);
                      navigate(item.actionPage, { applicationId: item.applicationId });
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <span>{item.actionLabel}</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  {!item.read && (
                    <button
                      type="button"
                      onClick={() => markNotificationRead(item.id)}
                      aria-label={t('common.markRead')}
                      title={t('common.markRead')}
                      className="p-2 rounded-xl border border-beige-deep text-espresso-muted hover:text-espresso hover:bg-beige/60 transition-colors cursor-pointer"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deleteNotification(item.id)}
                    aria-label={t('common.delete')}
                    title={t('common.delete')}
                    className="p-2 rounded-xl border border-beige-deep text-espresso-soft hover:text-[#963d2c] hover:bg-[#f8e8e4] transition-colors cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
