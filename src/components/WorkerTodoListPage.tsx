import {
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Clock,
  CreditCard,
  Download,
  MapPin,
  Plus,
  ShieldCheck,
  Sparkles,
  Star,
  UserCheck,
} from 'lucide-react';
import { type CSSProperties, useEffect, useMemo, useRef, useState } from 'react';
import { exportTaskHistoryCsv, type SummaryExportPayload } from '../services/exportSummary';
import {
  formatCurrency,
  getPaymentMethodLabel,
  getTradeMeta,
  PLATFORM_COMMISSION_PERCENT,
  type AccountMode,
  type ActiveBookingTask,
} from '../types';

const CELEBRATION_SPARKS: Array<{
  x: string;
  y: string;
  rot: string;
  delay: string;
  color: string;
  shape: 'dot' | 'diamond';
}> = [
  { x: '-30px', y: '-26px', rot: '45deg', delay: '30ms', color: 'var(--folio-glow, #F97316)', shape: 'diamond' },
  { x: '0px', y: '-36px', rot: '0deg', delay: '60ms', color: '#F59E0B', shape: 'dot' },
  { x: '32px', y: '-24px', rot: '35deg', delay: '40ms', color: 'var(--folio-accent, #B43B1A)', shape: 'diamond' },
  { x: '38px', y: '4px', rot: '20deg', delay: '90ms', color: '#10B981', shape: 'dot' },
  { x: '26px', y: '30px', rot: '50deg', delay: '70ms', color: 'var(--folio-glow, #F97316)', shape: 'diamond' },
  { x: '-4px', y: '36px', rot: '0deg', delay: '100ms', color: '#FBBF24', shape: 'dot' },
  { x: '-32px', y: '26px', rot: '-40deg', delay: '55ms', color: '#10B981', shape: 'diamond' },
  { x: '-38px', y: '-2px', rot: '-15deg', delay: '85ms', color: 'var(--folio-accent, #B43B1A)', shape: 'dot' },
];

