import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  CURRENCIES,
  MAX_APPLICATION_BUDGET,
  MIN_APPLICATION_BUDGET,
  classifyTier,
  computePaymentAmounts,
  formatMoney,
} from './src/lib/pricing.ts';
import type {
  CurrencyCode,
  PaymentPlan,
  PaymentProvider,
  ProjectApplication,
} from './src/lib/pricing.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const PAYSTACK_SECRET_KEY = (process.env.PAYSTACK_SECRET_KEY || '').trim();
const STRIPE_SECRET_KEY = (process.env.STRIPE_SECRET_KEY || '').trim();

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '100kb' }));

interface PendingIntent {
  reference: string;
  applicationId: string;
  provider: PaymentProvider;
  plan: PaymentPlan;
  amount: number;
  currency: CurrencyCode;
  mode: 'live' | 'sandbox';
  createdAt: string;
  bankAccountNumber?: string;
  bankName?: string;
  accountName?: string;
}

const applicationsStore = new Map<string, ProjectApplication>();
const pendingIntents = new Map<string, PendingIntent>();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const VALID_CURRENCIES = new Set<CurrencyCode>(['NGN', 'USD', 'GBP']);
const VALID_PROVIDERS = new Set<PaymentProvider>(['paystack', 'stripe', 'bank_transfer']);
const VALID_PLANS = new Set<PaymentPlan>(['deposit', 'full']);

const ALLOWED_PROJECT_TYPES = new Set<string>([
  'Custom Web Application',
  'SaaS Platform',
  'E-Commerce Storefront',
  'Fintech / Payments Portal',
  'Operations & ERP Suite',
  'Marketplace Platform',
  'Enterprise Web System',
]);

function cleanText(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLen);
}

