import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Check,
  Copy,
  CreditCard,
  Landmark,
  Lock,
  X,
} from 'lucide-react';
import { formatMoney } from '../lib/pricing';
import type {
  GatewayConfig,
  PaymentPlan,
  PaymentProvider,
  ProjectApplication,
} from '../lib/pricing';

interface PaymentGatewayModalProps {
  application: ProjectApplication;
  gatewayConfig: GatewayConfig;
  onClose: () => void;
  onPaymentComplete: (updated: ProjectApplication) => void;
}

interface BankInstructions {
  bankName: string;
  accountNumber: string;
  accountName: string;
  reference: string;
}

function luhnValid(digits: string): boolean {
  if (!/^\d{13,19}$/.test(digits)) return false;
  let sum = 0;
  let doubleDigit = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let val = Number(digits[i]);
    if (doubleDigit) {
      val *= 2;
      if (val > 9) val -= 9;
    }
    sum += val;
    doubleDigit = !doubleDigit;
  }
  return sum % 10 === 0;
}

function detectCardBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(506|650)/.test(digits)) return 'Verve';
  return 'Card';
}

export function PaymentGatewayModal({
  application,
  gatewayConfig,
  onClose,
  onPaymentComplete,
}: PaymentGatewayModalProps) {
  const [plan, setPlan] = useState<PaymentPlan>('deposit');
  const [provider, setProvider] = useState<PaymentProvider>('paystack');
  const [step, setStep] = useState<'select' | 'sandbox_checkout'>('select');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [reference, setReference] = useState('');
  const [bankInfo, setBankInfo] = useState<BankInstructions | null>(null);
  const [copied, setCopied] = useState(false);

  // Local test-mode card state (never sent raw to server; only brand & last 4 digits sent)
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [cardHolder, setCardHolder] = useState(application.applicantName);

  const amountDue =
    plan === 'full' ? application.fullPaymentAmount : application.depositAmount;
  const isLiveSelected =
    (provider === 'paystack' && gatewayConfig.paystackLive) ||
    (provider === 'stripe' && gatewayConfig.stripeLive);

  const handleInitialize = async () => {
    setError(null);
    setLoading(true);
    try {
      const response = await fetch('/api/payments/initialize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicationId: application.id,
          provider,
          plan,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'Unable to start payment session.');
        return;
      }

      if (data.mode === 'live' && data.authorizationUrl) {
        window.location.assign(data.authorizationUrl);
        return;
      }

      setReference(data.reference);
      setBankInfo(data.bankInstructions || null);
      setStep('sandbox_checkout');
    } catch {
      setError('Network error initializing payment gateway.');
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmSandboxPayment = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    let cardBrand = 'Bank Transfer';
    let last4: string | undefined;

    if (provider !== 'bank_transfer') {
      const digits = cardNumber.replace(/\D/g, '');
      if (!luhnValid(digits)) {
        setError('Please enter a valid card number (or use the Test Card button below).');
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(expiry.trim())) {
        setError('Enter expiration date in MM/YY format.');
        return;
      }
      if (!/^\d{3,4}$/.test(cvv.trim())) {
        setError('Enter a valid 3 or 4 digit security code.');
        return;
      }
      cardBrand = detectCardBrand(digits);
      last4 = digits.slice(-4);
    }

    setLoading(true);
    try {
      const response = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reference,
          cardBrand,
          last4,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.application) {
        setError(data.error || 'Payment verification failed.');
        return;
      }
      onPaymentComplete(data.application as ProjectApplication);
    } catch {
      setError('Unable to verify payment right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const fillTestCard = () => {
    setCardNumber('4242 4242 4242 4242');
    setExpiry('12/29');
    setCvv('424');
    setCardHolder(application.applicantName);
    setError(null);
  };

  const handleCopyAccount = async () => {
    if (!bankInfo?.accountNumber) return;
    try {
      await navigator.clipboard.writeText(bankInfo.accountNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#07110C]/70 backdrop-blur-xs no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="checkout-title"
    >
      <div className="w-full max-w-xl max-h-[90vh] overflow-y-auto bg-white dark:bg-[#0D1C14] rounded-xl border border-[#DCE7DF] dark:border-[#1D3327] shadow-xl">
        <div className="px-6 py-5 border-b border-[#DCE7DF] dark:border-[#1D3327] flex items-center justify-between gap-4">
          <div>
            <h2
              id="checkout-title"
              className="font-display text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]"
            >
              Payment Gateway Checkout
            </h2>
            <p className="mt-0.5 text-xs font-mono text-[#556B5E] dark:text-[#8DA596]">
              {application.id} · {application.projectTitle}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close checkout"
            className="w-9 h-9 flex items-center justify-center rounded-md text-[#556B5E] hover:text-[#0C1F15] dark:text-[#8DA596] dark:hover:text-[#EEF5F0] hover:bg-[#F1F6F3] dark:hover:bg-[#162C20] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {step === 'select' ? (
            <>
              <div>
                <p className="text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-3">
                  1. Choose payment schedule
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPlan('deposit')}
                    className={`p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                      plan === 'deposit'
                        ? 'border-[#116943] dark:border-[#28B376] bg-[#F2F9F5] dark:bg-[#11261B]'
                        : 'border-[#DCE7DF] dark:border-[#1D3327] hover:bg-[#F9FCFA] dark:hover:bg-[#102218]'
                    }`}
                  >
                    <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">50% Deposit</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                      {formatMoney(application.depositAmount, application.currency)}
                    </p>
                    <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                      Balance due before handoff
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPlan('full')}
                    className={`p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                      plan === 'full'
                        ? 'border-[#116943] dark:border-[#28B376] bg-[#F2F9F5] dark:bg-[#11261B]'
                        : 'border-[#DCE7DF] dark:border-[#1D3327] hover:bg-[#F9FCFA] dark:hover:bg-[#102218]'
                    }`}
                  >
                    <p className="text-xs text-[#116943] dark:text-[#55CA92] font-medium">
                      Full Payment · Save 5%
                    </p>
                    <p className="mt-1 font-mono text-lg font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                      {formatMoney(application.fullPaymentAmount, application.currency)}
                    </p>
                    <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                      Saves {formatMoney(application.fullDiscountAmount, application.currency)}
                    </p>
                  </button>
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-3">
                  2. Select payment gateway
                </p>
                <div className="space-y-2.5">
                  <button
                    type="button"
                    onClick={() => setProvider('paystack')}
                    className={`w-full flex items-center justify-between gap-4 p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                      provider === 'paystack'
                        ? 'border-[#116943] dark:border-[#28B376] bg-[#F2F9F5] dark:bg-[#11261B]'
                        : 'border-[#DCE7DF] dark:border-[#1D3327] hover:bg-[#F9FCFA] dark:hover:bg-[#102218]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <CreditCard className="w-5 h-5 text-[#116943] dark:text-[#55CA92] shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                          Paystack
                        </p>
                        <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                          Cards, USSD, and instant bank channels
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-[#556B5E] dark:text-[#8DA596] whitespace-nowrap">
                      {gatewayConfig.paystackLive ? 'Live' : 'Test Mode'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProvider('stripe')}
                    className={`w-full flex items-center justify-between gap-4 p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                      provider === 'stripe'
                        ? 'border-[#116943] dark:border-[#28B376] bg-[#F2F9F5] dark:bg-[#11261B]'
                        : 'border-[#DCE7DF] dark:border-[#1D3327] hover:bg-[#F9FCFA] dark:hover:bg-[#102218]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Lock className="w-5 h-5 text-[#116943] dark:text-[#55CA92] shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                          Stripe Checkout
                        </p>
                        <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                          International Visa, Mastercard, and Amex
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-[#556B5E] dark:text-[#8DA596] whitespace-nowrap">
                      {gatewayConfig.stripeLive ? 'Live' : 'Test Mode'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setProvider('bank_transfer')}
                    className={`w-full flex items-center justify-between gap-4 p-4 text-left rounded-lg border transition-colors cursor-pointer ${
                      provider === 'bank_transfer'
                        ? 'border-[#116943] dark:border-[#28B376] bg-[#F2F9F5] dark:bg-[#11261B]'
                        : 'border-[#DCE7DF] dark:border-[#1D3327] hover:bg-[#F9FCFA] dark:hover:bg-[#102218]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <Landmark className="w-5 h-5 text-[#116943] dark:text-[#55CA92] shrink-0" />
                      <div>
                        <p className="text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                          Escrow Bank Transfer
                        </p>
                        <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                          Dedicated virtual account reference
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-[#556B5E] dark:text-[#8DA596] whitespace-nowrap">
                      Wire
                    </span>
                  </button>
                </div>
              </div>

              {!isLiveSelected && provider !== 'bank_transfer' && (
                <p className="text-xs text-[#556B5E] dark:text-[#8DA596] leading-relaxed">
                  Running in interactive test mode because live{' '}
                  {provider === 'paystack' ? 'PAYSTACK_SECRET_KEY' : 'STRIPE_SECRET_KEY'} is not
                  configured on the server. Add the key in environment secrets to enable live hosted
                  checkout redirects.
                </p>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg border border-[#F1C7C3] dark:border-[#5D2320] bg-[#FEF3F2] dark:bg-[#1E0F0E] text-sm text-[#B42318] dark:text-[#F97066]"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-4 border-t border-[#DCE7DF] dark:border-[#1D3327] flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">Amount due today</p>
                  <p className="font-mono text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                    {formatMoney(amountDue, application.currency)}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={loading}
                  onClick={handleInitialize}
                  className="px-6 py-3 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] disabled:opacity-60 text-white dark:bg-[#28B376] dark:hover:bg-[#34C686] dark:text-[#05130C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {loading ? 'Connecting...' : 'Continue to Payment'}
                </button>
              </div>
            </>
          ) : (
            <form onSubmit={handleConfirmSandboxPayment} className="space-y-5">
              <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#DCE7DF] dark:border-[#1D3327]">
                <div>
                  <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                    {provider === 'paystack'
                      ? 'Paystack Test Mode'
                      : provider === 'stripe'
                      ? 'Stripe Test Mode'
                      : 'Escrow Virtual Account'}
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-[#425449] dark:text-[#A4B9AC]">
                    Ref: {reference}
                  </p>
                </div>
                <p className="font-mono text-xl font-semibold text-[#116943] dark:text-[#55CA92] tabular-nums">
                  {formatMoney(amountDue, application.currency)}
                </p>
              </div>

              {provider === 'bank_transfer' && bankInfo ? (
                <div className="p-4 rounded-lg bg-[#F6FAF7] dark:bg-[#0A1610] border border-[#DCE7DF] dark:border-[#1D3327] space-y-3 text-sm">
                  <div className="flex justify-between gap-4">
                    <span className="text-[#556B5E] dark:text-[#8DA596]">Bank</span>
                    <span className="font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                      {bankInfo.bankName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-4 items-center">
                    <span className="text-[#556B5E] dark:text-[#8DA596]">Account Number</span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                        {bankInfo.accountNumber}
                      </span>
                      <button
                        type="button"
                        onClick={handleCopyAccount}
                        aria-label="Copy account number"
                        className="p-1 text-[#116943] dark:text-[#55CA92] hover:bg-[#E8F3EC] dark:hover:bg-[#162C20] rounded cursor-pointer"
                      >
                        {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                  <div className="flex justify-between gap-4">
                    <span className="text-[#556B5E] dark:text-[#8DA596]">Account Name</span>
                    <span className="text-right font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                      {bankInfo.accountName}
                    </span>
                  </div>
                  <p className="pt-2 border-t border-[#DCE7DF] dark:border-[#1D3327] text-xs text-[#556B5E] dark:text-[#8DA596]">
                    Include reference <span className="font-mono">{bankInfo.reference}</span> on your
                    wire memo, then confirm below to issue your receipt.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                      Simulated gateway card form — raw card numbers stay in your browser.
                    </p>
                    <button
                      type="button"
                      onClick={fillTestCard}
                      className="text-xs font-medium text-[#116943] dark:text-[#55CA92] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Use Test Card
                    </button>
                  </div>

                  <div>
                    <label
                      htmlFor="card-holder"
                      className="block text-xs font-medium text-[#425449] dark:text-[#A4B9AC] mb-1.5"
                    >
                      Cardholder Name
                    </label>
                    <input
                      id="card-holder"
                      type="text"
                      required
                      value={cardHolder}
                      onChange={(e) => setCardHolder(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] focus:outline-none focus:ring-2 focus:ring-[#116943]/25"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="card-number"
                      className="block text-xs font-medium text-[#425449] dark:text-[#A4B9AC] mb-1.5"
                    >
                      Card Number
                    </label>
                    <input
                      id="card-number"
                      type="text"
                      inputMode="numeric"
                      required
                      value={cardNumber}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
                        const grouped = raw.replace(/(.{4})/g, '$1 ').trim();
                        setCardNumber(grouped);
                      }}
                      placeholder="4242 4242 4242 4242"
                      className="w-full px-3.5 py-2.5 font-mono text-sm tabular-nums rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] focus:outline-none focus:ring-2 focus:ring-[#116943]/25"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="card-expiry"
                        className="block text-xs font-medium text-[#425449] dark:text-[#A4B9AC] mb-1.5"
                      >
                        Expiry (MM/YY)
                      </label>
                      <input
                        id="card-expiry"
                        type="text"
                        inputMode="numeric"
                        required
                        value={expiry}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/\D/g, '').slice(0, 4);
                          setExpiry(raw.length > 2 ? `${raw.slice(0, 2)}/${raw.slice(2)}` : raw);
                        }}
                        placeholder="12/29"
                        className="w-full px-3.5 py-2.5 font-mono text-sm tabular-nums rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] focus:outline-none focus:ring-2 focus:ring-[#116943]/25"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="card-cvv"
                        className="block text-xs font-medium text-[#425449] dark:text-[#A4B9AC] mb-1.5"
                      >
                        CVV
                      </label>
                      <input
                        id="card-cvv"
                        type="password"
                        inputMode="numeric"
                        required
                        maxLength={4}
                        value={cvv}
                        onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                        placeholder="424"
                        className="w-full px-3.5 py-2.5 font-mono text-sm tabular-nums rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] focus:outline-none focus:ring-2 focus:ring-[#116943]/25"
                      />
                    </div>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2.5 p-3.5 rounded-lg border border-[#F1C7C3] dark:border-[#5D2320] bg-[#FEF3F2] dark:bg-[#1E0F0E] text-sm text-[#B42318] dark:text-[#F97066]"
                >
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <div className="pt-4 border-t border-[#DCE7DF] dark:border-[#1D3327] flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => {
                    setStep('select');
                    setError(null);
                  }}
                  className="px-4 py-2.5 text-sm font-medium rounded-md border border-[#C6D8CC] dark:border-[#244031] text-[#0C1F15] dark:text-[#EEF5F0] hover:bg-[#F1F6F3] dark:hover:bg-[#162C20] transition-colors cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] disabled:opacity-60 text-white dark:bg-[#28B376] dark:hover:bg-[#34C686] dark:text-[#05130C] transition-colors cursor-pointer"
                >
                  <Lock className="w-4 h-4" />
                  {loading
                    ? 'Verifying...'
                    : provider === 'bank_transfer'
                    ? 'Confirm Transfer Sent'
                    : `Pay ${formatMoney(amountDue, application.currency)}`}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
