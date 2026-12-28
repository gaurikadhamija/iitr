import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Calculator,
  Check,
  Clock,
  Download,
  Info,
  PlayCircle,
  Receipt,
  RefreshCw,
  ShieldCheck,
  X,
} from 'lucide-react';
import { ASSET_PATHS, LICENCE_SERVICES, VEHICLE_CLASSES } from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { PaymentRecord, PaymentStatus } from '../types/driveease';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

const DEMO_PAYMENT_METHODS = [
  'UPI (Demo)',
  'Debit Card (Demo)',
  'Net Banking (Demo)',
] as const;

export function PaymentsPage() {
  const {
    allApplications,
    allPayments,
    activeApplication,
    recordDemoPayment,
    isDemoMode,
    setDemoMode,
    navigate,
    authReady,
    user,
    isDataLoading,
    dataError,
    retryLoadData,
    pushToast,
  } = useApp();

  const [selectedReceipt, setSelectedReceipt] = useState<PaymentRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Successful' | 'Pending' | 'Failed'>('All');
  const [selectedMethod, setSelectedMethod] = useState<string>(DEMO_PAYMENT_METHODS[0]);
  const [targetAppId, setTargetAppId] = useState<string>(activeApplication?.id || '');
  const [duplicateAlert, setDuplicateAlert] = useState<string | null>(null);

  const effectiveApp = useMemo(() => {
    if (targetAppId) {
      const found = allApplications.find((a) => a.id === targetAppId);
      if (found) return found;
    }
    return activeApplication || allApplications[0] || null;
  }, [allApplications, activeApplication, targetAppId]);

  const appById = useMemo(() => {
    const map = new Map(allApplications.map((a) => [a.id, a]));
    return map;
  }, [allApplications]);

  const paidAppIds = useMemo(() => {
    const set = new Set<string>();
    for (const p of allPayments) {
      if (p.status === 'Successful') set.add(p.applicationId);
    }
    return set;
  }, [allPayments]);

  const effectiveAppAlreadyPaid = effectiveApp ? paidAppIds.has(effectiveApp.id) : false;

  const visiblePayments =
    statusFilter === 'All' ? allPayments : allPayments.filter((p) => p.status === statusFilter);

  // Interactive Indicative Fee Estimator state
  const [estServiceId, setEstServiceId] = useState(effectiveApp?.serviceId || 'new-dl');
  const [estClasses, setEstClasses] = useState<string[]>(['LMV']);
  const [includeSpeedPost, setIncludeSpeedPost] = useState(true);

  const estService = LICENCE_SERVICES.find((s) => s.id === estServiceId) || LICENCE_SERVICES[1];
  const classCount = Math.max(1, estClasses.length);
  const perClassFee =
    estService.category === 'learners'
      ? 150
      : estService.category === 'driving'
        ? 300
        : estService.estimatedBaseFee;
  const statutorySubtotal =
    estService.category === 'learners' || estService.category === 'driving'
      ? perClassFee * classCount
      : estService.estimatedBaseFee;
  const form7SmartCard = estService.category === 'learners' ? 50 : 200;
  const speedPostIndicative = includeSpeedPost && estService.category !== 'learners' ? 50 : 0;
  const estimatedTotal = statutorySubtotal + form7SmartCard + speedPostIndicative;

  const toggleClass = (code: string) => {
    setEstClasses((prev) =>
      prev.includes(code)
        ? prev.length > 1
          ? prev.filter((c) => c !== code)
          : prev
        : [...prev, code]
    );
  };

  const handleSimulatedPayment = (
    applicationId: string,
    outcome: PaymentStatus,
    retryOfId?: string
  ) => {
    setDuplicateAlert(null);
    const result = recordDemoPayment(applicationId, outcome, {
      method: selectedMethod,
      retryOfId,
    });
    if (result.blockedDuplicate) {
      const app = appById.get(applicationId);
      setDuplicateAlert(
        `Duplicate-payment protection blocked a second successful simulated payment for ${app?.referenceNumber || 'this application'}. Verify the existing receipt before attempting another charge.`
      );
      return false;
    }
    return Boolean(result.record);
  };

  const downloadReceiptSummary = (receipt: PaymentRecord) => {
    const lines = [
      'DriveEase — Demonstration Receipt Summary',
      'NOTE: NOT an official government payment receipt.',
      '----------------------------------------------',
      `Reference: ${receipt.referenceNumber}`,
      `Date: ${receipt.date}`,
      `Status: ${receipt.status} (Demo)`,
      `Method: ${receipt.method}`,
      ...(receipt.retryOfId ? [`Retry of Record: ${receipt.retryOfId}`] : []),
      '',
      'Fee Breakdown:',
      ...receipt.items.map((i) => `- ${i.label}: Rs. ${i.amount} (${i.statutoryRef})`),
      '',
      `Total: Rs. ${receipt.totalAmount}`,
      '',
      receipt.note,
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${receipt.referenceNumber}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div id="tour-payments" className="space-y-8">
      {/* Header Banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center rounded-[26px] border border-latte/60 bg-cream-light/90 overflow-hidden shadow-warm-sm">
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-10 space-y-3">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-espresso">
            Payments &amp; Fee Guide
          </h1>
          <p className="text-sm sm:text-base text-espresso-muted leading-relaxed max-w-xl">
            Estimate indicative statutory charges, simulate Successful, Pending, or Failed payment outcomes, and test safe Retry Payment recovery without risking real funds.
          </p>
          <div className="pt-1 flex flex-wrap gap-2.5">
            <button
              onClick={() => navigate('appointments')}
              className="px-4 py-2 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
            >
              Go to Appointments
            </button>
            <button
              onClick={() => navigate('journey')}
              className="px-4 py-2 rounded-xl bg-beige/70 text-sm font-medium text-espresso hover:bg-beige transition-colors whitespace-nowrap"
            >
              Check Licence Journey
            </button>
          </div>
        </div>
        <div className="hidden lg:block lg:col-span-5 h-full min-h-[210px] bg-beige">
          <SafeImage
            src={ASSET_PATHS.dlCard}
            alt="3D smart driving licence card illustration"
            fallbackTitle="Fee Guide"
            className="h-full w-full object-cover"
          />
        </div>
      </div>

      {dataError && <DataErrorBanner message={dataError} onRetry={() => void retryLoadData()} />}

      {authReady && !user && (
        <AuthPromptCard
          compact
          title="Save demo receipt summaries to your account"
          description="Simulated payment logs are strictly for UX testing and never charge real funds."
        />
      )}

      {/* Honest Prototype Notice */}
      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold text-espresso">Simulated payment workspace:</strong> Real fee payments take place exclusively through the official Parivahan / Sarathi gateway. DriveEase never charges real money — all outcomes below are safe demonstrations with duplicate-payment protection and timeline sync.
        </span>
      </div>

      {duplicateAlert && (
        <div
          role="alert"
          className="rounded-xl border border-[#b57a2e]/45 bg-[#fcf3e2] px-4 py-3.5 flex items-start justify-between gap-3 text-xs sm:text-sm text-[#6d4512]"
        >
          <div className="flex items-start gap-2.5">
            <ShieldCheck className="h-4 w-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>{duplicateAlert}</span>
          </div>
          <button
            type="button"
            onClick={() => setDuplicateAlert(null)}
            aria-label="Dismiss duplicate payment warning"
            className="p-1 rounded-lg hover:bg-[#e8d5b3]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Interactive Fee Estimator + Simulated Checkout */}
      <section className="rounded-[24px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-beige-deep/70">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-xl bg-beige flex items-center justify-center text-coffee">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-espresso">
                Interactive fee estimator &amp; recovery simulator
              </h2>
              <p className="text-xs sm:text-sm text-espresso-muted">
                Preview indicative CMVR charges and test how DriveEase handles payment outcomes.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Controls */}
          <div className="lg:col-span-7 space-y-5">
            <label className="flex flex-col gap-1.5 text-sm font-medium text-espresso">
              <span>Service Type</span>
              <select
                value={estServiceId}
                onChange={(e) => setEstServiceId(e.target.value)}
                className="rounded-xl bg-cream border border-latte px-4 py-2.5 text-sm text-espresso focus:outline-coffee"
              >
                {LICENCE_SERVICES.map((svc) => (
                  <option key={svc.id} value={svc.id}>{svc.name}</option>
                ))}
              </select>
            </label>

            <div>
              <p className="text-sm font-medium text-espresso mb-2.5">Vehicle Class(es)</p>
              <div className="flex flex-wrap gap-2">
                {VEHICLE_CLASSES.slice(0, 3).map((vc) => {
                  const active = estClasses.includes(vc.code);
                  return (
                    <button
                      key={vc.code}
                      type="button"
                      onClick={() => toggleClass(vc.code)}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors ${
                        active
                          ? 'bg-coffee text-cream-light border-coffee'
                          : 'bg-cream text-espresso-muted border-beige-deep hover:border-latte'
                      }`}
                    >
                      {active && <Check className="h-3.5 w-3.5" />}
                      <span>{vc.code}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {estService.category !== 'learners' && (
              <label className="flex items-center gap-3 cursor-pointer text-sm text-espresso">
                <input
                  type="checkbox"
                  checked={includeSpeedPost}
                  onChange={(e) => setIncludeSpeedPost(e.target.checked)}
                  className="h-4 w-4 accent-coffee rounded"
                />
                <span>Include indicative Speed Post card dispatch (₹50)</span>
              </label>
            )}

            {/* Simulated Scenario Panel */}
            {effectiveApp && (
              <div className="pt-4 border-t border-beige-deep/70 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-coffee">
                    Simulated Payment Test Controls
                  </p>
                  <span className="text-[11px] text-espresso-soft">
                    No real money charged
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="flex flex-col gap-1 text-xs font-medium text-espresso">
                    <span>Linked Application</span>
                    <select
                      value={effectiveApp.id}
                      onChange={(e) => {
                        setTargetAppId(e.target.value);
                        setDuplicateAlert(null);
                      }}
                      className="rounded-xl bg-cream border border-beige-deep px-3 py-2 text-xs text-espresso focus:outline-coffee"
                    >
                      {allApplications.map((app) => (
                        <option key={app.id} value={app.id}>
                          {app.referenceNumber} · {app.serviceName}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1 text-xs font-medium text-espresso">
                    <span>Simulated Method</span>
                    <select
                      value={selectedMethod}
                      onChange={(e) => setSelectedMethod(e.target.value)}
                      className="rounded-xl bg-cream border border-beige-deep px-3 py-2 text-xs text-espresso focus:outline-coffee"
                    >
                      {DEMO_PAYMENT_METHODS.map((m) => (
                        <option key={m} value={m}>{m}</option>
                      ))}
                    </select>
                  </label>
                </div>

                {effectiveAppAlreadyPaid && (
                  <p className="rounded-xl bg-[#e7f2e5] border border-[#3e6b3b]/25 px-3.5 py-2 text-xs text-[#2d522b] flex items-center gap-2">
                    <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>
                      A successful simulated payment already exists for <strong>{effectiveApp.referenceNumber}</strong>. Duplicate-payment protection is active.
                    </span>
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSimulatedPayment(effectiveApp.id, 'Successful')}
                    className="px-3.5 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                  >
                    Simulate Successful Payment
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulatedPayment(effectiveApp.id, 'Pending')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#b57a2e]/45 bg-[#fcf3e2] text-[#6d4512] text-xs font-medium hover:bg-[#f6e8cb] transition-colors whitespace-nowrap"
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Simulate Pending</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulatedPayment(effectiveApp.id, 'Failed')}
                    className="px-3.5 py-2 rounded-xl border border-[#a8422d]/35 bg-[#f8e8e4] text-[#7c3022] text-xs font-medium hover:bg-[#f2dcd6] transition-colors whitespace-nowrap"
                  >
                    Simulate Failed State
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Live Breakdown Summary */}
          <div className="lg:col-span-5 rounded-2xl bg-beige/60 border border-latte/50 p-5 space-y-3 text-sm">
            <div className="flex justify-between gap-3">
              <span className="text-espresso-muted">
                {estService.shortTitle} fee {estService.category === 'learners' || estService.category === 'driving' ? `(${classCount} class${classCount > 1 ? 'es' : ''})` : ''}
              </span>
              <span className="font-mono text-espresso tabular-nums">₹{statutorySubtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-espresso-muted">Smart Card / Form fee</span>
              <span className="font-mono text-espresso tabular-nums">₹{form7SmartCard.toFixed(2)}</span>
            </div>
            {speedPostIndicative > 0 && (
              <div className="flex justify-between gap-3">
                <span className="text-espresso-muted">Indicative Speed Post</span>
                <span className="font-mono text-espresso tabular-nums">₹{speedPostIndicative.toFixed(2)}</span>
              </div>
            )}
            <div className="pt-3 mt-1 border-t border-latte/55 flex items-baseline justify-between gap-3">
              <span className="font-semibold text-espresso">Estimated Total</span>
              <motion.span
                key={estimatedTotal}
                initial={{ opacity: 0.4, scale: 0.94 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.2 }}
                className="font-display text-3xl font-semibold text-coffee tabular-nums"
              >
                ₹{estimatedTotal}
              </motion.span>
            </div>
            <p className="text-[11px] text-espresso-soft leading-relaxed pt-1">
              Indicative only — exact state service charges and late fees are calculated on Parivahan at checkout.
            </p>
          </div>
        </div>
      </section>

      {/* Payment History & Receipts */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-semibold text-espresso">Transactions &amp; receipts</h2>
          {allPayments.length > 0 && (
            <div className="flex items-center gap-1.5 flex-wrap">
              {(['All', 'Successful', 'Pending', 'Failed'] as const).map((tab) => {
                const count =
                  tab === 'All'
                    ? allPayments.length
                    : allPayments.filter((p) => p.status === tab).length;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setStatusFilter(tab)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                      statusFilter === tab
                        ? 'bg-coffee text-cream-light'
                        : 'bg-cream-light text-espresso-muted border border-beige-deep/70 hover:bg-beige/60'
                    }`}
                  >
                    {tab} ({count})
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {isDataLoading ? (
          <CardListSkeleton rows={2} />
        ) : allPayments.length === 0 ? (
          <div className="rounded-[20px] bg-cream-light border border-beige-deep/80 p-8 text-center shadow-warm-sm">
            <Receipt className="h-8 w-8 text-coffee mx-auto mb-3 opacity-80" aria-hidden="true" />
            <p className="font-display text-xl text-espresso">No transactions recorded yet</p>
            <p className="mt-2 text-sm text-espresso-muted max-w-md mx-auto">
              Switch on Demo Workspace or use the simulated payment test controls above to inspect Successful, Pending, and Failed states, receipt summaries, and retry recovery.
            </p>
            {!isDemoMode && (
              <button
                onClick={() => setDemoMode(true)}
                className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
              >
                <PlayCircle className="h-4 w-4 text-coffee" aria-hidden="true" />
                <span>Load Sample Receipts</span>
              </button>
            )}
          </div>
        ) : visiblePayments.length === 0 ? (
          <div className="rounded-[20px] bg-cream-light border border-beige-deep/80 p-8 text-center shadow-warm-sm">
            <p className="font-display text-xl text-espresso">No {statusFilter.toLowerCase()} transactions</p>
            <button
              onClick={() => setStatusFilter('All')}
              className="mt-4 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors"
            >
              Show All Transactions
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {visiblePayments.map((pay) => {
              const linkedApp = appById.get(pay.applicationId);
              const alreadyPaid = paidAppIds.has(pay.applicationId);

              return (
                <div
                  key={pay.id}
                  className="rounded-[20px] bg-cream-light border border-beige-deep/85 p-5 sm:p-6 doc-stack-card flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-medium text-espresso tabular-nums">
                        {pay.referenceNumber}
                      </span>
                      <StatusIndicator status={`${pay.status}${pay.isDemo ? ' (Demo)' : ''}`} />
                      {pay.retryOfId && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded bg-beige text-coffee">
                          Retry Attempt
                        </span>
                      )}
                      {pay.isDemo && (
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-coffee">
                          Simulated
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-espresso-muted">
                      {pay.date} · {pay.method}
                      {linkedApp ? ` · ${linkedApp.referenceNumber} (${linkedApp.serviceName})` : ''}
                    </p>
                    <p className="text-xs text-espresso-soft leading-relaxed max-w-2xl">
                      {pay.note}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <span className="font-mono text-lg font-semibold text-espresso tabular-nums mr-1">
                      ₹{pay.totalAmount.toFixed(2)}
                    </span>

                    {pay.status === 'Failed' && !alreadyPaid && (
                      <button
                        type="button"
                        onClick={() => handleSimulatedPayment(pay.applicationId, 'Successful', pay.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
                      >
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Retry Payment</span>
                      </button>
                    )}

                    {pay.status === 'Failed' && alreadyPaid && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2d522b] px-2.5 py-1 rounded-lg bg-[#e7f2e5]">
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Recovered</span>
                      </span>
                    )}

                    {pay.status === 'Pending' && !alreadyPaid && (
                      <button
                        type="button"
                        onClick={() =>
                          pushToast({
                            tone: 'info',
                            title: 'Status check simulated',
                            description: 'On the real portal, wait 20–30 minutes and check bank debit status before retrying.',
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#b57a2e]/45 bg-[#fcf3e2] text-[#6d4512] text-xs font-medium hover:bg-[#f6e8cb] transition-colors whitespace-nowrap"
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Verify Status</span>
                      </button>
                    )}

                    <button
                      onClick={() => setSelectedReceipt(pay)}
                      className="px-4 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                    >
                      {pay.status === 'Failed' ? 'Recovery Guide' : 'View Receipt'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recovery guidance strip */}
      <section className="rounded-[20px] bg-beige/60 border border-beige-deep/80 p-5 sm:p-6 flex items-start gap-3">
        <AlertCircle className="h-5 w-5 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <div className="text-sm text-espresso-muted leading-relaxed">
          <p className="font-semibold text-espresso mb-1">If a real Parivahan payment looks stuck</p>
          <p>
            Never pay a second time immediately after a bank debit. Use the official Fee Payment Verification option with your application number and bank reference to reconcile the pending transaction before attempting another payment.
          </p>
        </div>
      </section>

      {/* Receipt / Failure Modal */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="receipt-modal-title">
          <div onClick={() => setSelectedReceipt(null)} className="absolute inset-0 bg-espresso/45 backdrop-blur-[2px]" />
          <div className="relative w-full max-w-lg rounded-2xl bg-cream-light border border-latte/65 p-6 sm:p-7 shadow-warm-lg">
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-beige-deep/70">
              <div>
                <p className="text-xs text-espresso-soft">Demonstration Summary · Not an Official Receipt</p>
                <h2 id="receipt-modal-title" className="mt-1 font-display text-2xl font-semibold text-espresso">
                  {selectedReceipt.status === 'Failed' ? 'Payment recovery guidance' : 'Sample receipt summary'}
                </h2>
              </div>
              <button
                onClick={() => setSelectedReceipt(null)}
                aria-label="Close receipt"
                className="p-1.5 rounded-lg text-espresso-soft hover:bg-beige/60"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-4 text-sm">
              <div className="flex justify-between">
                <span className="text-espresso-soft">Reference</span>
                <span className="font-mono font-medium text-espresso tabular-nums">{selectedReceipt.referenceNumber}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-espresso-soft">Date</span>
                <span className="text-espresso tabular-nums">{selectedReceipt.date}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-espresso-soft">Method</span>
                <span className="text-espresso">{selectedReceipt.method}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-espresso-soft">Status</span>
                <StatusIndicator status={`${selectedReceipt.status} (Demo)`} />
              </div>

              <div className="pt-3 border-t border-beige-deep/65 space-y-2">
                {selectedReceipt.items.map((item) => (
                  <div key={item.id} className="flex justify-between gap-4">
                    <span className="text-espresso-muted">{item.label}</span>
                    <span className="font-mono text-espresso tabular-nums shrink-0">₹{item.amount.toFixed(2)}</span>
                  </div>
                ))}
                <div className="flex justify-between gap-4 pt-2 border-t border-beige-deep/65 font-semibold text-espresso">
                  <span>Total</span>
                  <span className="font-mono tabular-nums">₹{selectedReceipt.totalAmount.toFixed(2)}</span>
                </div>
              </div>

              {selectedReceipt.status === 'Failed' && (
                <div className="rounded-xl bg-[#f8e8e4] p-4 text-xs text-[#7c3022] leading-relaxed space-y-2">
                  <p className="font-semibold">Recommended next steps on a real portal:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Check your bank SMS or statement to confirm whether money was debited.</li>
                    <li>Wait 20–30 minutes and run official payment status verification.</li>
                    <li>Retry payment only after confirming the previous attempt failed with no debit.</li>
                  </ol>
                  <p className="pt-1 font-medium text-[#5e2318]">
                    Your application draft and uploaded documents remain safely saved during payment recovery.
                  </p>
                </div>
              )}

              {selectedReceipt.status === 'Pending' && (
                <div className="rounded-xl bg-[#fcf3e2] p-4 text-xs text-[#6d4512] leading-relaxed">
                  <p className="font-semibold mb-1">Pending reconciliation notice</p>
                  <p>
                    Do not submit a second payment while this transaction is pending. Duplicate-payment protection keeps your linked application safe from accidental double charging in this demo.
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-end gap-3">
              {selectedReceipt.status === 'Failed' && !paidAppIds.has(selectedReceipt.applicationId) && (
                <button
                  type="button"
                  onClick={() => {
                    const ok = handleSimulatedPayment(
                      selectedReceipt.applicationId,
                      'Successful',
                      selectedReceipt.id
                    );
                    if (ok) setSelectedReceipt(null);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>Retry Payment (Demo)</span>
                </button>
              )}
              <button
                onClick={() => downloadReceiptSummary(selectedReceipt)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-latte text-espresso text-xs sm:text-sm font-medium hover:bg-beige/60 transition-colors"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Download Summary</span>
              </button>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="px-4 py-2 rounded-xl border border-beige-deep text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
