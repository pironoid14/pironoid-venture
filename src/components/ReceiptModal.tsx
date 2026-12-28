import { CheckCircle2, Printer, X } from 'lucide-react';
import { formatMoney } from '../lib/pricing';
import type { ProjectApplication } from '../lib/pricing';

interface ReceiptModalProps {
  application: ProjectApplication;
  onClose: () => void;
}

export function ReceiptModal({ application, onClose }: ReceiptModalProps) {
  const payment = application.payment;
  if (!payment) return null;

  const providerLabel =
    payment.provider === 'paystack'
      ? 'Paystack'
      : payment.provider === 'stripe'
      ? 'Stripe'
      : 'Escrow Bank Transfer';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07110C]/70 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-title"
    >
      <div className="w-full max-w-lg bg-white dark:bg-[#0D1C14] rounded-xl border border-[#DCE7DF] dark:border-[#1D3327] shadow-xl overflow-hidden">
        <div className="px-6 py-5 bg-[#F6FAF7] dark:bg-[#0A1610] border-b border-[#DCE7DF] dark:border-[#1D3327] flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-2 text-[#116943] dark:text-[#55CA92]">
            <CheckCircle2 className="w-5 h-5" />
            <h2 id="receipt-title" className="font-display text-lg font-semibold">
              Payment Confirmed
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close receipt"
            className="w-9 h-9 flex items-center justify-center rounded-md text-[#556B5E] hover:text-[#0C1F15] dark:text-[#8DA596] dark:hover:text-[#EEF5F0] hover:bg-white dark:hover:bg-[#162C20] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="font-display text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
                Verdant Works
              </p>
              <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                Official Engineering Receipt
              </p>
            </div>
            <div className="text-right">
              <p className="font-mono text-xs font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                {payment.receiptNumber}
              </p>
              <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                {new Date(payment.paidAt).toLocaleString('en-US', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
              </p>
            </div>
          </div>

          <div className="p-4 rounded-lg bg-[#F2F9F5] dark:bg-[#11261B] border border-[#DCE7DF] dark:border-[#1D3327]">
            <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">Amount Settled</p>
            <p className="mt-1 font-mono text-3xl font-semibold text-[#116943] dark:text-[#55CA92] tabular-nums">
              {formatMoney(payment.amountPaid, payment.currency)}
            </p>
            <p className="mt-1 text-xs text-[#425449] dark:text-[#A4B9AC]">
              {payment.plan === 'full' ? 'Full payment (5% discount applied)' : '50% mobilization deposit'} ·{' '}
              {providerLabel} ({payment.mode === 'live' ? 'Live' : 'Test Mode'})
            </p>
          </div>

          <dl className="divide-y divide-[#DCE7DF] dark:divide-[#1D3327] text-sm">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#556B5E] dark:text-[#8DA596]">Project</dt>
              <dd className="font-medium text-right text-[#0C1F15] dark:text-[#EEF5F0]">
                {application.projectTitle}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#556B5E] dark:text-[#8DA596]">Client</dt>
              <dd className="text-right text-[#0C1F15] dark:text-[#EEF5F0]">
                {application.applicantName} · {application.company}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#556B5E] dark:text-[#8DA596]">Reference</dt>
              <dd className="font-mono text-[#0C1F15] dark:text-[#EEF5F0]">{payment.reference}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#556B5E] dark:text-[#8DA596]">Method</dt>
              <dd className="text-[#0C1F15] dark:text-[#EEF5F0]">
                {payment.cardBrand || providerLabel}
                {payment.last4 ? ` •••• ${payment.last4}` : ''}
                {payment.bankReference ? ` (${payment.bankReference})` : ''}
              </dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#556B5E] dark:text-[#8DA596]">Remaining Balance</dt>
              <dd className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                {formatMoney(application.balanceRemaining, application.currency)}
              </dd>
            </div>
          </dl>

          <div className="pt-2 flex items-center justify-end gap-3 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md border border-[#C6D8CC] dark:border-[#244031] text-[#0C1F15] dark:text-[#EEF5F0] hover:bg-[#F1F6F3] dark:hover:bg-[#162C20] transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Print Receipt
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2.5 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:text-[#05130C] transition-colors cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
