import { useCallback, useEffect, useState } from 'react';
import { ApplicationFormSection } from './components/ApplicationFormSection';
import { ApplicationsLedgerSection } from './components/ApplicationsLedgerSection';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { PackagesSection } from './components/PackagesSection';
import { PaymentGatewayModal } from './components/PaymentGatewayModal';
import { PortfolioSection } from './components/PortfolioSection';
import { ReceiptModal } from './components/ReceiptModal';
import {
  MAX_APPLICATION_BUDGET,
  MIN_APPLICATION_BUDGET,
} from './lib/pricing';
import type {
  CurrencyCode,
  GatewayConfig,
  ProjectApplication,
  ServicePackage,
} from './lib/pricing';

const DEFAULT_GATEWAY_CONFIG: GatewayConfig = {
  paystackLive: false,
  stripeLive: false,
  bankTransferEnabled: true,
  minBudget: MIN_APPLICATION_BUDGET,
  maxBudget: MAX_APPLICATION_BUDGET,
};

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined') {
      return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
    }
    return 'light';
  });
  const [currency, setCurrency] = useState<CurrencyCode>('NGN');
  const [gatewayConfig, setGatewayConfig] = useState<GatewayConfig>(DEFAULT_GATEWAY_CONFIG);
  const [applications, setApplications] = useState<ProjectApplication[]>([]);
  const [selectedBudgetPreset, setSelectedBudgetPreset] = useState<number | null>(null);
  const [checkoutApp, setCheckoutApp] = useState<ProjectApplication | null>(null);
  const [receiptApp, setReceiptApp] = useState<ProjectApplication | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('verdant-theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  useEffect(() => {
    let active = true;
    const loadInitial = async () => {
      try {
        const [configRes, appsRes] = await Promise.all([
          fetch('/api/config'),
          fetch('/api/applications'),
        ]);
        if (configRes.ok && active) {
          const cfg = (await configRes.json()) as GatewayConfig;
          setGatewayConfig(cfg);
        }
        if (appsRes.ok && active) {
          const data = (await appsRes.json()) as { applications?: ProjectApplication[] };
          if (Array.isArray(data.applications)) {
            setApplications(data.applications);
          }
        }
      } catch {
        // Keep defaults cleanly if offline
      }

      // Check for live Paystack/Stripe return callback parameters
      const params = new URLSearchParams(window.location.search);
      const paymentRef = params.get('payment_ref');
      const sessionId = params.get('session_id');
      if (paymentRef) {
        try {
          const verifyRes = await fetch('/api/payments/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              reference: paymentRef,
              sessionId: sessionId || undefined,
            }),
          });
          if (verifyRes.ok && active) {
            const verified = (await verifyRes.json()) as { application?: ProjectApplication };
            if (verified.application) {
              setApplications((prev) => {
                const rest = prev.filter((item) => item.id !== verified.application!.id);
                return [verified.application!, ...rest];
              });
              setReceiptApp(verified.application);
            }
          }
        } catch {
          // Ignore callback error
        } finally {
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
    };

    loadInitial();
    return () => {
      active = false;
    };
  }, []);

  const handleNavigate = useCallback((sectionId: string) => {
    const el = document.getElementById(sectionId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, []);

  const handleSelectPackage = useCallback(
    (pkg: ServicePackage) => {
      setSelectedBudgetPreset(pkg.recommendedBudget);
      handleNavigate('apply');
    },
    [handleNavigate]
  );

  const handleApplicationCreated = useCallback((app: ProjectApplication) => {
    setApplications((prev) => [app, ...prev.filter((item) => item.id !== app.id)]);
  }, []);

  const handlePaymentComplete = useCallback((updated: ProjectApplication) => {
    setApplications((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
    setCheckoutApp(null);
    setReceiptApp(updated);
  }, []);

  const handleDeleteApplication = useCallback(async (id: string) => {
    setApplications((prev) => prev.filter((item) => item.id !== id));
    try {
      await fetch(`/api/applications/${encodeURIComponent(id)}`, { method: 'DELETE' });
    } catch {
      // Optimistic removal stays clean
    }
  }, []);

  return (
    <div className="min-h-screen bg-white text-[#0C1F15] dark:bg-[#07110C] dark:text-[#EEF5F0] transition-colors flex flex-col">
      <Header
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        onNavigate={handleNavigate}
      />

      <main className="flex-1">
        <HeroSection
          currency={currency}
          onStartApplication={() => handleNavigate('apply')}
          onExplorePackages={() => handleNavigate('packages')}
        />

        <PackagesSection
          currency={currency}
          onChangeCurrency={setCurrency}
          onSelectPackage={handleSelectPackage}
        />

        <ApplicationFormSection
          currency={currency}
          onChangeCurrency={setCurrency}
          selectedBudgetPreset={selectedBudgetPreset}
          onClearBudgetPreset={() => setSelectedBudgetPreset(null)}
          onApplicationCreated={handleApplicationCreated}
          onOpenPayment={(app) => setCheckoutApp(app)}
        />

        <PortfolioSection currency={currency} />

        <ApplicationsLedgerSection
          applications={applications}
          onOpenPayment={(app) => setCheckoutApp(app)}
          onOpenReceipt={(app) => setReceiptApp(app)}
          onDeleteApplication={handleDeleteApplication}
          onScrollToApply={() => handleNavigate('apply')}
        />
      </main>

      <footer className="bg-white dark:bg-[#07110C] border-t border-[#DCE7DF] dark:border-[#1D3327] py-10 transition-colors no-print">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <p className="font-display text-base font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
              Verdant Works
            </p>
            <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
              © {new Date().getFullYear()} Verdant Works. Web engineering engagements from 150,000 to
              10,000,000.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-xs text-[#425449] dark:text-[#96AE9F]">
            <button
              type="button"
              onClick={() => handleNavigate('packages')}
              className="hover:text-[#0C1F15] dark:hover:text-[#EEF5F0] cursor-pointer"
            >
              Packages
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('apply')}
              className="hover:text-[#0C1F15] dark:hover:text-[#EEF5F0] cursor-pointer"
            >
              Apply
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('portfolio')}
              className="hover:text-[#0C1F15] dark:hover:text-[#EEF5F0] cursor-pointer"
            >
              Portfolio
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('applications')}
              className="hover:text-[#0C1F15] dark:hover:text-[#EEF5F0] cursor-pointer"
            >
              Applications
            </button>
          </div>
        </div>
      </footer>

      {checkoutApp && (
        <PaymentGatewayModal
          application={checkoutApp}
          gatewayConfig={gatewayConfig}
          onClose={() => setCheckoutApp(null)}
          onPaymentComplete={handlePaymentComplete}
        />
      )}

      {receiptApp && (
        <ReceiptModal application={receiptApp} onClose={() => setReceiptApp(null)} />
      )}
    </div>
  );
}