function getBaseUrl(req: Request): string {
  const configured = (process.env.APP_URL || '').trim();
  if (configured && /^https?:\/\//i.test(configured)) {
    return configured.replace(/\/+$/, '');
  }
  const protoHeader = req.get('x-forwarded-proto');
  const proto = protoHeader === 'https' || protoHeader === 'http' ? protoHeader : req.protocol;
  const host = req.get('x-forwarded-host') || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function generateId(prefix: string): string {
  return `${prefix}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
}

app.get('/api/config', (_req: Request, res: Response) => {
  res.json({
    paystackLive: Boolean(PAYSTACK_SECRET_KEY),
    stripeLive: Boolean(STRIPE_SECRET_KEY),
    bankTransferEnabled: true,
    minBudget: MIN_APPLICATION_BUDGET,
    maxBudget: MAX_APPLICATION_BUDGET,
  });
});

app.get('/api/applications', (_req: Request, res: Response) => {
  const list = Array.from(applicationsStore.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
  res.json({ applications: list });
});

app.post('/api/applications', (req: Request, res: Response) => {
  const body = req.body ?? {};
  const applicantName = cleanText(body.applicantName, 100);
  const email = cleanText(body.email, 140).toLowerCase();
  const company = cleanText(body.company, 100);
  const projectTitle = cleanText(body.projectTitle, 120);
  const rawProjectType = cleanText(body.projectType, 80);
  const projectType = ALLOWED_PROJECT_TYPES.has(rawProjectType) ? rawProjectType : 'Custom Web Application';
  const rawCurrency = cleanText(body.currency, 3).toUpperCase() as CurrencyCode;
  const currency: CurrencyCode = VALID_CURRENCIES.has(rawCurrency) ? rawCurrency : 'NGN';
  const summary = cleanText(body.summary, 1500);
  const rawBudget = Number(body.budget);
  const rawTimeline = Number(body.timelineWeeks);
  const timelineWeeks = Number.isFinite(rawTimeline) ? Math.min(104, Math.max(1, Math.round(rawTimeline))) : 8;

  if (!applicantName || applicantName.length < 2) {
    res.status(400).json({ error: 'Please provide your full name.' });
    return;
  }
  if (!EMAIL_RE.test(email)) {
    res.status(400).json({ error: 'Please enter a valid work email address.' });
    return;
  }
  if (!projectTitle || projectTitle.length < 3) {
    res.status(400).json({ error: 'Please enter a descriptive project title.' });
    return;
  }
  if (!Number.isFinite(rawBudget) || rawBudget <= 0) {
    res.status(400).json({ error: 'Please enter a valid numeric budget.' });
    return;
  }
  if (!summary || summary.length < 15) {
    res.status(400).json({ error: 'Please describe your project scope (at least 15 characters).' });
    return;
  }

  const budget = Math.round(rawBudget);
  const id = generateId('APP');
  const createdAt = new Date().toISOString();

  // Authoritative server-side budget enforcement: reject anything below 150,000 or above 10,000,000.
  if (budget < MIN_APPLICATION_BUDGET) {
    const rejectedApp: ProjectApplication = {
      id,
      applicantName,
      email,
      company: company || 'Independent Client',
      projectTitle,
      projectType,
      budget,
      currency,
      timelineWeeks,
      summary,
      tierId: null,
      tierName: 'Below Threshold',
      status: 'rejected',
      decisionReason: `Automatically rejected: ${formatMoney(budget, currency)} is below our mandatory minimum engagement of ${formatMoney(MIN_APPLICATION_BUDGET, currency)}.`,
      depositAmount: 0,
      fullPaymentAmount: 0,
      fullDiscountAmount: 0,
      balanceRemaining: 0,
      createdAt,
    };
    applicationsStore.set(id, rejectedApp);
    res.status(200).json({ application: rejectedApp });
    return;
  }

  if (budget > MAX_APPLICATION_BUDGET) {
    const rejectedApp: ProjectApplication = {
      id,
      applicantName,
      email,
      company: company || 'Enterprise Client',
      projectTitle,
      projectType,
      budget,
      currency,
      timelineWeeks,
      summary,
      tierId: null,
      tierName: 'Above Standard Cap',
      status: 'rejected',
      decisionReason: `Automatically declined for self-serve checkout: ${formatMoney(budget, currency)} exceeds the ${formatMoney(MAX_APPLICATION_BUDGET, currency)} application ceiling. Please reduce scope within range or schedule a custom board review.`,
      depositAmount: 0,
      fullPaymentAmount: 0,
      fullDiscountAmount: 0,
      balanceRemaining: 0,
      createdAt,
    };
    applicationsStore.set(id, rejectedApp);
    res.status(200).json({ application: rejectedApp });
    return;
  }

  const tier = classifyTier(budget);
  const { depositAmount, fullDiscountAmount, fullPaymentAmount } = computePaymentAmounts(budget);

  const approvedApp: ProjectApplication = {
    id,
    applicantName,
    email,
    company: company || 'Independent Client',
    projectTitle,
    projectType,
    budget,
    currency,
    timelineWeeks,
    summary,
    tierId: tier ? tier.id : 'launch',
    tierName: tier ? tier.name : 'Launch Foundation',
    status: 'approved_for_payment',
    decisionReason: `Approved for onboarding under the ${tier ? tier.name : 'Launch Foundation'} tier (${formatMoney(budget, currency)}). Proceed to checkout to lock in your build slot.`,
    depositAmount,
    fullPaymentAmount,
    fullDiscountAmount,
    balanceRemaining: budget,
    createdAt,
  };

  applicationsStore.set(id, approvedApp);
  res.status(201).json({ application: approvedApp });
});

app.delete('/api/applications/:id', (req: Request, res: Response) => {
  const id = cleanText(req.params.id, 40);
  if (!applicationsStore.has(id)) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  applicationsStore.delete(id);
  for (const [ref, intent] of pendingIntents.entries()) {
    if (intent.applicationId === id) {
      pendingIntents.delete(ref);
    }
  }
  res.json({ deleted: true, id });
});

app.post('/api/payments/initialize', async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const applicationId = cleanText(body.applicationId, 40);
  const rawProvider = cleanText(body.provider, 20) as PaymentProvider;
  const rawPlan = cleanText(body.plan, 20) as PaymentPlan;

  const provider: PaymentProvider = VALID_PROVIDERS.has(rawProvider) ? rawProvider : 'paystack';
  const plan: PaymentPlan = VALID_PLANS.has(rawPlan) ? rawPlan : 'deposit';

  const record = applicationsStore.get(applicationId);
  if (!record) {
    res.status(404).json({ error: 'Application record not found. Please submit your project application first.' });
    return;
  }

  // Never allow payments on rejected or out-of-range applications.
  if (
    record.status === 'rejected' ||
    record.budget < MIN_APPLICATION_BUDGET ||
    record.budget > MAX_APPLICATION_BUDGET
  ) {
    res.status(403).json({
      error: `Payment blocked: application is outside the ${formatMoney(MIN_APPLICATION_BUDGET, record.currency)} – ${formatMoney(MAX_APPLICATION_BUDGET, record.currency)} range.`,
    });
    return;
  }

  if (record.status === 'paid_deposit' || record.status === 'paid_full') {
    res.status(409).json({ error: 'Payment has already been completed for this application.' });
    return;
  }

  const amounts = computePaymentAmounts(record.budget);
  const amountToCharge = plan === 'full' ? amounts.fullPaymentAmount : amounts.depositAmount;
  const reference = generateId('VW');

  // Optional live Paystack integration when server-side secret key is configured.
  if (provider === 'paystack' && PAYSTACK_SECRET_KEY) {
    try {
      const callbackUrl = `${getBaseUrl(req)}/?payment_ref=${encodeURIComponent(reference)}&provider=paystack&app_id=${encodeURIComponent(record.id)}`;
      const upstream = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${PAYSTACK_SECRET_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: record.email,
          amount: amountToCharge * 100, // kobo/cents
          currency: record.currency,
          reference,
          callback_url: callbackUrl,
          metadata: {
            applicationId: record.id,
            projectTitle: record.projectTitle,
            plan,
          },
        }),
      });
      const data = (await upstream.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; reference?: string };
      };
      if (upstream.ok && data.status && data.data?.authorization_url) {
        pendingIntents.set(reference, {
          reference,
          applicationId: record.id,
          provider,
          plan,
          amount: amountToCharge,
          currency: record.currency,
          mode: 'live',
          createdAt: new Date().toISOString(),
        });
        res.json({
          reference,
          provider,
          plan,
          amount: amountToCharge,
          currency: record.currency,
          mode: 'live',
          authorizationUrl: data.data.authorization_url,
        });
        return;
      }
      res.status(502).json({ error: data.message || 'Could not initialize live Paystack transaction.' });
      return;
    } catch {
      res.status(502).json({ error: 'Unable to reach Paystack gateway. Please try again.' });
      return;
    }
  }

  // Optional live Stripe Checkout integration when server-side secret key is configured.
  if (provider === 'stripe' && STRIPE_SECRET_KEY) {
    try {
      const successUrl = `${getBaseUrl(req)}/?payment_ref=${encodeURIComponent(reference)}&provider=stripe&app_id=${encodeURIComponent(record.id)}&session_id={CHECKOUT_SESSION_ID}`;
      const cancelUrl = `${getBaseUrl(req)}/#applications`;
      const form = new URLSearchParams();
      form.append('mode', 'payment');
      form.append('customer_email', record.email);
      form.append('client_reference_id', reference);
      form.append('success_url', successUrl);
      form.append('cancel_url', cancelUrl);
      form.append('line_items[0][quantity]', '1');
      form.append('line_items[0][price_data][currency]', record.currency.toLowerCase());
      form.append('line_items[0][price_data][unit_amount]', String(amountToCharge * 100));
      form.append(
        'line_items[0][price_data][product_data][name]',
        `${record.projectTitle} — ${plan === 'full' ? 'Full Payment (5% Discount)' : '50% Mobilization Deposit'}`
      );

      const upstream = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      const data = (await upstream.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };
      if (upstream.ok && data.url) {
        pendingIntents.set(reference, {
          reference,
          applicationId: record.id,
          provider,
          plan,
          amount: amountToCharge,
          currency: record.currency,
          mode: 'live',
          createdAt: new Date().toISOString(),
        });
        res.json({
          reference,
          provider,
          plan,
          amount: amountToCharge,
          currency: record.currency,
          mode: 'live',
          authorizationUrl: data.url,
          stripeSessionId: data.id,
        });
        return;
      }
      res.status(502).json({ error: data.error?.message || 'Could not initialize live Stripe session.' });
      return;
    } catch {
      res.status(502).json({ error: 'Unable to reach Stripe gateway. Please try again.' });
      return;
    }
  }

  // Interactive Sandbox / Escrow Bank Transfer Mode (when live keys are unset or bank wire is selected).
  const bankDigits = String(crypto.randomInt(1000000000, 9999999999));
  const intent: PendingIntent = {
    reference,
    applicationId: record.id,
    provider,
    plan,
    amount: amountToCharge,
    currency: record.currency,
    mode: 'sandbox',
    createdAt: new Date().toISOString(),
    bankAccountNumber: provider === 'bank_transfer' ? bankDigits : undefined,
    bankName: provider === 'bank_transfer' ? 'Verdant Escrow Partner Bank' : undefined,
    accountName: provider === 'bank_transfer' ? `Verdant Works / ${record.company}` : undefined,
  };
  pendingIntents.set(reference, intent);

  res.json({
    reference: intent.reference,
    provider: intent.provider,
    plan: intent.plan,
    amount: intent.amount,
    currency: intent.currency,
    currencySymbol: CURRENCIES[intent.currency].symbol,
    mode: 'sandbox',
    bankInstructions:
      provider === 'bank_transfer'
        ? {
            bankName: intent.bankName,
            accountNumber: intent.bankAccountNumber,
            accountName: intent.accountName,
            reference: intent.reference,
          }
        : undefined,
  });
});