function CelebrationCheckmark({
  celebrate,
  size = 'lg',
}: {
  celebrate: boolean;
  size?: 'lg' | 'sm';
}) {
  const boxClass = size === 'lg' ? 'w-11 h-11' : 'w-6 h-6';
  const svgClass = size === 'lg' ? 'w-6 h-6' : 'w-3.5 h-3.5';

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${boxClass}`}>
      {celebrate && (
        <>
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#F97316] animate-celebrate-ring pointer-events-none"
          />
          <span
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-2 border-[#B43B1A]/70 dark:border-[#FB923C]/70 animate-celebrate-ring-delayed pointer-events-none"
          />
          {size === 'lg' &&
            CELEBRATION_SPARKS.map((spark, idx) => (
              <span
                key={idx}
                aria-hidden="true"
                className={`absolute left-1/2 top-1/2 pointer-events-none animate-spark-burst ${
                  spark.shape === 'diamond' ? 'w-2 h-2 rounded-[2px]' : 'w-2 h-2 rounded-full'
                }`}
                style={
                  {
                    backgroundColor: spark.color,
                    '--sx': spark.x,
                    '--sy': spark.y,
                    '--sr': spark.rot,
                    '--sd': spark.delay,
                  } as CSSProperties
                }
              />
            ))}
        </>
      )}
      <span
        className={`relative z-10 inline-flex items-center justify-center rounded-full bg-[#B43B1A] dark:bg-[#F97316] text-white shadow-sm ${boxClass} ${
          celebrate ? 'animate-celebrate-pop' : ''
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={size === 'lg' ? 3 : 3.2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={svgClass}
          aria-hidden="true"
        >
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            className={celebrate ? 'animate-check-draw' : undefined}
          />
        </svg>
      </span>
    </span>
  );
}

interface WorkerTodoListPageProps {
  tasks: ActiveBookingTask[];
  currentUid: string;
  accountMode: AccountMode;
  exportPayload?: SummaryExportPayload;
  onExported?: (label: string) => void;
  onToggleChecklistItem: (taskId: string, itemId: string) => void;
  onAddChecklistItem: (taskId: string, label: string) => void;
  onWorkerConfirmDone: (taskId: string) => void;
  onClientConfirmDone: (taskId: string) => void;
  onOpenPaymentForTask: (task: ActiveBookingTask) => void;
  onOpenRateForTask: (task: ActiveBookingTask) => void;
  onBack?: () => void;
}

type TaskTab = 'worker' | 'client' | 'completed';

export function WorkerTodoListPage({
  tasks,
  currentUid,
  accountMode,
  exportPayload,
  onExported,
  onToggleChecklistItem,
  onAddChecklistItem,
  onWorkerConfirmDone,
  onClientConfirmDone,
  onOpenPaymentForTask,
  onOpenRateForTask,
  onBack,
}: WorkerTodoListPageProps) {
  const [tab, setTab] = useState<TaskTab>(accountMode === 'worker' ? 'worker' : 'client');
  const [newStepDraft, setNewStepDraft] = useState<Record<string, string>>({});
  const [celebratingIds, setCelebratingIds] = useState<Set<string>>(() => new Set());
  const [justCheckedSteps, setJustCheckedSteps] = useState<Set<string>>(() => new Set());
  const [celebrationSeq, setCelebrationSeq] = useState<Record<string, number>>({});

  // Track previous dual-confirmation state so newly confirmed tasks trigger a spring celebration
  // and remain visible briefly in the active tab instead of vanishing immediately into Completed.
  const prevConfirmedRef = useRef<Map<string, boolean>>(new Map());
  const celebrationTimersRef = useRef<Map<string, number>>(new Map());
  const stepTimersRef = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    const prev = prevConfirmedRef.current;
    const newlyCompleted: string[] = [];

    for (const task of tasks) {
      const bothNow = task.workerConfirmedDone && task.clientConfirmedDone;
      const wasBoth = prev.get(task.id);
      if (wasBoth === false && bothNow) {
        newlyCompleted.push(task.id);
      }
      prev.set(task.id, bothNow);
    }

    if (newlyCompleted.length > 0) {
      setCelebratingIds((curr) => {
        const next = new Set(curr);
        newlyCompleted.forEach((id) => next.add(id));
        return next;
      });
      setCelebrationSeq((curr) => {
        const next = { ...curr };
        newlyCompleted.forEach((id) => {
          next[id] = (next[id] || 0) + 1;
        });
        return next;
      });

      for (const id of newlyCompleted) {
        const existing = celebrationTimersRef.current.get(id);
        if (existing) window.clearTimeout(existing);
        const timer = window.setTimeout(() => {
          setCelebratingIds((curr) => {
            if (!curr.has(id)) return curr;
            const next = new Set(curr);
            next.delete(id);
            return next;
          });
          celebrationTimersRef.current.delete(id);
        }, 3800);
        celebrationTimersRef.current.set(id, timer);
      }
    }
  }, [tasks]);

  useEffect(() => {
    const celTimers = celebrationTimersRef.current;
    const stpTimers = stepTimersRef.current;
    return () => {
      celTimers.forEach((t) => window.clearTimeout(t));
      celTimers.clear();
      stpTimers.forEach((t) => window.clearTimeout(t));
      stpTimers.clear();
    };
  }, []);

  const handleToggleStep = (taskId: string, itemId: string, currentlyDone: boolean) => {
    onToggleChecklistItem(taskId, itemId);
    if (!currentlyDone) {
      const key = `${taskId}:${itemId}`;
      setJustCheckedSteps((curr) => {
        const next = new Set(curr);
        next.add(key);
        return next;
      });
      const prevTimer = stepTimersRef.current.get(key);
      if (prevTimer) window.clearTimeout(prevTimer);
      const timer = window.setTimeout(() => {
        setJustCheckedSteps((curr) => {
          if (!curr.has(key)) return curr;
          const next = new Set(curr);
          next.delete(key);
          return next;
        });
        stepTimersRef.current.delete(key);
      }, 650);
      stepTimersRef.current.set(key, timer);
    }
  };

  const workerTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.workerId === currentUid &&
          (t.paymentStatus !== 'released' || celebratingIds.has(t.id))
      ),
    [tasks, currentUid, celebratingIds]
  );

  const clientTasks = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.clientId === currentUid &&
          (t.paymentStatus !== 'released' || celebratingIds.has(t.id))
      ),
    [tasks, currentUid, celebratingIds]
  );

  const completedTasks = useMemo(
    () => tasks.filter((t) => t.paymentStatus === 'released'),
    [tasks]
  );

  const visibleTasks =
    tab === 'worker' ? workerTasks : tab === 'client' ? clientTasks : completedTasks;

  const totalPendingSteps = workerTasks.reduce(
    (sum, t) => sum + t.checklist.filter((c) => !c.done).length,
    0
  );

  const handleAddStep = (taskId: string) => {
    const label = (newStepDraft[taskId] || '').trim();
    if (!label) return;
    onAddChecklistItem(taskId, label);
    setNewStepDraft((prev) => ({ ...prev, [taskId]: '' }));
  };

  return (
    <div className="space-y-6">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to profile</span>
        </button>
      )}

      {/* Hero summary */}
      <div className="ambient-moss-card border border-[#EED9CB] dark:border-[#3D2B22] rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] inline-flex items-center gap-1.5">
            <ClipboardList className="w-3.5 h-3.5" />
            <span>Job to-do list &amp; dual confirmation</span>
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#14110F] dark:text-white">
            Active tasks &amp; checklists
          </h2>
          <p className="text-sm text-[#61564E] dark:text-[#C5B3A6] max-w-xl">
            Track every step of booked jobs. Both worker and client must confirm completion before escrowed funds release and ratings unlock.
          </p>
        </div>

        <div className="grid grid-cols-3 gap-2.5 shrink-0">
          <div className="bg-white/80 dark:bg-black/25 rounded-xl px-4 py-3 text-center">
            <p className="font-mono text-xl font-bold text-[#14110F] dark:text-white tabular-nums">
              {workerTasks.length}
            </p>
            <p className="text-[11px] text-[#54635C] dark:text-[#C5B3A6]">To-do jobs</p>
          </div>
          <div className="bg-white/80 dark:bg-black/25 rounded-xl px-4 py-3 text-center">
            <p className="font-mono text-xl font-bold text-[#A86E18] dark:text-[#D49B45] tabular-nums">
              {totalPendingSteps}
            </p>
            <p className="text-[11px] text-[#54635C] dark:text-[#C5B3A6]">Steps left</p>
          </div>
          <div className="bg-white/80 dark:bg-black/25 rounded-xl px-4 py-3 text-center">
            <p className="font-mono text-xl font-bold text-[#B43B1A] dark:text-[#FB923C] tabular-nums">
              {completedTasks.length}
            </p>
            <p className="text-[11px] text-[#54635C] dark:text-[#C5B3A6]">Completed</p>
          </div>
        </div>
      </div>

      {/* Filter Tabs + Export Task History */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#EFEAE4] dark:bg-[#171514] border border-transparent dark:border-[#2B2825]">
          {(
            [
              { id: 'worker', label: `Worker To-Do (${workerTasks.length})` },
              { id: 'client', label: `Client Bookings (${clientTasks.length})` },
              { id: 'completed', label: `Completed (${completedTasks.length})` },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer transition-colors ${
                tab === item.id
                  ? 'bg-white dark:bg-[#2B2523] text-[#14110F] dark:text-white shadow-xs'
                  : 'text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {exportPayload && (
          <button
            type="button"
            onClick={() => {
              exportTaskHistoryCsv(exportPayload);
              onExported?.('Task history CSV downloaded');
            }}
            className="h-9 px-3.5 rounded-xl bg-white dark:bg-[#171514] border border-[#E5DDD5] dark:border-[#2B2825] hover:border-[#B43B1A]/60 text-xs font-semibold text-[#14110F] dark:text-white inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#B43B1A]" />
            <span>Export task history</span>
          </button>
        )}
      </div>

      {/* Task Cards */}
      {visibleTasks.length === 0 ? (
        <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-10 text-center space-y-2">
          <ClipboardList className="w-8 h-8 mx-auto text-[#A0948B]" />
          <h3 className="text-lg font-semibold text-[#14110F] dark:text-white">
            No jobs in this view yet
          </h3>
          <p className="text-sm text-[#61564E] dark:text-[#A99E95] max-w-md mx-auto">
            {tab === 'worker'
              ? 'Claim an open job in Worker mode to manage its step-by-step checklist here.'
              : tab === 'client'
                ? 'Book a worker and confirm payment into escrow to track progress and release funds once finished.'
                : 'Jobs appear here once both worker and client confirm completion.'}
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {visibleTasks.map((task) => {
            const trade = getTradeMeta(task.category);
            const isWorkerView = task.workerId === currentUid;
            const isClientView = task.clientId === currentUid;
            const totalSteps = task.checklist.length;
            const doneSteps = task.checklist.filter((c) => c.done).length;
            const pct = totalSteps > 0 ? Math.round((doneSteps / totalSteps) * 100) : 0;
            const bothConfirmed = task.workerConfirmedDone && task.clientConfirmedDone;
            const isCelebrating = bothConfirmed && celebratingIds.has(task.id);
            const celKey = celebrationSeq[task.id] || 0;

            return (
              <article
                key={task.id}
                className={`bg-white dark:bg-[#171514] border rounded-2xl overflow-hidden transition-all ${
                  isCelebrating
                    ? 'folio-celebrate-card'
                    : 'border-[#E8E2DC] dark:border-[#2B2825]'
                }`}
              >
                {/* Dual confirmation spring celebration banner */}
                {bothConfirmed && (
                  <div
                    key={`banner-${task.id}-${celKey}`}
                    className={`px-5 sm:px-6 py-3.5 border-b flex flex-wrap items-center justify-between gap-3 ${
                      isCelebrating
                        ? 'bg-[#FEF0E7] dark:bg-[#2A1B14] border-[#F2C9A8] dark:border-[#63361F] animate-celebrate-banner'
                        : 'bg-[#FAF5F0] dark:bg-[#1F1A17] border-[#EFEAE4] dark:border-[#2C2622]'
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CelebrationCheckmark celebrate={isCelebrating} size="lg" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#14110F] dark:text-white inline-flex items-center gap-1.5">
                          <span>Both parties confirmed!</span>
                          {isCelebrating && (
                            <Sparkles className="w-3.5 h-3.5 text-[#F97316] shrink-0" />
                          )}
                        </p>
                        <p className="text-xs text-[#61564E] dark:text-[#C5B3A6]">
                          Task complete · {formatCurrency(task.netAmount)} released from escrow
                        </p>
                      </div>
                    </div>
                    {tab !== 'completed' && (
                      <button
                        type="button"
                        onClick={() => setTab('completed')}
                        className="h-8 px-3.5 rounded-full bg-white/90 dark:bg-black/25 border border-[#E6D5C3] dark:border-[#4A362B] text-[11px] font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:bg-white cursor-pointer transition-colors"
                      >
                        View in Completed
                      </button>
                    )}
                  </div>
                )}

                {/* Header */}
                <div className="p-5 sm:p-6 border-b border-[#EFEAE4] dark:border-[#282421] space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-medium text-[#B43B1A] dark:text-[#FB923C]">
                          {trade.label}
                        </span>
                        <span className="text-[#9E949A]">·</span>
                        <span className="inline-flex items-center gap-1 text-[#61564E] dark:text-[#A99E95]">
                          <MapPin className="w-3.5 h-3.5" />
                          {task.neighborhood}
                        </span>
                        <span className="text-[#9E949A]">·</span>
                        <span className="inline-flex items-center gap-1 text-[#61564E] dark:text-[#A99E95]">
                          <Clock className="w-3.5 h-3.5" />
                          {task.dueLabel}
                        </span>
                      </div>
                      <h3 className="text-xl font-bold text-[#14110F] dark:text-white leading-snug">
                        {task.title}
                      </h3>
                      <p className="text-sm text-[#61564E] dark:text-[#A99E95]">
                        {task.description}
                      </p>
                      <p className="text-xs text-[#6B5F57] dark:text-[#A0948B]">
                        {isWorkerView ? (
                          <>
                            Client:{' '}
                            <span className="font-semibold text-[#14110F] dark:text-white">
                              {task.clientName}
                            </span>
                          </>
                        ) : (
                          <>
                            Worker:{' '}
                            <span className="font-semibold text-[#14110F] dark:text-white">
                              {task.workerName}
                            </span>
                          </>
                        )}
                      </p>
                    </div>

                    {/* Escrow / Payout Summary Box */}
                    <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] p-3.5 min-w-[210px] space-y-2 shrink-0">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="inline-flex items-center gap-1 text-[#61564E] dark:text-[#A99E95]">
                          <CreditCard className="w-3.5 h-3.5" />
                          {getPaymentMethodLabel(task.paymentMethod)}
                        </span>
                        {task.paymentStatus === 'released' ? (
                          <span className="font-semibold text-[#B43B1A] dark:text-[#FB923C]">
                            Paid
                          </span>
                        ) : task.paymentStatus === 'escrow_held' ? (
                          <span className="font-semibold text-[#A86E18] dark:text-[#D49B45]">
                            Escrow held
                          </span>
                        ) : (
                          <span className="font-semibold text-[#B43B1A]">
                            Awaiting pay
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
                          Gross total
                        </span>
                        <span className="font-mono text-base font-bold text-[#14110F] dark:text-white tabular-nums">
                          {formatCurrency(task.grossAmount)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-[11px] pt-1.5 border-t border-[#EFEAE4] dark:border-[#282421] tabular-nums">
                        <span className="text-[#6B5F57] dark:text-[#A0948B]">
                          Worker net ({100 - PLATFORM_COMMISSION_PERCENT}%)
                        </span>
                        <span className="font-mono font-semibold text-[#B43B1A] dark:text-[#FB923C]">
                          {formatCurrency(task.netAmount)}
                        </span>
                      </div>
                      {task.paymentAccountHint && (
                        <p className="text-[10px] font-mono text-[#A0948B] truncate">
                          Acct: {task.paymentAccountHint}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Per-job checklist progress bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-[#14110F] dark:text-white">
                        Task progress
                      </span>
                      <span className="font-mono text-[#61564E] dark:text-[#A99E95] tabular-nums">
                        {doneSteps} / {totalSteps} steps done ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-[#EFEAE4] dark:bg-white/10 overflow-hidden relative">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ease-out relative overflow-hidden ${
                          pct === 100 || bothConfirmed ? 'bg-[#B43B1A] dark:bg-[#F97316]' : 'bg-[#B43B1A]'
                        }`}
                        style={{ width: `${bothConfirmed ? 100 : pct}%` }}
                      >
                        {isCelebrating && (
                          <span
                            aria-hidden="true"
                            className="absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/45 to-transparent animate-progress-sheen"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Dual Confirmation Status Row */}
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <span
                      key={`w-${task.id}-${task.workerConfirmedDone ? 'y' : 'n'}-${celKey}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        task.workerConfirmedDone
                          ? `bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C] ${
                              isCelebrating ? 'animate-check-spring' : ''
                            }`
                          : 'bg-[#F3EFF1] dark:bg-[#24201E] text-[#6B5F57] dark:text-[#A99E95]'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {task.workerConfirmedDone ? 'Worker confirmed done' : 'Worker pending'}
                    </span>
                    <span
                      key={`c-${task.id}-${task.clientConfirmedDone ? 'y' : 'n'}-${celKey}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        task.clientConfirmedDone
                          ? `bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C] ${
                              isCelebrating ? 'animate-check-spring' : ''
                            }`
                          : 'bg-[#F3EFF1] dark:bg-[#24201E] text-[#6B5F57] dark:text-[#A99E95]'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      {task.clientConfirmedDone ? 'Client confirmed done' : 'Client pending'}
                    </span>
                    <span
                      key={`b-${task.id}-${bothConfirmed ? 'y' : 'n'}-${celKey}`}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        bothConfirmed
                          ? `bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C] ${
                              isCelebrating ? 'animate-celebrate-pop' : ''
                            }`
                          : 'bg-[#FDF6E7] dark:bg-[#2F2414] text-[#A87008] dark:text-[#D49B45]'
                      }`}
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      {bothConfirmed ? 'Escrow released' : 'Dual sign-off required'}
                    </span>
                  </div>
                </div>

                {/* Interactive To-Do Checklist */}
                <div className="p-5 sm:p-6 space-y-3">
                  <h4 className="text-xs font-mono font-medium text-[#6B5F57] dark:text-[#A0948B]">
                    To-do checklist
                  </h4>
                  <ul className="space-y-2">
                    {task.checklist.map((item, idx) => {
                      const stepKey = `${task.id}:${item.id}`;
                      const stepSpring = justCheckedSteps.has(stepKey);
                      const celebrateStep = isCelebrating && item.done;
                      return (
                        <li key={item.id}>
                          <button
                            type="button"
                            onClick={() => handleToggleStep(task.id, item.id, item.done)}
                            disabled={task.paymentStatus === 'released'}
                            className={`w-full flex items-center gap-3 p-3 rounded-xl border text-left transition-all disabled:opacity-90 cursor-pointer disabled:cursor-default ${
                              celebrateStep
                                ? 'bg-[#FFF6F0] dark:bg-[#221915] border-[#F2C9A8] dark:border-[#5C341E]'
                                : 'bg-[#F6F5F2] dark:bg-[#0E0E0F] border-[#EFEAE4] dark:border-[#282421] hover:border-[#B43B1A]/50'
                            }`}
                          >
                            <span
                              className={`relative w-5 h-5 rounded-md flex items-center justify-center shrink-0 border transition-colors ${
                                item.done
                                  ? `bg-[#B43B1A] border-[#B43B1A] text-white ${
                                      stepSpring || celebrateStep ? 'animate-check-spring' : ''
                                    }`
                                  : 'bg-white dark:bg-[#171514] border-[#CFC6CB] dark:border-[#493E45]'
                              }`}
                              style={
                                celebrateStep
                                  ? { animationDelay: `${Math.min(idx * 60, 300)}ms` }
                                  : undefined
                              }
                            >
                              {celebrateStep && (
                                <span
                                  aria-hidden="true"
                                  className="absolute inset-0 rounded-md border border-[#F97316] animate-celebrate-ring pointer-events-none"
                                  style={{ animationDelay: `${Math.min(idx * 60, 300)}ms` }}
                                />
                              )}
                              {item.done && (
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="currentColor"
                                  strokeWidth="3.2"
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                >
                                  <path
                                    d="M5 12.5l4.5 4.5L19 7.5"
                                    className={
                                      stepSpring || celebrateStep ? 'animate-check-draw' : undefined
                                    }
                                    style={
                                      celebrateStep
                                        ? { animationDelay: `${Math.min(idx * 60 + 60, 360)}ms` }
                                        : undefined
                                    }
                                  />
                                </svg>
                              )}
                            </span>
                            <span
                              className={`text-sm flex-1 transition-colors ${
                                item.done
                                  ? 'line-through text-[#7A877E]'
                                  : 'text-[#14110F] dark:text-white'
                              }`}
                            >
                              {item.label}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>

                  {/* Add custom checklist item while active */}
                  {task.paymentStatus !== 'released' && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        handleAddStep(task.id);
                      }}
                      className="flex gap-2 pt-1"
                    >
                      <input
                        type="text"
                        value={newStepDraft[task.id] || ''}
                        onChange={(e) =>
                          setNewStepDraft((prev) => ({ ...prev, [task.id]: e.target.value }))
                        }
                        placeholder="Add a task step..."
                        className="flex-1 h-10 px-3.5 text-sm bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#2B2825] rounded-xl text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                      />
                      <button
                        type="submit"
                        disabled={!(newStepDraft[task.id] || '').trim()}
                        className="h-10 px-3.5 rounded-xl bg-[#EFEAE4] dark:bg-[#24201E] hover:bg-[#DFD7DC] dark:hover:bg-[#31262D] text-[#14110F] dark:text-white text-xs font-semibold inline-flex items-center gap-1 disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add</span>
                      </button>
                    </form>
                  )}
                </div>

                {/* Action Footer */}
                <div
                  className={`px-5 sm:px-6 py-4 border-t border-[#EFEAE4] dark:border-[#282421] flex flex-wrap items-center justify-between gap-3 ${
                    isCelebrating
                      ? 'bg-[#FEF4EC] dark:bg-[#231914]'
                      : 'bg-[#FAF7F4] dark:bg-[#131211]'
                  }`}
                >
                  {task.paymentStatus === 'awaiting_payment' && isClientView ? (
                    <>
                      <p className="text-xs text-[#B43B1A] dark:text-[#FB923C]">
                        Confirm payment method to hold {formatCurrency(task.grossAmount)} in escrow.
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenPaymentForTask(task)}
                        className="h-10 px-5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs sm:text-sm font-semibold cursor-pointer transition-colors"
                      >
                        Pay &amp; confirm escrow
                      </button>
                    </>
                  ) : task.paymentStatus === 'released' ? (
                    <>
                      <div className="text-xs text-[#B43B1A] dark:text-[#FB923C] font-medium inline-flex items-center gap-2">
                        <CelebrationCheckmark celebrate={isCelebrating} size="sm" />
                        <span>
                          Transaction finished · {formatCurrency(task.netAmount)} released to worker
                        </span>
                      </div>
                      {isClientView && !task.rated ? (
                        <button
                          type="button"
                          onClick={() => onOpenRateForTask(task)}
                          className="h-9 px-4 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Star className="w-3.5 h-3.5" />
                          <span>Rate {task.workerName.split(' ')[0]}</span>
                        </button>
                      ) : task.rated ? (
                        <span className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#A86E18] dark:text-[#D49B45]">
                          <Star className="w-3.5 h-3.5 fill-current" />
                          Rated {task.ratingGiven ?? 5}.0 / 5
                        </span>
                      ) : null}
                    </>
                  ) : isWorkerView ? (
                    !task.workerConfirmedDone ? (
                      <>
                        <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                          {doneSteps === totalSteps
                            ? 'All checklist steps finished! Notify the client to confirm.'
                            : 'Complete steps above, then confirm the job is done.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => onWorkerConfirmDone(task.id)}
                          className="h-10 px-5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Confirm work is done</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-[#B43B1A] dark:text-[#FB923C] font-medium">
                          Client notified — waiting for client sign-off to release{' '}
                          {formatCurrency(task.netAmount)}.
                        </p>
                        <button
                          type="button"
                          onClick={() => onClientConfirmDone(task.id)}
                          className="h-9 px-3.5 rounded-xl border border-[#C6DDD3] dark:border-[#2F5346] text-[#B43B1A] dark:text-[#FB923C] text-xs font-semibold hover:bg-[#FFF1E8] dark:hover:bg-[#2A1B14] cursor-pointer transition-colors"
                        >
                          Simulate client confirm
                        </button>
                      </>
                    )
                  ) : (
                    // Client View while active
                    task.workerConfirmedDone ? (
                      <>
                        <p className="text-xs font-medium text-[#B43B1A] dark:text-[#FB923C]">
                          {task.workerName} marked this task done — confirm to release payment &amp; rate.
                        </p>
                        <button
                          type="button"
                          onClick={() => onClientConfirmDone(task.id)}
                          className="h-10 px-5 rounded-xl bg-[#B43B1A] hover:bg-[#993014] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors"
                        >
                          <ShieldCheck className="w-4 h-4" />
                          <span>Confirm work finished &amp; release payment</span>
                        </button>
                      </>
                    ) : (
                      <>
                        <p className="text-xs text-[#61564E] dark:text-[#A99E95]">
                          {formatCurrency(task.grossAmount)} held securely in escrow until both confirm.
                        </p>
                        <button
                          type="button"
                          onClick={() => onClientConfirmDone(task.id)}
                          className="h-9 px-4 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-white text-xs font-semibold hover:bg-[#EFEAE4] dark:hover:bg-[#24201E] cursor-pointer"
                        >
                          Mark task confirmed
                        </button>
                      </>
                    )
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
