import { formatMoney } from '../lib/pricing';
import type { CurrencyCode } from '../lib/pricing';
import { ResilientImage } from './ResilientImage';

interface PortfolioSectionProps {
  currency: CurrencyCode;
}

const CASE_STUDIES = [
  {
    id: 'kora-treasury',
    client: 'Kora Treasury Operations',
    tier: 'Scale Architecture',
    budget: 4_800_000,
    timeline: '12 weeks',
    metric: '+162% faster settlement reconciliation in 4 months',
    summary:
      'Built a multi-entity treasury dashboard with dual-approval payout queues, live ledger exports, and automated payment webhook verification.',
    image: '/src/assets/images/case_fintech_platform_1798495426930.jpg',
    alt: 'Laptop displaying minimalist white and forest green financial dashboard analytics on a travertine plinth',
  },
  {
    id: 'northline-freight',
    client: 'Northline Freight Portal',
    tier: 'Enterprise Program',
    budget: 8_200_000,
    timeline: '18 weeks',
    metric: '42% reduction in manual dispatch tickets across 6 hubs',
    summary:
      'Engineered an end-to-end route booking and invoice reconciliation suite connecting regional dispatch desks with instant customer billing.',
    image: '/src/assets/images/case_logistics_suite_1798495427024.jpg',
    alt: 'Frameless desktop monitor displaying geometric emerald route grid lines beside sage linen notebooks',
  },
  {
    id: 'harbor-botanicals',
    client: 'Harbor Retail Storefront',
    tier: 'Growth Platform',
    budget: 1_450_000,
    timeline: '7 weeks',
    metric: '2.9x checkout completion rate within 90 days of launch',
    summary:
      'Replaced a slow legacy catalog with a custom responsive commerce app supporting card, bank transfer, and automated receipt issuance.',
    image: '/src/assets/images/case_commerce_engine_1798495427134.jpg',
    alt: 'Modern tablet and smartphone displaying deep green and off-white storefront layouts on limestone',
  },
];

export function PortfolioSection({ currency }: PortfolioSectionProps) {
  return (
    <section
      id="portfolio"
      className="bg-white dark:bg-[#07110C] py-20 lg:py-24 border-b border-[#DCE7DF] dark:border-[#1D3327] transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="max-w-2xl mb-14">
          <h2 className="font-display text-3xl lg:text-4xl font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0] [text-wrap:balance]">
            Recent builds delivered across our tier range
          </h2>
          <p className="mt-3 text-base text-[#425449] dark:text-[#A4B9AC]">
            Selected engineering engagements with verified scope budgets and measurable post-launch
            outcomes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {CASE_STUDIES.map((study) => (
            <article key={study.id} className="flex flex-col">
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#DCE7DF] dark:border-[#1D3327] mb-5">
                <ResilientImage
                  src={study.image}
                  alt={study.alt}
                  fallbackTitle={study.client}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="flex items-center gap-2 text-xs text-[#556B5E] dark:text-[#8DA596]">
                <span>{study.tier}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {formatMoney(study.budget, currency)}
                </span>
                <span aria-hidden="true">·</span>
                <span>{study.timeline}</span>
              </div>

              <h3 className="mt-2 font-display text-xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0]">
                {study.client}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-[#425449] dark:text-[#A4B9AC]">
                {study.summary}
              </p>
              <p className="mt-4 pt-4 border-t border-[#DCE7DF] dark:border-[#1D3327] text-sm font-medium text-[#116943] dark:text-[#55CA92]">
                {study.metric}
              </p>
            </article>
          ))}
        </div>

        <div className="mt-16 pt-16 border-t border-[#DCE7DF] dark:border-[#1D3327] grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          <div className="lg:col-span-5 flex">
            <div className="w-full aspect-[4/3] lg:aspect-auto rounded-xl overflow-hidden border border-[#DCE7DF] dark:border-[#1D3327]">
              <ResilientImage
                src="/src/assets/images/studio_engineering_team_1798495427860.jpg"
                alt="Two senior software engineers reviewing web architecture wireframes in a sunlit green studio"
                fallbackTitle="Principal Engineering Team"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
          <div className="lg:col-span-7 flex flex-col justify-center">
            <h3 className="font-display text-2xl lg:text-3xl font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0] [text-wrap:balance]">
              Senior engineers directly on every approved project
            </h3>
            <p className="mt-4 text-base leading-relaxed text-[#425449] dark:text-[#A4B9AC] max-w-[60ch]">
              Our minimum project threshold of{' '}
              <span className="font-mono font-medium text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                {formatMoney(150_000, currency)}
              </span>{' '}
              protects delivery quality. Instead of handing briefs to junior subcontractors, every
              approved application is assigned a dedicated product designer, full-stack engineer,
              and QA reviewer with weekly staging demos.
            </p>
            <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-6 pt-6 border-t border-[#DCE7DF] dark:border-[#1D3327]">
              <div>
                <p className="font-mono text-2xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                  50%
                </p>
                <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                  Deposit to reserve sprint slot
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                  5%
                </p>
                <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                  Discount for full upfront payment
                </p>
              </div>
              <div>
                <p className="font-mono text-2xl font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                  100%
                </p>
                <p className="mt-1 text-xs text-[#556B5E] dark:text-[#8DA596]">
                  Source code &amp; IP handoff
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
