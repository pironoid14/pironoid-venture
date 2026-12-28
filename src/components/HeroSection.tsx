import { ArrowRight } from 'lucide-react';
import {
  MAX_APPLICATION_BUDGET,
  MIN_APPLICATION_BUDGET,
  formatMoney,
} from '../lib/pricing';
import type { CurrencyCode } from '../lib/pricing';
import { ResilientImage } from './ResilientImage';

interface HeroSectionProps {
  currency: CurrencyCode;
  onStartApplication: () => void;
  onExplorePackages: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_studio_workspace_1798495426774.jpg';

export function HeroSection({
  currency,
  onStartApplication,
  onExplorePackages,
}: HeroSectionProps) {
  return (
    <section
      id="top"
      className="bg-[#F6FAF7] dark:bg-[#0A1610] border-b border-[#DCE7DF] dark:border-[#1D3327] transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-6 py-16 lg:py-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#116943] dark:text-[#55CA92] tracking-wide mb-4">
              Custom Web Engineering · Direct Checkout
            </p>
            <h1 className="font-display font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0] text-[clamp(2.25rem,4.1vw,3.75rem)] leading-[1.08] [text-wrap:balance]">
              Production web applications built for serious budgets.
            </h1>
            <p className="mt-6 text-base lg:text-[17px] leading-relaxed text-[#425449] dark:text-[#A4B9AC] max-w-[54ch]">
              We design, engineer, and ship custom web platforms from{' '}
              <span className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                {formatMoney(MIN_APPLICATION_BUDGET, currency)}
              </span>{' '}
              to{' '}
              <span className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                {formatMoney(MAX_APPLICATION_BUDGET, currency)}
              </span>
              . Applications below the minimum threshold are screened and rejected automatically
              before booking.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <button
                type="button"
                onClick={onStartApplication}
                className="inline-flex items-center gap-2 px-6 py-3 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:hover:bg-[#34C686] dark:text-[#05130C] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-[#116943] dark:focus-visible:ring-[#28B376]"
              >
                Apply for a Build
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onExplorePackages}
                className="inline-flex items-center px-5 py-3 text-sm font-medium rounded-md border border-[#C6D8CC] dark:border-[#244031] text-[#0C1F15] dark:text-[#EEF5F0] hover:bg-white dark:hover:bg-[#102218] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                View Rate Card
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="relative w-full aspect-[16/10] lg:aspect-auto lg:min-h-[420px] rounded-xl overflow-hidden border border-[#DCE7DF] dark:border-[#1D3327]">
              <ResilientImage
                src={HERO_IMAGE}
                alt="Sunlit architectural web engineering studio with indoor olive trees and oak workstations"
                fallbackTitle="Verdant Works Studio"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* Full-width 4-column studio parameter strip below the hero split */}
        <div className="mt-14 pt-8 border-t border-[#DCE7DF] dark:border-[#1D3327] grid grid-cols-2 lg:grid-cols-4 gap-8">
          <div>
            <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">Minimum Threshold</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
              {formatMoney(MIN_APPLICATION_BUDGET, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">Standard Ceiling</p>
            <p className="mt-1.5 font-mono text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
              {formatMoney(MAX_APPLICATION_BUDGET, currency)}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">Below-Minimum Rule</p>
            <p className="mt-1.5 font-display text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
              Auto-Rejected
            </p>
          </div>
          <div>
            <p className="text-xs text-[#556B5E] dark:text-[#8DA596]">Payment Channels</p>
            <p className="mt-1.5 font-display text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
              Paystack, Stripe &amp; Wire
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
