import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertCircle,
  Calculator,
  Check,
  Download,
  Info,
  PlayCircle,
  Receipt,
  X,
} from 'lucide-react';
import { ASSET_PATHS, LICENCE_SERVICES, VEHICLE_CLASSES } from '../data/officialData';
import { useApp } from '../context/AppContext';
import type { PaymentRecord } from '../types/driveease';
import { SafeImage } from '../components/ui/SafeImage';
import { StatusIndicator } from '../components/ui/StatusIndicator';
import { AuthPromptCard, DataErrorBanner } from '../components/auth/AuthPromptCard';
import { CardListSkeleton } from '../components/ui/SkeletonCards';

export function PaymentsPage() {
  const {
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
  } = useApp();

  const [selectedReceipt, setSelectedReceipt] = useState<PaymentRecord | null>(null);
  const [statusFilter, setStatusFilter] = useState<'All' | 'Successful' | 'Pending' | 'Failed'>('All');

  const visiblePayments =
    statusFilter === 'All' ? allPayments : allPayments.filter((p) => p.status === statusFilter);

  // Interactive Indicative Fee Estimator state
  const [estServiceId, setEstServiceId] = useState(activeApplication?.serviceId || 'new-dl');
  const [estClasses, setEstClasses] = useState<string[]>(['LMV']);
  const [includeSpeedPost, setIncludeSpeedPost] = useState(true);

  const estService = LICENCE_SERVICES.find((s) => s.id === estServiceId) || LICENCE_SERVICES[1];
  const classCount = Math.max(1, estClasses.length);
  const perClassFee = estService.category === 'learners' ? 150 : estService.category === 'driving' ? 300 : estService.estimatedBaseFee;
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

  const downloadReceiptSummary = (receipt: PaymentRecord) => {
    const lines = [
      'DriveEase — Demonstration Receipt Summary',
      'NOTE: NOT an official government payment receipt.',
      '----------------------------------------------',
      `Reference: ${receipt.referenceNumber}`,
      `Date: ${receipt.date}`,
      `Status: ${receipt.status} (Demo)`,
      `Method: ${receipt.method}`,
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
            Estimate indicative statutory charges, inspect sample receipt summaries, and review payment recovery steps before paying on Parivahan.
          </p>
          <div className="pt-1">
            <button
              onClick={() => navigate('appointments')}
              className="px-4 py-2 rounded-xl border border-latte text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
            >
              Go to Appointments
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
          description="Demo payment logs are strictly for preview and never charge real funds."
        />
      )}

      {/* Honest Prototype Notice */}
      <div className="rounded-xl bg-beige/65 border border-latte/45 px-4 py-3 flex items-start gap-2.5 text-xs text-espresso-muted leading-relaxed">
        <Info className="h-4 w-4 text-coffee mt-0.5 shrink-0" aria-hidden="true" />
        <span>
          <strong className="font-semibold text-espresso">Demonstration workspace:</strong> Real fee payments take place exclusively through the official Parivahan / Sarathi gateway. DriveEase never charges real funds or simulates a real-world payment confirmation.
        </span>
      </div>

      {/* Interactive Fee Estimator */}
      <section className="rounded-[24px] bg-cream-light/95 border border-beige-deep/85 p-6 sm:p-8 shadow-warm-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-beige-deep/70">
          <div className="flex items-center gap-3">
            <span className="h-10 w-10 rounded-xl bg-beige flex items-center justify-center text-coffee">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-2xl font-semibold text-espresso">
                Interactive fee estimator
              </h2>
              <p className="text-xs sm:text-sm text-espresso-muted">
                Toggle service and vehicle classes to preview indicative CMVR charges.
              </p>
            </div>
          </div>

          {activeApplication && (
            <div className="flex flex-wrap gap-2">
              <button
                onClick={() => recordDemoPayment(activeApplication.id, 'Successful')}
                className="px-3.5 py-2 rounded-xl bg-coffee text-cream-light text-xs font-medium hover:bg-coffee-dark transition-colors whitespace-nowrap"
              >
                Generate Demo Receipt
              </button>
              <button
                onClick={() => recordDemoPayment(activeApplication.id, 'Failed')}
                className="px-3.5 py-2 rounded-xl border border-latte text-espresso text-xs font-medium hover:bg-beige/60 transition-colors whitespace-nowrap"
              >
                Simulate Failed State
              </button>
            </div>
          )}
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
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
              Switch on Demo Workspace to inspect example Successful, Pending, and Failed payment states, receipt summaries, and retry guidance.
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
            {visiblePayments.map((pay) => (
              <div
                key={pay.id}
                className="rounded-[20px] bg-cream-light border border-beige-deep/85 p-5 sm:p-6 doc-stack-card flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="font-mono text-sm font-medium text-espresso tabular-nums">
                      {pay.referenceNumber}
                    </span>
                    <StatusIndicator status={`${pay.status}${pay.isDemo ? ' (Demo)' : ''}`} />
                    {pay.isDemo && (
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-coffee">
                        Demo Data
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-espresso-muted">
                    {pay.date} · {pay.method}
                  </p>
                  <p className="text-xs text-espresso-soft leading-relaxed max-w-xl">
                    {pay.note}
                  </p>
                </div>

                <div className="flex items-center gap-4 shrink-0">
                  <span className="font-mono text-lg font-semibold text-espresso tabular-nums">
                    ₹{pay.totalAmount.toFixed(2)}
                  </span>
                  <button
                    onClick={() => setSelectedReceipt(pay)}
                    className="px-4 py-2 rounded-xl border border-latte text-xs sm:text-sm font-medium text-espresso hover:bg-beige/60 transition-colors whitespace-nowrap"
                  >
                    {pay.status === 'Failed' ? 'Recovery Guide' : 'View Receipt'}
                  </button>
                </div>
              </div>
            ))}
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
                <div className="rounded-xl bg-[#f8e8e4] p-4 text-xs text-[#7c3022] leading-relaxed">
                  <p className="font-semibold mb-1">Recommended next steps on a real portal:</p>
                  <ol className="list-decimal list-inside space-y-1">
                    <li>Check your bank SMS or statement to confirm whether money was debited.</li>
                    <li>Wait 20–30 minutes and run official payment status verification.</li>
                    <li>Retry payment only after confirming the previous attempt failed with no debit.</li>
                  </ol>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3">
              <button
                onClick={() => downloadReceiptSummary(selectedReceipt)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-coffee text-cream-light text-xs sm:text-sm font-medium hover:bg-coffee-dark transition-colors"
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
