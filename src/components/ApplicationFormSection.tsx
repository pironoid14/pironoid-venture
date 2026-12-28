import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import {
  CURRENCIES,
  MAX_APPLICATION_BUDGET,
  MIN_APPLICATION_BUDGET,
  classifyTier,
  computePaymentAmounts,
  formatMoney,
} from '../lib/pricing';
import type { CurrencyCode, ProjectApplication } from '../lib/pricing';

interface ApplicationFormSectionProps {
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  selectedBudgetPreset: number | null;
  onClearBudgetPreset: () => void;
  onApplicationCreated: (app: ProjectApplication) => void;
  onOpenPayment: (app: ProjectApplication) => void;
}

const PROJECT_TYPES = [
  'Custom Web Application',
  'SaaS Platform',
  'E-Commerce Storefront',
  'Fintech / Payments Portal',
  'Operations & ERP Suite',
  'Marketplace Platform',
  'Enterprise Web System',
];

const BUDGET_PRESETS = [
  { label: 'Test Reject', amount: 85_000, isReject: true },
  { label: 'Launch', amount: 450_000, isReject: false },
  { label: 'Growth', amount: 1_600_000, isReject: false },
  { label: 'Scale', amount: 4_200_000, isReject: false },
  { label: 'Enterprise', amount: 8_500_000, isReject: false },
];

