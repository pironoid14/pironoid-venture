import { ArrowUpRight, Check } from 'lucide-react';
import {
  CURRENCIES,
  SERVICE_PACKAGES,
  formatMoney,
} from '../lib/pricing';
import type { CurrencyCode, ServicePackage } from '../lib/pricing';

interface PackagesSectionProps {
  currency: CurrencyCode;
  onChangeCurrency: (currency: CurrencyCode) => void;
  onSelectPackage: (pkg: ServicePackage) => void;
}

const CURRENCY_ORDER: CurrencyCode[] = ['NGN', 'USD', 'GBP'];

export function PackagesSection({
  currency,
  onChangeCurrency,
  onSelectPackage,
}: PackagesSectionProps) {
  return (
    <section
      id="packages"
      className="bg-white dark:bg-[#07110C] py-20 lg:py-24 border-b border-[#DCE7DF] dark:border-[#1D3327] transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0] [text-wrap:balance]">
              Structured engagement tiers from{' '}
              <span className="font-mono tabular-nums">{formatMoney(150_000, currency)}</span> to{' '}
              <span className="font-mono tabular-nums">{formatMoney(10_000_000, currency)}</span>
            </h2>
            <p className="mt-3 text-base text-[#425449] dark:text-[#A4B9AC]">
              Every tier includes source-code ownership, responsive light and dark interfaces,
              automated testing, and direct payment gateway settlement.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-lg bg-[#F1F6F3] dark:bg-[#0F1E16] border border-[#DCE7DF] dark:border-[#1D3327] self-start shrink-0"
            role="group"
            aria-label="Display currency"
          >
            {CURRENCY_ORDER.map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => onChangeCurrency(code)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currency === code
                    ? 'bg-white dark:bg-[#193024] text-[#0C1F15] dark:text-[#EEF5F0] shadow-xs'
                    : 'text-[#425449] dark:text-[#96AE9F] hover:text-[#0C1F15] dark:hover:text-[#EEF5F0]'
                }`}
              >
                {CURRENCIES[code].label}
              </button>
            ))}
          </div>
        </div>

        {/* Asymmetric bento layout giving visual hierarchy without repetitive identical clones */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {SERVICE_PACKAGES.map((pkg, idx) => {
            const isWide = idx === 1 || idx === 2;
            const spanClass = isWide ? 'lg:col-span-7' : 'lg:col-span-5';
            const surfaceClass =
              idx === 1
                ? 'bg-[#F4FAF6] dark:bg-[#0D1E15]'
                : 'bg-white dark:bg-[#0A1610]';

            return (
              <article
                key={pkg.id}
                className={`${spanClass} ${surfaceClass} rounded-xl border border-[#DCE7DF] dark:border-[#1D3327] p-7 lg:p-8 flex flex-col justify-between transition-colors`}
              >
                <div>
                  <div className="flex items-baseline justify-between gap-4">
                    <p className="text-xs font-medium text-[#556B5E] dark:text-[#8DA596]">
                      {pkg.index}. {pkg.timeline}
                    </p>
                    <p className="font-mono text-sm font-semibold text-[#116943] dark:text-[#55CA92] tabular-nums whitespace-nowrap">
                      {formatMoney(pkg.minPrice, currency)} – {formatMoney(pkg.maxPrice, currency)}
                    </p>
                  </div>

                  <h3 className="mt-3 font-display text-2xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
                    {pkg.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#425449] dark:text-[#A4B9AC]">
                    {pkg.tagline}
                  </p>

                  <ul className="mt-6 pt-6 border-t border-[#DCE7DF] dark:border-[#1D3327] grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {pkg.deliverables.map((item) => (
                      <li
                        key={item}
                        className="flex items-start gap-2.5 text-sm text-[#283B30] dark:text-[#CFE0D5]"
                      >
                        <Check className="w-4 h-4 text-[#116943] dark:text-[#55CA92] mt-0.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-8 pt-5 border-t border-[#DCE7DF] dark:border-[#1D3327] flex flex-wrap items-center justify-between gap-4">
                  <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">
                    Ideal for: {pkg.idealFor}
                  </p>
                  <button
                    type="button"
                    onClick={() => onSelectPackage(pkg)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-md border border-[#116943] dark:border-[#28B376] text-[#116943] dark:text-[#55CA92] hover:bg-[#116943] hover:text-white dark:hover:bg-[#28B376] dark:hover:text-[#05130C] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Select Tier
                    <ArrowUpRight className="w-4 h-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-sm text-[#425449] dark:text-[#96AE9F]">
          Applications submitted below{' '}
          <span className="font-mono font-semibold text-[#B42318] dark:text-[#F97066] tabular-nums">
            {formatMoney(150_000, currency)}
          </span>{' '}
          are automatically rejected by our intake gate and cannot proceed to payment checkout.
        </p>
      </div>
    </section>
  );
}
