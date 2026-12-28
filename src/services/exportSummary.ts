import { convertFromUsd, getActiveCurrencyCode, getCurrencyOption } from './currency';
import {
  formatCurrency,
  getPaymentMethodLabel,
  getTradeMeta,
  PLATFORM_COMMISSION_PERCENT,
  type ActiveBookingTask,
  type Job,
  type PayoutRecord,
  type WorkerEarningsEntry,
} from '../types';

function formatCsvAmount(internalAmount: number): string {
  const code = getActiveCurrencyCode();
  const opt = getCurrencyOption(code);
  const converted = convertFromUsd(internalAmount, code);
  return opt.decimals === 0 ? String(Math.round(converted)) : converted.toFixed(opt.decimals);
}

export interface SummaryExportPayload {
  userName: string;
  userEmail?: string;
  earnings: WorkerEarningsEntry[];
  payouts: PayoutRecord[];
  tasks: ActiveBookingTask[];
  postedJobs?: Job[];
  assignedJobs?: Job[];
}

function escapeCsv(value: string | number | boolean | null | undefined): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function escapeHtml(value: string | number | null | undefined): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function dateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function formatDate(iso: string | Date | null | undefined): string {
  if (!iso) return '—';
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1500);
}

function buildFinanceRows(earnings: WorkerEarningsEntry[], payouts: PayoutRecord[]): string[] {
  const grossAll = earnings.reduce((s, e) => s + e.grossAmount, 0);
  const feeAll = earnings.reduce((s, e) => s + e.commissionAmount, 0);
  const netAll = earnings.reduce((s, e) => s + e.netAmount, 0);
  const paidNet = earnings.filter((e) => e.status === 'paid').reduce((s, e) => s + e.netAmount, 0);
  const escrowNet = earnings.filter((e) => e.status !== 'paid').reduce((s, e) => s + e.netAmount, 0);
  const totalWithdrawn = payouts
    .filter((p) => p.status !== 'failed')
    .reduce((s, p) => s + p.amount, 0);
  const available = Math.max(0, Math.round((paidNet - totalWithdrawn) * 100) / 100);

  const code = getActiveCurrencyCode();
  const lines: string[] = [
    'FINANCE SUMMARY',
    ['Metric', `Amount (${code})`].map(escapeCsv).join(','),
    ['Gross job value', formatCsvAmount(grossAll)].map(escapeCsv).join(','),
    [`Platform commission (${PLATFORM_COMMISSION_PERCENT}%)`, formatCsvAmount(feeAll)].map(escapeCsv).join(','),
    ['Total net earnings', formatCsvAmount(netAll)].map(escapeCsv).join(','),
    ['Released net earnings', formatCsvAmount(paidNet)].map(escapeCsv).join(','),
    ['Held in escrow / pending', formatCsvAmount(escrowNet)].map(escapeCsv).join(','),
    ['Total withdrawn payouts', formatCsvAmount(totalWithdrawn)].map(escapeCsv).join(','),
    ['Available balance to withdraw', formatCsvAmount(available)].map(escapeCsv).join(','),
    '',
    'EARNINGS LEDGER',
    [
      'Date',
      'Job Title',
      'Client',
      'Category',
      'Payment Method',
      `Gross (${code})`,
      `Commission (${code})`,
      `Net (${code})`,
      'Status',
    ]
      .map(escapeCsv)
      .join(','),
  ];

  for (const e of earnings) {
    lines.push(
      [
        formatDate(e.date),
        e.jobTitle,
        e.clientName,
        getTradeMeta(e.category).label,
        e.paymentMethod ? getPaymentMethodLabel(e.paymentMethod) : '—',
        formatCsvAmount(e.grossAmount),
        formatCsvAmount(e.commissionAmount),
        formatCsvAmount(e.netAmount),
        e.status,
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  lines.push('');
  lines.push('PAYOUT WITHDRAWALS');
  lines.push(
    ['Date', 'Reference', 'Method', 'Destination', `Amount (${code})`, 'Status', 'Note']
      .map(escapeCsv)
      .join(',')
  );

  for (const p of payouts) {
    lines.push(
      [
        formatDate(p.createdAt),
        p.reference,
        p.methodLabel,
        p.destinationHint,
        formatCsvAmount(p.amount),
        p.status,
        p.note || '',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  return lines;
}

function buildTaskRows(
  tasks: ActiveBookingTask[],
  postedJobs: Job[] = [],
  assignedJobs: Job[] = []
): string[] {
  const code = getActiveCurrencyCode();
  const lines: string[] = [
    'TASK HISTORY & BOOKINGS',
    [
      'Updated',
      'Task Title',
      'Category',
      'Neighborhood',
      'Worker',
      'Client',
      'Payment Method',
      'Payment Status',
      `Gross (${code})`,
      `Worker Net (${code})`,
      'Steps Done',
      'Worker Confirmed',
      'Client Confirmed',
      'Rating Given',
    ]
      .map(escapeCsv)
      .join(','),
  ];

  for (const t of tasks) {
    const done = t.checklist.filter((c) => c.done).length;
    lines.push(
      [
        formatDate(t.updatedAt),
        t.title,
        getTradeMeta(t.category).label,
        t.neighborhood,
        t.workerName,
        t.clientName,
        getPaymentMethodLabel(t.paymentMethod),
        t.paymentStatus,
        formatCsvAmount(t.grossAmount),
        formatCsvAmount(t.netAmount),
        `${done}/${t.checklist.length}`,
        t.workerConfirmedDone ? 'Yes' : 'No',
        t.clientConfirmedDone ? 'Yes' : 'No',
        t.rated && t.ratingGiven ? `${t.ratingGiven}/5` : '—',
      ]
        .map(escapeCsv)
        .join(',')
    );
  }

  const allBoardJobs = [
    ...postedJobs.map((j) => ({ role: 'Posted', job: j })),
    ...assignedJobs.map((j) => ({ role: 'Assigned', job: j })),
  ];
  if (allBoardJobs.length > 0) {
    lines.push('');
    lines.push('BOARD JOB HISTORY');
    lines.push(
      ['Role', 'Title', 'Category', 'Neighborhood', `Budget (${code})`, 'Mode', 'Status', 'Created']
        .map(escapeCsv)
        .join(',')
    );
    for (const item of allBoardJobs) {
      lines.push(
        [
          item.role,
          item.job.title,
          getTradeMeta(item.job.category).label,
          item.job.neighborhood,
          formatCsvAmount(item.job.budget),
          item.job.claimMode,
          item.job.status,
          formatDate(item.job.createdAt),
        ]
          .map(escapeCsv)
          .join(',')
      );
    }
  }

  return lines;
}

export function exportFinanceCsv(payload: SummaryExportPayload): void {
  const header = [
    `Folio Finance Summary — ${payload.userName}`,
    `Generated: ${formatDate(new Date())}`,
    '',
  ];
  const csv = [...header, ...buildFinanceRows(payload.earnings, payload.payouts)].join('\n');
  triggerDownload(csv, `folio-finance-summary-${dateStamp()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportPayoutsCsv(userName: string, payouts: PayoutRecord[]): void {
  const code = getActiveCurrencyCode();
  const lines = [
    `Folio Payout History — ${userName}`,
    `Generated: ${formatDate(new Date())}`,
    '',
    ['Date', 'Reference', 'Method', 'Destination', `Amount (${code})`, 'Status', 'Note']
      .map(escapeCsv)
      .join(','),
    ...payouts.map((p) =>
      [
        formatDate(p.createdAt),
        p.reference,
        p.methodLabel,
        p.destinationHint,
        formatCsvAmount(p.amount),
        p.status,
        p.note || '',
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];
  triggerDownload(lines.join('\n'), `folio-payout-history-${dateStamp()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportTaskHistoryCsv(payload: SummaryExportPayload): void {
  const header = [
    `Folio Task History — ${payload.userName}`,
    `Generated: ${formatDate(new Date())}`,
    '',
  ];
  const csv = [
    ...header,
    ...buildTaskRows(payload.tasks, payload.postedJobs, payload.assignedJobs),
  ].join('\n');
  triggerDownload(csv, `folio-task-history-${dateStamp()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportCombinedSummaryCsv(payload: SummaryExportPayload): void {
  const header = [
    `Folio Finance & Task History Summary — ${payload.userName}`,
    payload.userEmail ? `Account: ${payload.userEmail}` : '',
    `Generated: ${formatDate(new Date())}`,
    '',
  ].filter((line, idx) => idx !== 1 || Boolean(line));
  const csv = [
    ...header,
    ...buildFinanceRows(payload.earnings, payload.payouts),
    '',
    ...buildTaskRows(payload.tasks, payload.postedJobs, payload.assignedJobs),
  ].join('\n');
  triggerDownload(csv, `folio-full-summary-${dateStamp()}.csv`, 'text/csv;charset=utf-8;');
}

export function exportSummaryJson(payload: SummaryExportPayload): void {
  const grossAll = payload.earnings.reduce((s, e) => s + e.grossAmount, 0);
  const feeAll = payload.earnings.reduce((s, e) => s + e.commissionAmount, 0);
  const netAll = payload.earnings.reduce((s, e) => s + e.netAmount, 0);
  const paidNet = payload.earnings
    .filter((e) => e.status === 'paid')
    .reduce((s, e) => s + e.netAmount, 0);
  const totalWithdrawn = payload.payouts
    .filter((p) => p.status !== 'failed')
    .reduce((s, p) => s + p.amount, 0);

  const data = {
    generatedAt: new Date().toISOString(),
    account: {
      name: payload.userName,
      email: payload.userEmail || null,
    },
    financeTotals: {
      commissionPercent: PLATFORM_COMMISSION_PERCENT,
      grossJobValue: Math.round(grossAll * 100) / 100,
      commissionPaid: Math.round(feeAll * 100) / 100,
      totalNetEarnings: Math.round(netAll * 100) / 100,
      releasedNetEarnings: Math.round(paidNet * 100) / 100,
      totalWithdrawn: Math.round(totalWithdrawn * 100) / 100,
      availableToWithdraw: Math.max(0, Math.round((paidNet - totalWithdrawn) * 100) / 100),
    },
    earningsLedger: payload.earnings,
    payoutHistory: payload.payouts,
    taskHistory: payload.tasks,
  };
  triggerDownload(
    JSON.stringify(data, null, 2),
    `folio-summary-${dateStamp()}.json`,
    'application/json;charset=utf-8;'
  );
}

export function exportPrintableStatementHtml(payload: SummaryExportPayload): void {
  const grossAll = payload.earnings.reduce((s, e) => s + e.grossAmount, 0);
  const feeAll = payload.earnings.reduce((s, e) => s + e.commissionAmount, 0);
  const netAll = payload.earnings.reduce((s, e) => s + e.netAmount, 0);
  const paidNet = payload.earnings
    .filter((e) => e.status === 'paid')
    .reduce((s, e) => s + e.netAmount, 0);
  const totalWithdrawn = payload.payouts
    .filter((p) => p.status !== 'failed')
    .reduce((s, p) => s + p.amount, 0);
  const available = Math.max(0, Math.round((paidNet - totalWithdrawn) * 100) / 100);
  const completedTasks = payload.tasks.filter((t) => t.paymentStatus === 'released');

  const earningsRows = payload.earnings
    .map(
      (e) => `
      <tr>
        <td>${escapeHtml(formatDate(e.date))}</td>
        <td>${escapeHtml(e.jobTitle)}</td>
        <td>${escapeHtml(e.clientName)}</td>
        <td>${escapeHtml(getTradeMeta(e.category).label)}</td>
        <td style="text-align:right">${escapeHtml(formatCurrency(e.grossAmount))}</td>
        <td style="text-align:right;color:#7A5638">-${escapeHtml(formatCurrency(e.commissionAmount))}</td>
        <td style="text-align:right;color:#0E7A56;font-weight:600">${escapeHtml(formatCurrency(e.netAmount))}</td>
        <td>${escapeHtml(e.status)}</td>
      </tr>`
    )
    .join('');

  const payoutRows = payload.payouts
    .map(
      (p) => `
      <tr>
        <td>${escapeHtml(formatDate(p.createdAt))}</td>
        <td style="font-family:monospace">${escapeHtml(p.reference)}</td>
        <td>${escapeHtml(p.methodLabel)} (${escapeHtml(p.destinationHint)})</td>
        <td style="text-align:right;font-weight:600">${escapeHtml(formatCurrency(p.amount))}</td>
        <td>${escapeHtml(p.status)}</td>
      </tr>`
    )
    .join('');

  const taskRows = payload.tasks
    .map((t) => {
      const done = t.checklist.filter((c) => c.done).length;
      return `
      <tr>
        <td>${escapeHtml(formatDate(t.updatedAt))}</td>
        <td>${escapeHtml(t.title)}</td>
        <td>${escapeHtml(t.workerName)} / ${escapeHtml(t.clientName)}</td>
        <td>${escapeHtml(getPaymentMethodLabel(t.paymentMethod))}</td>
        <td style="text-align:center">${done}/${t.checklist.length}</td>
        <td style="text-align:center">${t.rated && t.ratingGiven ? `${t.ratingGiven}★` : '—'}</td>
        <td>${escapeHtml(t.paymentStatus.replace('_', ' '))}</td>
      </tr>`;
    })
    .join('');

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Folio Statement — ${escapeHtml(payload.userName)}</title>
<style>
  body { font-family: system-ui, -apple-system, sans-serif; color: #161114; max-width: 960px; margin: 32px auto; padding: 0 24px; }
  h1 { margin: 0 0 4px; font-size: 26px; }
  h2 { margin: 28px 0 10px; font-size: 16px; border-bottom: 1px solid #E4DFE2; padding-bottom: 6px; }
  .meta { color: #6E646A; font-size: 13px; margin-bottom: 20px; }
  .grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
  .card { border: 1px solid #E4DFE2; border-radius: 12px; padding: 14px; background: #FAF8F9; }
  .label { font-size: 11px; color: #6E646A; }
  .val { font-size: 20px; font-weight: 700; margin-top: 4px; font-family: ui-monospace, monospace; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; }
  th, td { padding: 9px 8px; border-bottom: 1px solid #ECE7EA; text-align: left; }
  th { font-size: 11px; color: #6E646A; background: #F8F6F7; }
  .footer { margin-top: 32px; font-size: 11px; color: #8E848A; text-align: center; }
  @media print { body { margin: 12px; } .no-print { display: none; } }
</style>
</head>
<body>
  <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px">
    <div>
      <h1>Folio Finance &amp; Task Statement</h1>
      <div class="meta">${escapeHtml(payload.userName)}${payload.userEmail ? ` · ${escapeHtml(payload.userEmail)}` : ''} · Generated ${escapeHtml(formatDate(new Date()))}</div>
    </div>
    <button class="no-print" onclick="window.print()" style="padding:8px 14px;border-radius:999px;border:1px solid #2D4C3B;background:#2D4C3B;color:#fff;font-weight:600;cursor:pointer">Print / Save PDF</button>
  </div>

  <div class="grid">
    <div class="card"><div class="label">Gross Value</div><div class="val">${escapeHtml(formatCurrency(grossAll))}</div></div>
    <div class="card"><div class="label">Commission (${PLATFORM_COMMISSION_PERCENT}%)</div><div class="val" style="color:#7A5638">-${escapeHtml(formatCurrency(feeAll))}</div></div>
    <div class="card"><div class="label">Net Earnings</div><div class="val" style="color:#2D4C3B">${escapeHtml(formatCurrency(netAll))}</div></div>
    <div class="card"><div class="label">Available to Withdraw</div><div class="val">${escapeHtml(formatCurrency(available))}</div></div>
  </div>

  <h2>Earnings Ledger (${payload.earnings.length})</h2>
  <table>
    <thead><tr><th>Date</th><th>Job</th><th>Client</th><th>Category</th><th style="text-align:right">Gross</th><th style="text-align:right">Fee</th><th style="text-align:right">Net</th><th>Status</th></tr></thead>
    <tbody>${earningsRows || '<tr><td colspan="8" style="text-align:center;color:#8E848A">No earnings recorded yet.</td></tr>'}</tbody>
  </table>

  <h2>Payout Withdrawals (${payload.payouts.length} · Total ${escapeHtml(formatCurrency(totalWithdrawn))})</h2>
  <table>
    <thead><tr><th>Date</th><th>Reference</th><th>Destination</th><th style="text-align:right">Amount</th><th>Status</th></tr></thead>
    <tbody>${payoutRows || '<tr><td colspan="5" style="text-align:center;color:#8E848A">No payouts requested yet.</td></tr>'}</tbody>
  </table>

  <h2>Task History (${payload.tasks.length} total · ${completedTasks.length} completed)</h2>
  <table>
    <thead><tr><th>Updated</th><th>Task</th><th>Worker / Client</th><th>Method</th><th style="text-align:center">Steps</th><th style="text-align:center">Rating</th><th>Status</th></tr></thead>
    <tbody>${taskRows || '<tr><td colspan="7" style="text-align:center;color:#8E848A">No tasks recorded yet.</td></tr>'}</tbody>
  </table>

  <div class="footer">Generated locally from your Folio account records. Flat ${PLATFORM_COMMISSION_PERCENT}% service fee applied on completed jobs.</div>
</body>
</html>`;

  triggerDownload(
    html,
    `folio-statement-${dateStamp()}.html`,
    'text/html;charset=utf-8;'
  );
}