export function ApplicationFormSection({
  currency,
  onChangeCurrency,
  selectedBudgetPreset,
  onClearBudgetPreset,
  onApplicationCreated,
  onOpenPayment,
}: ApplicationFormSectionProps) {
  const [applicantName, setApplicantName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [projectTitle, setProjectTitle] = useState('');
  const [projectType, setProjectType] = useState(PROJECT_TYPES[0]);
  const [budgetInput, setBudgetInput] = useState('750000');
  const [timelineWeeks, setTimelineWeeks] = useState('8');
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [decision, setDecision] = useState<ProjectApplication | null>(null);

  useEffect(() => {
    if (selectedBudgetPreset !== null) {
      setBudgetInput(String(selectedBudgetPreset));
      setDecision(null);
      setErrorMessage(null);
      onClearBudgetPreset();
    }
  }, [selectedBudgetPreset, onClearBudgetPreset]);

  const numericBudget = Number(budgetInput.replace(/[^\d]/g, '')) || 0;
  const isBelowMinimum = numericBudget > 0 && numericBudget < MIN_APPLICATION_BUDGET;
  const isAboveMaximum = numericBudget > MAX_APPLICATION_BUDGET;
  const isInRange =
    numericBudget >= MIN_APPLICATION_BUDGET && numericBudget <= MAX_APPLICATION_BUDGET;
  const previewTier = classifyTier(numericBudget);
  const previewAmounts = computePaymentAmounts(numericBudget);
  const shortfall = Math.max(0, MIN_APPLICATION_BUDGET - numericBudget);

  const sliderValue = Math.min(11_000_000, Math.max(50_000, numericBudget || 50_000));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!applicantName.trim() || applicantName.trim().length < 2) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setErrorMessage('Please enter a valid work email address.');
      return;
    }
    if (!projectTitle.trim() || projectTitle.trim().length < 3) {
      setErrorMessage('Please enter a title for your web application.');
      return;
    }
    if (numericBudget <= 0) {
      setErrorMessage('Please enter a valid project budget amount.');
      return;
    }
    if (summary.trim().length < 15) {
      setErrorMessage('Please provide a short project summary (at least 15 characters).');
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch('/api/applications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          applicantName: applicantName.trim(),
          email: email.trim(),
          company: company.trim(),
          projectTitle: projectTitle.trim(),
          projectType,
          budget: numericBudget,
          currency,
          timelineWeeks: Number(timelineWeeks) || 8,
          summary: summary.trim(),
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.application) {
        setErrorMessage(data.error || 'Could not submit application. Please check your entries.');
        return;
      }
      const created = data.application as ProjectApplication;
      setDecision(created);
      onApplicationCreated(created);
    } catch {
      setErrorMessage('Unable to reach the screening server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const applyBudgetPreset = (amount: number) => {
    setBudgetInput(String(amount));
    setDecision(null);
    setErrorMessage(null);
    if (!applicantName.trim()) setApplicantName('Adeola Ogunleye');
    if (!email.trim()) setEmail('adeola@company.example');
    if (!company.trim()) setCompany('Meridian Ventures');
    if (!projectTitle.trim()) {
      setProjectTitle(amount < MIN_APPLICATION_BUDGET ? 'Basic Landing Site' : 'Client Operations Portal');
    }
    if (summary.trim().length < 15) {
      setSummary(
        amount < MIN_APPLICATION_BUDGET
          ? 'Simple brochure website request to verify automatic rejection below the 150,000 minimum threshold.'
          : 'Full-stack web application featuring customer accounts, responsive light and dark UI, and integrated payment checkout.'
      );
    }
  };

  return (
    <section
      id="apply"
      className="bg-[#F6FAF7] dark:bg-[#0A1610] py-20 lg:py-24 border-b border-[#DCE7DF] dark:border-[#1D3327] transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0] [text-wrap:balance]">
              Submit an application for instant budget screening
            </h2>
            <p className="mt-3 text-base text-[#425449] dark:text-[#A4B9AC]">
              Every project is evaluated directly on our server against the{' '}
              <span className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                {formatMoney(MIN_APPLICATION_BUDGET, currency)}
              </span>{' '}
              minimum and{' '}
              <span className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                {formatMoney(MAX_APPLICATION_BUDGET, currency)}
              </span>{' '}
              ceiling.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-lg bg-white dark:bg-[#0F1E16] border border-[#DCE7DF] dark:border-[#1D3327] self-start shrink-0"
            role="group"
            aria-label="Application currency"
          >
            {(['NGN', 'USD', 'GBP'] as CurrencyCode[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeCurrency(code)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currency === code
                    ? 'bg-[#116943] text-white dark:bg-[#28B376] dark:text-[#05130C]'
                    : 'text-[#425449] dark:text-[#96AE9F] hover:text-[#0C1F15] dark:hover:text-[#EEF5F0]'
                }`}
              >
                {CURRENCIES[code].label}
              </button>
            ))}
          </div>
        </div>

        {/* Quick preset bar to try auto-rejection or any tier in one click */}
        <div className="mb-8 flex flex-wrap items-center gap-2">
          <span className="text-xs text-[#556B5E] dark:text-[#8DA596] mr-1">Quick fill:</span>
          {BUDGET_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => applyBudgetPreset(preset.amount)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                preset.isReject
                  ? 'border-[#F1C7C3] dark:border-[#5D2320] text-[#B42318] dark:text-[#F97066] bg-white dark:bg-[#1A0D0C] hover:bg-[#FEF3F2] dark:hover:bg-[#2A1311]'
                  : 'border-[#DCE7DF] dark:border-[#1D3327] text-[#283B30] dark:text-[#CFE0D5] bg-white dark:bg-[#0F1E16] hover:border-[#116943] dark:hover:border-[#28B376]'
              }`}
            >
              {preset.label} · {formatMoney(preset.amount, currency)}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Application Form */}
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-7 bg-white dark:bg-[#0D1C14] rounded-xl border border-[#DCE7DF] dark:border-[#1D3327] p-6 lg:p-8 space-y-6"
            noValidate
          >
            {/* Budget Screening Block */}
            <div className="pb-6 border-b border-[#DCE7DF] dark:border-[#1D3327]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <label
                  htmlFor="budget-input"
                  className="text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0]"
                >
                  Proposed Application Budget ({currency})
                </label>
                <span
                  className={`text-xs font-medium ${
                    isBelowMinimum || isAboveMaximum
                      ? 'text-[#B42318] dark:text-[#F97066]'
                      : isInRange
                      ? 'text-[#116943] dark:text-[#55CA92]'
                      : 'text-[#556B5E] dark:text-[#8DA596]'
                  }`}
                >
                  {isBelowMinimum
                    ? `Below minimum by ${formatMoney(shortfall, currency)} — Auto-Reject`
                    : isAboveMaximum
                    ? 'Exceeds 10,000,000 ceiling — Auto-Decline'
                    : isInRange && previewTier
                    ? `Eligible · ${previewTier.name}`
                    : 'Enter amount'}
                </span>
              </div>

              <div className="relative flex items-center">
                <span className="absolute left-4 font-mono text-base font-medium text-[#556B5E] dark:text-[#8DA596] pointer-events-none">
                  {CURRENCIES[currency].symbol}
                </span>
                <input
                  id="budget-input"
                  type="text"
                  inputMode="numeric"
                  value={numericBudget ? new Intl.NumberFormat('en-US').format(numericBudget) : ''}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^\d]/g, '').slice(0, 9);
                    setBudgetInput(digits);
                    setDecision(null);
                  }}
                  placeholder="750,000"
                  className={`w-full pl-10 pr-4 py-3 font-mono text-lg font-semibold rounded-lg border bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums transition-colors focus:outline-none focus:ring-2 ${
                    isBelowMinimum || isAboveMaximum
                      ? 'border-[#D92D20] dark:border-[#F97066] focus:ring-[#D92D20]/25'
                      : 'border-[#C6D8CC] dark:border-[#244031] focus:border-[#116943] dark:focus:border-[#28B376] focus:ring-[#116943]/20 dark:focus:ring-[#28B376]/25'
                  }`}
                />
              </div>

              <div className="mt-4">
                <input
                  type="range"
                  aria-label="Adjust application budget"
                  min={50_000}
                  max={11_000_000}
                  step={25_000}
                  value={sliderValue}
                  onChange={(e) => {
                    setBudgetInput(e.target.value);
                    setDecision(null);
                  }}
                  className={`w-full h-2 rounded-lg appearance-none cursor-pointer bg-[#E3EDE6] dark:bg-[#193024] ${
                    isBelowMinimum || isAboveMaximum
                      ? 'accent-[#D92D20] dark:accent-[#F97066]'
                      : 'accent-[#116943] dark:accent-[#28B376]'
                  }`}
                />
                <div className="mt-1.5 flex justify-between text-[11px] font-mono text-[#556B5E] dark:text-[#8DA596] tabular-nums">
                  <span>{formatMoney(50_000, currency)}</span>
                  <span className="text-[#116943] dark:text-[#55CA92]">
                    Min {formatMoney(150_000, currency)}
                  </span>
                  <span>Max {formatMoney(10_000_000, currency)}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="applicant-name"
                  className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="applicant-name"
                  type="text"
                  required
                  value={applicantName}
                  onChange={(e) => setApplicantName(e.target.value)}
                  placeholder="Chinedu Okafor"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] placeholder:text-[#7E9487] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376]"
                />
              </div>
              <div>
                <label
                  htmlFor="applicant-email"
                  className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
                >
                  Work Email
                </label>
                <input
                  id="applicant-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@company.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] placeholder:text-[#7E9487] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label
                  htmlFor="company-name"
                  className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
                >
                  Company / Organization
                </label>
                <input
                  id="company-name"
                  type="text"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Meridian Ventures"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] placeholder:text-[#7E9487] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376]"
                />
              </div>
              <div>
                <label
                  htmlFor="project-type"
                  className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
                >
                  Application Category
                </label>
                <select
                  id="project-type"
                  value={projectType}
                  onChange={(e) => setProjectType(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376]"
                >
                  {PROJECT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <div className="sm:col-span-2">
                <label
                  htmlFor="project-title"
                  className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
                >
                  Project Title
                </label>
                <input
                  id="project-title"
                  type="text"
                  required
                  value={projectTitle}
                  onChange={(e) => setProjectTitle(e.target.value)}
                  placeholder="Merchant Settlement & Analytics Portal"
                  className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] placeholder:text-[#7E9487] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376]"
                />
              </div>
              <div>
                <label
                  htmlFor="timeline-weeks"
                  className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
                >
                  Target Weeks
                </label>
                <input
                  id="timeline-weeks"
                  type="number"
                  min={2}
                  max={104}
                  value={timelineWeeks}
                  onChange={(e) => setTimelineWeeks(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="project-summary"
                className="block text-sm font-medium text-[#0C1F15] dark:text-[#EEF5F0] mb-1.5"
              >
                Scope Summary
              </label>
              <textarea
                id="project-summary"
                required
                rows={4}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Outline core user roles, key workflows, payment needs, and expected launch milestones..."
                className="w-full px-3.5 py-2.5 text-sm rounded-md border border-[#C6D8CC] dark:border-[#244031] bg-white dark:bg-[#07110C] text-[#0C1F15] dark:text-[#EEF5F0] placeholder:text-[#7E9487] focus:outline-none focus:ring-2 focus:ring-[#116943]/25 dark:focus:ring-[#28B376]/25 focus:border-[#116943] dark:focus:border-[#28B376] resize-y"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start gap-2.5 p-3.5 rounded-lg border border-[#F1C7C3] dark:border-[#5D2320] bg-[#FEF3F2] dark:bg-[#1E0F0E] text-sm text-[#B42318] dark:text-[#F97066]"
              >
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                Server validates budget rules automatically on submission.
              </p>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] disabled:opacity-60 text-white dark:bg-[#28B376] dark:hover:bg-[#34C686] dark:text-[#05130C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {submitting ? 'Screening Application...' : 'Submit for Screening'}
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </form>

          {/* Live Estimate & Official Screening Decision Panel */}
          <aside className="lg:col-span-5 space-y-6">
            {decision ? (
              decision.status === 'rejected' ? (
                <div
                  role="status"
                  className="bg-[#FEF3F2] dark:bg-[#1B0D0C] rounded-xl border border-[#F0B4AE] dark:border-[#632623] p-6 lg:p-7"
                >
                  <div className="flex items-center gap-2.5 text-[#B42318] dark:text-[#F97066]">
                    <ShieldAlert className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-semibold">Application Automatically Rejected</span>
                  </div>

                  <p className="mt-3 font-mono text-xs text-[#8A231B] dark:text-[#E59993]">
                    Ref: {decision.id} · Submitted {formatMoney(decision.budget, decision.currency)}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#5E1610] dark:text-[#FEE4E2]">
                    {decision.projectTitle}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[#7A271A] dark:text-[#FECDCA]">
                    {decision.decisionReason}
                  </p>

                  <div className="mt-6 pt-5 border-t border-[#F0B4AE] dark:border-[#632623] flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        setBudgetInput(String(MIN_APPLICATION_BUDGET));
                        setDecision(null);
                      }}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium rounded-md bg-[#B42318] hover:bg-[#912018] text-white transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-4 h-4" />
                      Set to Minimum ({formatMoney(MIN_APPLICATION_BUDGET, currency)})
                    </button>
                  </div>
                </div>
              ) : (
                <div
                  role="status"
                  className="bg-white dark:bg-[#0D1C14] rounded-xl border border-[#116943]/40 dark:border-[#28B376]/50 p-6 lg:p-7"
                >
                  <div className="flex items-center gap-2.5 text-[#116943] dark:text-[#55CA92]">
                    <CheckCircle2 className="w-5 h-5 shrink-0" />
                    <span className="text-sm font-semibold">Approved for Payment Checkout</span>
                  </div>

                  <p className="mt-3 font-mono text-xs text-[#556B5E] dark:text-[#8DA596]">
                    Ref: {decision.id} · {decision.tierName}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
                    {decision.projectTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#425449] dark:text-[#A4B9AC]">
                    {decision.decisionReason}
                  </p>

                  <dl className="mt-6 pt-5 border-t border-[#DCE7DF] dark:border-[#1D3327] space-y-3 text-sm">
                    <div className="flex justify-between">
                      <dt className="text-[#556B5E] dark:text-[#8DA596]">Approved Budget</dt>
                      <dd className="font-mono font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                        {formatMoney(decision.budget, decision.currency)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#556B5E] dark:text-[#8DA596]">50% Deposit Option</dt>
                      <dd className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                        {formatMoney(decision.depositAmount, decision.currency)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#556B5E] dark:text-[#8DA596]">
                        Full Payment (5% discount)
                      </dt>
                      <dd className="font-mono font-semibold text-[#116943] dark:text-[#55CA92] tabular-nums">
                        {formatMoney(decision.fullPaymentAmount, decision.currency)}
                      </dd>
                    </div>
                  </dl>

                  <button
                    type="button"
                    onClick={() => onOpenPayment(decision)}
                    className="mt-6 w-full inline-flex items-center justify-center gap-2 px-5 py-3 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:hover:bg-[#34C686] dark:text-[#05130C] transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-4 h-4" />
                    Proceed to Payment Gateway
                  </button>
                </div>
              )
            ) : (
              <div className="bg-white dark:bg-[#0D1C14] rounded-xl border border-[#DCE7DF] dark:border-[#1D3327] p-6 lg:p-7">
                <h3 className="font-display text-lg font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
                  Screening Preview
                </h3>
                <p className="mt-1.5 text-sm text-[#425449] dark:text-[#A4B9AC]">
                  Real-time eligibility estimate before your application hits our server gate.
                </p>

                <dl className="mt-6 pt-5 border-t border-[#DCE7DF] dark:border-[#1D3327] space-y-4 text-sm">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#556B5E] dark:text-[#8DA596]">Gate Status</dt>
                    <dd
                      className={`font-medium ${
                        isBelowMinimum || isAboveMaximum
                          ? 'text-[#B42318] dark:text-[#F97066]'
                          : isInRange
                          ? 'text-[#116943] dark:text-[#55CA92]'
                          : 'text-[#425449] dark:text-[#A4B9AC]'
                      }`}
                    >
                      {isBelowMinimum
                        ? 'Will Auto-Reject'
                        : isAboveMaximum
                        ? 'Above Cap'
                        : isInRange
                        ? 'Eligible'
                        : 'Pending Amount'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#556B5E] dark:text-[#8DA596]">Matched Tier</dt>
                    <dd className="font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                      {previewTier ? previewTier.name : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#556B5E] dark:text-[#8DA596]">50% Deposit</dt>
                    <dd className="font-mono tabular-nums text-[#0C1F15] dark:text-[#EEF5F0]">
                      {isInRange ? formatMoney(previewAmounts.depositAmount, currency) : '—'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#556B5E] dark:text-[#8DA596]">Full Payment (-5%)</dt>
                    <dd className="font-mono tabular-nums text-[#116943] dark:text-[#55CA92] font-medium">
                      {isInRange ? formatMoney(previewAmounts.fullPaymentAmount, currency) : '—'}
                    </dd>
                  </div>
                </dl>

                <div className="mt-6 pt-5 border-t border-[#DCE7DF] dark:border-[#1D3327] space-y-2 text-xs text-[#556B5E] dark:text-[#8DA596]">
                  <p>1. Any submission under {formatMoney(MIN_APPLICATION_BUDGET, currency)} is rejected automatically.</p>
                  <p>2. Validated budgets between {formatMoney(MIN_APPLICATION_BUDGET, currency)} and {formatMoney(MAX_APPLICATION_BUDGET, currency)} unlock checkout immediately.</p>
                  <p>3. Invoices are computed on the server—client prices are never trusted during payment.</p>
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    </section>
  );
}