app.post('/api/payments/verify', async (req: Request, res: Response) => {
  const body = req.body ?? {};
  const reference = cleanText(body.reference, 80);
  const stripeSessionId = cleanText(body.sessionId, 160);
  const cardBrand = cleanText(body.cardBrand, 24);
  const rawLast4 = cleanText(body.last4, 4);
  const last4 = /^\d{4}$/.test(rawLast4) ? rawLast4 : undefined;

  const intent = pendingIntents.get(reference);
  if (!intent) {
    res.status(404).json({ error: 'Payment reference not found or expired.' });
    return;
  }

  const record = applicationsStore.get(intent.applicationId);
  if (!record) {
    res.status(404).json({ error: 'Associated application not found.' });
    return;
  }

  if (intent.mode === 'live' && intent.provider === 'paystack' && PAYSTACK_SECRET_KEY) {
    try {
      const upstream = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        {
          headers: { Authorization: `Bearer ${PAYSTACK_SECRET_KEY}` },
        }
      );
      const data = (await upstream.json()) as {
        status?: boolean;
        data?: { status?: string; amount?: number; currency?: string };
      };
      if (!upstream.ok || !data.status || data.data?.status !== 'success') {
        res.status(402).json({ error: 'Paystack has not confirmed this payment yet.' });
        return;
      }
      if (data.data.amount !== intent.amount * 100) {
        res.status(400).json({ error: 'Verified payment amount does not match the invoice.' });
        return;
      }
    } catch {
      res.status(502).json({ error: 'Failed to verify Paystack transaction.' });
      return;
    }
  } else if (intent.mode === 'live' && intent.provider === 'stripe' && STRIPE_SECRET_KEY) {
    if (!stripeSessionId) {
      res.status(400).json({ error: 'Missing Stripe session ID for verification.' });
      return;
    }
    try {
      const upstream = await fetch(
        `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(stripeSessionId)}`,
        {
          headers: { Authorization: `Bearer ${STRIPE_SECRET_KEY}` },
        }
      );
      const data = (await upstream.json()) as {
        payment_status?: string;
        client_reference_id?: string;
        amount_total?: number;
      };
      if (
        !upstream.ok ||
        data.payment_status !== 'paid' ||
        data.client_reference_id !== reference ||
        data.amount_total !== intent.amount * 100
      ) {
        res.status(402).json({ error: 'Stripe has not confirmed payment for this invoice.' });
        return;
      }
    } catch {
      res.status(502).json({ error: 'Failed to verify Stripe session.' });
      return;
    }
  }

  const paidAt = new Date().toISOString();
  const receiptNumber = `RCP-${new Date().getFullYear()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  const updated: ProjectApplication = {
    ...record,
    status: intent.plan === 'full' ? 'paid_full' : 'paid_deposit',
    balanceRemaining: intent.plan === 'full' ? 0 : Math.max(0, record.budget - intent.amount),
    payment: {
      paymentId: generateId('PAY'),
      receiptNumber,
      provider: intent.provider,
      mode: intent.mode,
      plan: intent.plan,
      amountPaid: intent.amount,
      currency: intent.currency,
      reference: intent.reference,
      paidAt,
      cardBrand: cardBrand || (intent.provider === 'bank_transfer' ? 'Bank Transfer' : 'Card'),
      last4,
      bankReference: intent.bankAccountNumber ? `ESC-${intent.bankAccountNumber.slice(-4)}` : undefined,
    },
  };

  applicationsStore.set(record.id, updated);
  pendingIntents.delete(reference);

  res.json({ application: updated });
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.join(distDir, 'index.html');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output missing. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Verdant Works server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
