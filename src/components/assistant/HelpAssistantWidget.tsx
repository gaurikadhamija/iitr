import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight,
  MessageCircleQuestion,
  Minimize2,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import {
  answerCitizenQuestion,
  getSuggestedQuestions,
  type AssistantContext,
} from '../../lib/helpAssistant';
import type { AssistantAction, AssistantMessage, PageId } from '../../types/driveease';

const PAGE_LABELS: Record<PageId, { en: string; hi: string }> = {
  home: { en: 'Home', hi: 'होम' },
  services: { en: 'Explore Services', hi: 'सेवाएँ देखें' },
  'service-finder': { en: 'Service Finder', hi: 'सेवा खोजक' },
  apply: { en: 'Application Wizard', hi: 'आवेदन विज़ार्ड' },
  applications: { en: 'My Applications', hi: 'मेरे आवेदन' },
  documents: { en: 'Document Centre', hi: 'दस्तावेज़ केंद्र' },
  payments: { en: 'Payments', hi: 'भुगतान' },
  appointments: { en: 'Appointments', hi: 'अपॉइंटमेंट' },
  'rto-assistant': { en: 'RTO Visit Assistant', hi: 'RTO विज़िट सहायक' },
  notifications: { en: 'Notifications', hi: 'सूचनाएँ' },
  journey: { en: 'Licence Journey', hi: 'लाइसेंस यात्रा' },
  help: { en: 'Help & Support', hi: 'सहायता' },
  settings: { en: 'Settings', hi: 'सेटिंग्स' },
};

