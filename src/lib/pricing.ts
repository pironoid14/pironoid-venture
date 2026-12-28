export type CurrencyCode = 'NGN' | 'USD' | 'GBP';

export type ProjectTierId = 'launch' | 'growth' | 'scale' | 'enterprise';

export type PaymentPlan = 'deposit' | 'full';

export type PaymentProvider = 'paystack' | 'stripe' | 'bank_transfer';

export type ApplicationStatus = 'rejected' | 'approved_for_payment' | 'paid_deposit' | 'paid_full';

export const MIN_APPLICATION_BUDGET = 150_000;
export const MAX_APPLICATION_BUDGET = 10_000_000;
export const DEPOSIT_RATE = 0.5;
export const FULL_PAYMENT_DISCOUNT_RATE = 0.05;

export interface CurrencyMeta {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

export const CURRENCIES: Record<CurrencyCode, CurrencyMeta> = {
  NGN: { code: 'NGN', symbol: '₦', label: 'NGN (₦)' },
  USD: { code: 'USD', symbol: '$', label: 'USD ($)' },
  GBP: { code: 'GBP', symbol: '£', label: 'GBP (£)' },
};

export interface ServicePackage {
  id: ProjectTierId;
  index: string;
  name: string;
  tagline: string;
  minPrice: number;
  maxPrice: number;
  recommendedBudget: number;
  timeline: string;
  deliverables: string[];
  idealFor: string;
}

export const SERVICE_PACKAGES: ServicePackage[] = [
  {
    id: 'launch',
    index: '01',
    name: 'Launch Foundation',
    tagline: 'Focused web applications, booking portals, and revenue-ready storefronts.',
    minPrice: 150_000,
    maxPrice: 750_000,
    recommendedBudget: 450_000,
    timeline: '3–5 weeks',
    idealFor: 'Early-stage teams and growing service firms',
    deliverables: [
      'Responsive UI with light and dark theme support',
      'Core backend API and structured data storage',
      'Single payment gateway integration with receipts',
      'Automated QA pass and production deployment',
    ],
  },
  {
    id: 'growth',
    index: '02',
    name: 'Growth Platform',
    tagline: 'Multi-role SaaS products, custom marketplaces, and operational dashboards.',
    minPrice: 750_000,
    maxPrice: 2_500_000,
    recommendedBudget: 1_600_000,
    timeline: '6–10 weeks',
    idealFor: 'Funded startups and regional commerce brands',
    deliverables: [
      'Role-based access control and client portals',
      'Multi-channel payment and webhook reconciliation',
      'Automated notifications, reporting, and exports',
      'Staging environment and 60-day warranty window',
    ],
  },
  {
    id: 'scale',
    index: '03',
    name: 'Scale Architecture',
    tagline: 'High-throughput customer applications, partner APIs, and internal automation.',
    minPrice: 2_500_000,
    maxPrice: 6_000_000,
    recommendedBudget: 4_200_000,
    timeline: '10–16 weeks',
    idealFor: 'Multi-branch enterprises and fintech operators',
    deliverables: [
      'Dedicated engineering squad with weekly demos',
      'Audit logs, rate limiting, and hardened security',
      'Third-party ERP, CRM, and banking integrations',
      'Load testing, observability, and runbook handoff',
    ],
  },
  {
    id: 'enterprise',
    index: '04',
    name: 'Enterprise Program',
    tagline: 'Mission-critical web ecosystems, multi-region rollouts, and bespoke core systems.',
    minPrice: 6_000_000,
    maxPrice: 10_000_000,
    recommendedBudget: 8_500_000,
    timeline: '16–24 weeks',
    idealFor: 'Institutional groups and regulated industries',
    deliverables: [
      'Principal architect oversight and SLA commitments',
      'Custom compliance workflows and granular permissions',
      'Legacy system migration with zero-downtime cutover',
      'Dedicated onboarding, training, and quarterly audits',
    ],
  },
];

export interface PaymentRecord {
  paymentId: string;
  receiptNumber: string;
  provider: PaymentProvider;
  mode: 'live' | 'sandbox';
  plan: PaymentPlan;
  amountPaid: number;
  currency: CurrencyCode;
  reference: string;
  paidAt: string;
  cardBrand?: string;
  last4?: string;
  bankReference?: string;
}

export interface ProjectApplication {
  id: string;
  applicantName: string;
  email: string;
  company: string;
  projectTitle: string;
  projectType: string;
  budget: number;
  currency: CurrencyCode;
  timelineWeeks: number;
  summary: string;
  tierId: ProjectTierId | null;
  tierName: string;
  status: ApplicationStatus;
  decisionReason: string;
  depositAmount: number;
  fullPaymentAmount: number;
  fullDiscountAmount: number;
  balanceRemaining: number;
  createdAt: string;
  payment?: PaymentRecord;
}

export interface GatewayConfig {
  paystackLive: boolean;
  stripeLive: boolean;
  bankTransferEnabled: boolean;
  minBudget: number;
  maxBudget: number;
}

export function classifyTier(budget: number): ServicePackage | null {
  if (!Number.isFinite(budget) || budget < MIN_APPLICATION_BUDGET || budget > MAX_APPLICATION_BUDGET) {
    return null;
  }
  if (budget < 750_000) return SERVICE_PACKAGES[0];
  if (budget < 2_500_000) return SERVICE_PACKAGES[1];
  if (budget < 6_000_000) return SERVICE_PACKAGES[2];
  return SERVICE_PACKAGES[3];
}

export function computePaymentAmounts(budget: number) {
  const safeBudget = Math.max(0, Math.round(budget));
  const depositAmount = Math.round(safeBudget * DEPOSIT_RATE);
  const fullDiscountAmount = Math.round(safeBudget * FULL_PAYMENT_DISCOUNT_RATE);
  const fullPaymentAmount = safeBudget - fullDiscountAmount;
  return { depositAmount, fullDiscountAmount, fullPaymentAmount };
}

export function formatMoney(amount: number, currency: CurrencyCode): string {
  const meta = CURRENCIES[currency] || CURRENCIES.NGN;
  const formatted = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `${meta.symbol}${formatted}`;
}
