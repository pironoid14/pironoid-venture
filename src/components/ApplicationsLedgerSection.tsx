import { useMemo, useState } from 'react';
import { CreditCard, FileText, Trash2 } from 'lucide-react';
import { formatMoney } from '../lib/pricing';
import type { ProjectApplication } from '../lib/pricing';

interface ApplicationsLedgerSectionProps {
  applications: ProjectApplication[];
  onOpenPayment: (app: ProjectApplication) => void;
  onOpenReceipt: (app: ProjectApplication) => void;
  onDeleteApplication: (id: string) => void;
  onScrollToApply: () => void;
}

type FilterKey = 'all' | 'approved' | 'paid' | 'rejected';

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'approved', label: 'Approved' },
  { key: 'paid', label: 'Paid' },
  { key: 'rejected', label: 'Rejected' },
];

export function ApplicationsLedgerSection({
  applications,
  onOpenPayment,
  onOpenReceipt,
  onDeleteApplication,
  onScrollToApply,
}: ApplicationsLedgerSectionProps) {
  const [filter, setFilter] = useState<FilterKey>('all');

  const counts = useMemo(() => {
    return {
      all: applications.length,
      approved: applications.filter((a) => a.status === 'approved_for_payment').length,
      paid: applications.filter((a) => a.status === 'paid_deposit' || a.status === 'paid_full')
        .length,
      rejected: applications.filter((a) => a.status === 'rejected').length,
    };
  }, [applications]);

  const visible = useMemo(() => {
    return applications.filter((app) => {
      if (filter === 'approved') return app.status === 'approved_for_payment';
      if (filter === 'paid') return app.status === 'paid_deposit' || app.status === 'paid_full';
      if (filter === 'rejected') return app.status === 'rejected';
      return true;
    });
  }, [applications, filter]);

  const renderStatusText = (app: ProjectApplication) => {
    switch (app.status) {
      case 'rejected':
        return (
          <span className="text-xs font-medium text-[#B42318] dark:text-[#F97066]">
            Automatically Rejected
          </span>
        );
      case 'approved_for_payment':
        return (
          <span className="text-xs font-medium text-[#116943] dark:text-[#55CA92]">
            Approved · Awaiting Payment
          </span>
        );
      case 'paid_deposit':
        return (
          <span className="text-xs font-medium text-[#0B5B38] dark:text-[#6EE0AA]">
            Deposit Paid (50%)
          </span>
        );
      case 'paid_full':
        return (
          <span className="text-xs font-medium text-[#0B5B38] dark:text-[#6EE0AA]">
            Paid in Full
          </span>
        );
    }
  };

  return (
    <section
      id="applications"
      className="bg-[#F6FAF7] dark:bg-[#0A1610] py-20 lg:py-24 transition-colors"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold tracking-tight text-[#0C1F15] dark:text-[#EEF5F0]">
              Application Ledger
            </h2>
            <p className="mt-2 text-sm text-[#425449] dark:text-[#A4B9AC]">
              Track every screened submission, automatic rejection, and settled payment receipt.
            </p>
          </div>

          <div
            className="inline-flex items-center p-1 rounded-lg bg-white dark:bg-[#0F1E16] border border-[#DCE7DF] dark:border-[#1D3327] self-start shrink-0 overflow-x-auto"
            role="tablist"
            aria-label="Filter applications by status"
          >
            {FILTERS.map((item) => (
              <button
                key={item.key}
                type="button"
                role="tab"
                aria-selected={filter === item.key}
                onClick={() => setFilter(item.key)}
                className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums ${
                  filter === item.key
                    ? 'bg-[#116943] text-white dark:bg-[#28B376] dark:text-[#05130C]'
                    : 'text-[#425449] dark:text-[#96AE9F] hover:text-[#0C1F15] dark:hover:text-[#EEF5F0]'
                }`}
              >
                {item.label} ({counts[item.key]})
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0D1C14] rounded-xl border border-[#DCE7DF] dark:border-[#1D3327] overflow-hidden">
          {visible.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <p className="font-display text-lg font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                {applications.length === 0
                  ? 'No applications submitted yet'
                  : 'No applications match this filter'}
              </p>
              <p className="mt-2 text-sm text-[#556B5E] dark:text-[#8DA596]">
                {applications.length === 0
                  ? 'Use the application form above to test automatic rejection below 150,000 or complete a checkout.'
                  : 'Switch filters above to inspect other submissions.'}
              </p>
              {applications.length === 0 && (
                <button
                  type="button"
                  onClick={onScrollToApply}
                  className="mt-6 inline-flex items-center px-5 py-2.5 text-sm font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:text-[#05130C] transition-colors cursor-pointer"
                >
                  Submit First Application
                </button>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE7DF] dark:border-[#1D3327] text-xs font-medium text-[#556B5E] dark:text-[#8DA596]">
                    <th className="py-3.5 px-6 whitespace-nowrap">Application</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Client</th>
                    <th className="py-3.5 px-4 whitespace-nowrap text-right">Budget</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Decision</th>
                    <th className="py-3.5 px-6 whitespace-nowrap text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE7DF] dark:divide-[#1D3327] text-sm">
                  {visible.map((app) => (
                    <tr
                      key={app.id}
                      className="hover:bg-[#F9FCFA] dark:hover:bg-[#102218] transition-colors"
                    >
                      <td className="py-4 px-6 align-top min-w-[240px]">
                        <p className="font-medium text-[#0C1F15] dark:text-[#EEF5F0]">
                          {app.projectTitle}
                        </p>
                        <p className="mt-0.5 text-xs text-[#556B5E] dark:text-[#8DA596] font-mono">
                          {app.id} · {app.tierName}
                        </p>
                        {app.status === 'rejected' && (
                          <p className="mt-1.5 text-xs text-[#B42318] dark:text-[#F97066] max-w-md">
                            {app.decisionReason}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        <p className="text-[#0C1F15] dark:text-[#EEF5F0]">{app.applicantName}</p>
                        <p className="mt-0.5 text-xs text-[#556B5E] dark:text-[#8DA596]">
                          {app.company}
                        </p>
                      </td>
                      <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                        <p className="font-mono font-semibold text-[#0C1F15] dark:text-[#EEF5F0] tabular-nums">
                          {formatMoney(app.budget, app.currency)}
                        </p>
                        {app.payment && (
                          <p className="mt-0.5 text-xs font-mono text-[#116943] dark:text-[#55CA92] tabular-nums">
                            Paid {formatMoney(app.payment.amountPaid, app.payment.currency)}
                          </p>
                        )}
                      </td>
                      <td className="py-4 px-4 align-top whitespace-nowrap">
                        {renderStatusText(app)}
                        <p className="mt-0.5 text-xs text-[#556B5E] dark:text-[#8DA596]">
                          {new Date(app.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </p>
                      </td>
                      <td className="py-4 px-6 align-top text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          {app.status === 'approved_for_payment' && (
                            <button
                              type="button"
                              onClick={() => onOpenPayment(app)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#116943] hover:bg-[#0D5335] text-white dark:bg-[#28B376] dark:text-[#05130C] transition-colors cursor-pointer"
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              Pay Now
                            </button>
                          )}
                          {(app.status === 'paid_deposit' || app.status === 'paid_full') && (
                            <button
                              type="button"
                              onClick={() => onOpenReceipt(app)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#C6D8CC] dark:border-[#244031] text-[#0C1F15] dark:text-[#EEF5F0] hover:bg-[#F1F6F3] dark:hover:bg-[#162C20] transition-colors cursor-pointer"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              Receipt
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDeleteApplication(app.id)}
                            aria-label={`Delete application ${app.projectTitle}`}
                            className="p-1.5 rounded-md text-[#6C8275] hover:text-[#B42318] dark:hover:text-[#F97066] hover:bg-[#FEF3F2] dark:hover:bg-[#241110] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