export function HelpAssistantWidget() {
  const {
    currentPage,
    language,
    activeApplication,
    allApplications,
    allDocuments,
    allPayments,
    allAppointments,
    navigate,
    resumeApplication,
    tourPhase,
    t,
  } = useApp();

  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const assistantCtx: AssistantContext = useMemo(
    () => ({
      currentPage,
      language,
      activeApplication,
      allApplications,
      allDocuments,
      allPayments,
      allAppointments,
    }),
    [
      currentPage,
      language,
      activeApplication,
      allApplications,
      allDocuments,
      allPayments,
      allAppointments,
    ]
  );

  const suggested = useMemo(() => getSuggestedQuestions(assistantCtx), [assistantCtx]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isOpen]);

  // Keep the guided tour unobstructed while spotlighting elements
  if (tourPhase === 'spotlight') return null;

  const handleSend = (raw?: string) => {
    const query = (raw ?? input).trim();
    if (!query) return;

    const nowLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const userMsg: AssistantMessage = {
      id: `usr-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      role: 'user',
      text: query,
      timestamp: nowLabel,
    };
    const replyMsg = answerCitizenQuestion(query, assistantCtx);
    setMessages((prev) => [...prev, userMsg, replyMsg]);
    if (raw === undefined) setInput('');
  };

  const handleAction = (action: AssistantAction) => {
    if (action.page === 'apply' && action.applicationId) {
      resumeApplication(action.applicationId);
    } else {
      navigate(action.page, {
        serviceId: action.serviceId,
        applicationId: action.applicationId,
      });
    }
    setIsOpen(false);
  };

  const contextLabel = PAGE_LABELS[currentPage]?.[language] || currentPage;

  return (
    <div className="no-print fixed bottom-20 right-4 lg:bottom-6 lg:right-6 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <div
          role="dialog"
          aria-label={t('assistant.title')}
          className="flex h-[min(560px,calc(100vh-140px))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-[24px] border border-latte/75 bg-cream-light shadow-warm-lg"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-3 border-b border-beige-deep/80 bg-cream px-4 py-3.5">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-coffee text-cream-light">
                  <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-bold text-espresso">
                    {t('assistant.title')}
                  </h2>
                  <p className="truncate text-[11px] text-espresso-soft">
                    {t('assistant.subtitle')}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {messages.length > 0 && (
                <button
                  type="button"
                  onClick={() => setMessages([])}
                  title={t('assistant.clear')}
                  aria-label={t('assistant.clear')}
                  className="rounded-lg p-1.5 text-espresso-soft hover:bg-beige/70 hover:text-espresso transition-colors"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={t('assistant.minimize')}
                aria-label={t('assistant.minimize')}
                className="rounded-lg p-1.5 text-espresso-soft hover:bg-beige/70 hover:text-espresso transition-colors"
              >
                <Minimize2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label={t('common.close')}
                className="rounded-lg p-1.5 text-espresso-soft hover:bg-beige/70 hover:text-espresso transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Context Bar */}
          <div className="border-b border-beige-deep/60 bg-beige/45 px-4 py-1.5 text-[11px] text-espresso-muted flex items-center justify-between gap-2">
            <span className="truncate">
              <strong className="font-semibold text-espresso">{t('assistant.contextLabel')}:</strong>{' '}
              {contextLabel}
              {activeApplication ? ` · ${activeApplication.referenceNumber}` : ''}
            </span>
          </div>

          {/* Conversation */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {/* Welcome message */}
            <div className="rounded-2xl rounded-tl-md border border-beige-deep/80 bg-white px-3.5 py-3 text-xs text-espresso leading-relaxed">
              {t('assistant.welcome')}
            </div>

            {messages.length === 0 && (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-espresso-soft">
                  {t('assistant.suggestedTitle')}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {suggested.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => handleSend(q)}
                      className="rounded-xl border border-beige-deep bg-cream px-2.5 py-1.5 text-left text-[11px] font-medium text-espresso hover:border-coffee/60 hover:bg-beige/70 transition-colors"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) =>
              msg.role === 'user' ? (
                <div key={msg.id} className="flex justify-end">
                  <div className="max-w-[85%] rounded-2xl rounded-tr-md bg-coffee px-3.5 py-2.5 text-xs text-cream-light leading-relaxed">
                    <p>{msg.text}</p>
                    <p className="mt-1 text-[10px] opacity-75 text-right">{msg.timestamp}</p>
                  </div>
                </div>
              ) : (
                <div key={msg.id} className="flex justify-start">
                  <div className="max-w-[92%] space-y-2.5 rounded-2xl rounded-tl-md border border-beige-deep/85 bg-white px-3.5 py-3 text-xs text-espresso leading-relaxed">
                    <p>{msg.text}</p>

                    {msg.bullets && msg.bullets.length > 0 && (
                      <ul className="space-y-1.5 text-[11px] text-espresso-muted">
                        {msg.bullets.map((b, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-caramel" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    {msg.actions && msg.actions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {msg.actions.map((act, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => handleAction(act)}
                            className="inline-flex items-center gap-1 rounded-lg bg-beige px-2.5 py-1.5 text-[11px] font-semibold text-coffee hover:bg-beige-deep/75 transition-colors"
                          >
                            <span>{act.label}</span>
                            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                          </button>
                        ))}
                      </div>
                    )}

                    {msg.disclaimer && (
                      <p className="border-t border-beige-deep/50 pt-1.5 text-[10px] text-espresso-soft">
                        {msg.disclaimer}
                      </p>
                    )}
                  </div>
                </div>
              )
            )}
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSend();
            }}
            className="border-t border-beige-deep/80 bg-cream px-3.5 py-3 space-y-2"
          >
            <div className="flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t('assistant.placeholder')}
                aria-label={t('assistant.placeholder')}
                className="flex-1 rounded-xl border border-beige-deep bg-white px-3 py-2 text-xs text-espresso placeholder:text-espresso-soft focus:border-coffee focus:outline-none"
              />
              <button
                type="submit"
                disabled={!input.trim()}
                aria-label={t('assistant.send')}
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-coffee text-cream-light hover:bg-coffee-dark disabled:opacity-40 transition-colors"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-[10px] text-espresso-soft leading-snug">
              {t('assistant.disclaimer')}
            </p>
          </form>
        </div>
      )}

      {/* Floating Toggle Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={t('assistant.fabLabel')}
        className="inline-flex items-center gap-2 rounded-full bg-coffee px-4 py-3 text-sm font-semibold text-cream-light shadow-warm-lg hover:bg-coffee-dark focus:outline-none focus:ring-2 focus:ring-coffee/40 transition-transform active:scale-95"
      >
        {isOpen ? (
          <X className="h-4 w-4" aria-hidden="true" />
        ) : (
          <MessageCircleQuestion className="h-4 w-4" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">{t('assistant.fabLabel')}</span>
      </button>
    </div>
  );
}
