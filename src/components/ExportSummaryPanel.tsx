import { CheckCircle2, ClipboardList, Download, FileCode2, FileSpreadsheet, Printer } from 'lucide-react';
import { useState } from 'react';
import {
  exportCombinedSummaryCsv,
  exportFinanceCsv,
  exportPrintableStatementHtml,
  exportSummaryJson,
  exportTaskHistoryCsv,
  type SummaryExportPayload,
} from '../services/exportSummary';

interface ExportSummaryPanelProps {
  payload: SummaryExportPayload;
  compact?: boolean;
  onExported?: (label: string) => void;
}

export function ExportSummaryPanel({
  payload,
  compact = false,
  onExported,
}: ExportSummaryPanelProps) {
  const [lastExport, setLastExport] = useState<string | null>(null);

  const run = (label: string, fn: () => void) => {
    fn();
    setLastExport(label);
    onExported?.(label);
    window.setTimeout(() => {
      setLastExport((cur) => (cur === label ? null : cur));
    }, 3200);
  };

  const options = [
    {
      id: 'combined_csv',
      title: 'Full Summary (CSV)',
      subtitle: 'Finance totals, payouts & task history',
      icon: Download,
      primary: true,
      action: () => run('Full summary CSV downloaded', () => exportCombinedSummaryCsv(payload)),
    },
    {
      id: 'finance_csv',
      title: 'Finance & Payouts (CSV)',
      subtitle: `${payload.earnings.length} earnings · ${payload.payouts.length} payouts`,
      icon: FileSpreadsheet,
      primary: false,
      action: () => run('Finance CSV downloaded', () => exportFinanceCsv(payload)),
    },
    {
      id: 'tasks_csv',
      title: 'Task History (CSV)',
      subtitle: `${payload.tasks.length} tracked tasks & ratings`,
      icon: ClipboardList,
      primary: false,
      action: () => run('Task history CSV downloaded', () => exportTaskHistoryCsv(payload)),
    },
    {
      id: 'printable_html',
      title: 'Printable Statement',
      subtitle: 'Clean formatted HTML report (Save PDF)',
      icon: Printer,
      primary: false,
      action: () =>
        run('Printable statement downloaded', () => exportPrintableStatementHtml(payload)),
    },
    {
      id: 'json',
      title: 'JSON Backup',
      subtitle: 'Structured record export',
      icon: FileCode2,
      primary: false,
      action: () => run('JSON summary downloaded', () => exportSummaryJson(payload)),
    },
  ];

  return (
    <div
      className={`bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl ${
        compact ? 'p-4' : 'p-5 sm:p-6'
      } space-y-4`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-[#14110F] dark:text-white inline-flex items-center gap-2">
            <Download className="w-4 h-4 text-[#B43B1A]" />
            <span>Export summary &amp; history</span>
          </h3>
          <p className="text-xs text-[#6B5F57] dark:text-[#A0948B] mt-0.5">
            Download your finance ledger, payout receipts, and completed task history anytime.
          </p>
        </div>
        {lastExport && (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#B43B1A] dark:text-[#FB923C]">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {lastExport}
          </span>
        )}
      </div>

      <div
        className={`grid gap-2.5 ${
          compact ? 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-5' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-5'
        }`}
      >
        {options.map((opt) => {
          const Icon = opt.icon;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={opt.action}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-2 ${
                opt.primary
                  ? 'bg-[#B43B1A] hover:bg-[#993014] border-[#B43B1A] text-white'
                  : 'bg-[#F6F5F2] dark:bg-[#0E0E0F] border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-white hover:border-[#B43B1A]/60'
              }`}
            >
              <Icon
                className={`w-4 h-4 ${
                  opt.primary ? 'text-white' : 'text-[#B43B1A]'
                }`}
              />
              <div>
                <p className="text-xs font-semibold leading-snug">{opt.title}</p>
                <p
                  className={`text-[10px] mt-0.5 leading-snug ${
                    opt.primary ? 'text-white/85' : 'text-[#6B5F57] dark:text-[#A0948B]'
                  }`}
                >
                  {opt.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
