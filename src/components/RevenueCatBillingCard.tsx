import { CheckCircle2, RefreshCw, ShieldCheck, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { ugxToUsd } from '../services/currency';
import {
  FOLIO_REVENUECAT_PLANS,
  getInitialRevenueCatStatus,
  syncRevenueCatSubscriber,
  type RevenueCatConnectionStatus,
} from '../services/revenueCatService';
import { formatCurrency } from '../types';

interface RevenueCatBillingCardProps {
  userId: string;
}

export function RevenueCatBillingCard({ userId }: RevenueCatBillingCardProps) {
  const [status, setStatus] = useState<RevenueCatConnectionStatus>(() =>
    getInitialRevenueCatStatus(userId)
  );
  const [syncing, setSyncing] = useState(false);

  const handleSync = async () => {
    setSyncing(true);
    try {
      const next = await syncRevenueCatSubscriber(userId);
      setStatus(next);
    } finally {
      setSyncing(false);
    }
  };

  useEffect(() => {
    if (status.configured) {
      void handleSync();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  return (
    <section className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-2xl p-5 sm:p-6 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-semibold text-[#B43B1A] dark:text-[#FB923C] inline-flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" />
            <span>RevenueCat Billing &amp; Plans</span>
          </p>
          <h3 className="text-lg font-semibold text-[#14110F] dark:text-white">
            Subscriptions &amp; entitlements
          </h3>
          <p className="text-xs text-[#61564E] dark:text-[#A99E95] max-w-xl">
            Manage optional Folio Pro Worker and Client Protection Plus plans through RevenueCat Web Billing.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`px-2.5 py-1 rounded-full text-[11px] font-semibold inline-flex items-center gap-1.5 ${
              status.entitlement.active
                ? 'bg-[#E7F6EE] dark:bg-[#12261C] text-[#1D6B48] dark:text-[#6EE7B7]'
                : status.configured
                  ? 'bg-[#FFF1E8] dark:bg-[#2A1B14] text-[#B43B1A] dark:text-[#FB923C]'
                  : 'bg-[#F3EFF1] dark:bg-[#24201E] text-[#61564E] dark:text-[#B9ADA2]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {status.entitlement.active
              ? 'Pro Active'
              : status.configured
                ? 'Connected (Free tier)'
                : 'Ready to connect'}
          </span>

          {status.configured && (
            <button
              type="button"
              onClick={handleSync}
              disabled={syncing}
              className="h-8 px-3 rounded-xl border border-[#E5DDD5] dark:border-[#2B2825] text-[11px] font-semibold text-[#14110F] dark:text-white inline-flex items-center gap-1.5 hover:border-[#B43B1A]/60 disabled:opacity-50 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          )}
        </div>
      </div>

      {!status.configured && (
        <div className="rounded-xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E8E2DC] dark:border-[#2B2825] px-4 py-3 text-xs text-[#61564E] dark:text-[#B5A89D] leading-relaxed">
          RevenueCat billing is wired and ready. Add your public web SDK key as{' '}
          <span className="font-mono font-semibold text-[#14110F] dark:text-white">
            VITE_REVENUECAT_PUBLIC_API_KEY
          </span>{' '}
          in Secrets to activate live subscriber checks and checkout offerings. No charges are processed until connected.
        </div>
      )}

      {status.error && (
        <div className="rounded-xl bg-[#FDF2F4] dark:bg-[#331820] border border-[#F0C8D2] dark:border-[#602C3B] px-3.5 py-2.5 text-xs text-[#9E2442] dark:text-[#F6A6B8]">
          {status.error}
        </div>
      )}

      <div className="grid sm:grid-cols-2 gap-3.5">
        {FOLIO_REVENUECAT_PLANS.map((plan) => {
          const isCurrent =
            status.entitlement.active && status.entitlement.productIdentifier === plan.id;
          return (
            <div
              key={plan.id}
              className="rounded-2xl border border-[#E8E2DC] dark:border-[#2B2825] bg-[#FAF8F6] dark:bg-[#131211] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-bold text-[#14110F] dark:text-white">
                      {plan.title}
                    </h4>
                    <p className="text-[11px] text-[#6B5F57] dark:text-[#A0948B]">
                      {plan.subtitle}
                    </p>
                  </div>
                  {plan.badge && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FEF0E7] dark:bg-[#2C1A12] text-[#B43B1A] dark:text-[#FDBA74] text-[10px] font-semibold shrink-0">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <p className="font-mono text-base font-bold text-[#14110F] dark:text-white tabular-nums">
                  {formatCurrency(ugxToUsd(plan.priceUgx))}
                  <span className="text-[11px] font-normal text-[#6B5F57] dark:text-[#A0948B]">
                    {' '}
                    / month
                  </span>
                </p>

                <ul className="space-y-1 text-[11px] text-[#61564E] dark:text-[#B5A89D]">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#1D6B48] dark:text-[#6EE7B7] shrink-0 mt-0.5" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || !status.configured}
                onClick={handleSync}
                className="w-full h-9 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-white dark:bg-[#1E1A18] text-xs font-semibold text-[#14110F] dark:text-white hover:border-[#B43B1A]/60 disabled:opacity-55 disabled:cursor-not-allowed cursor-pointer transition-colors"
              >
                {isCurrent
                  ? 'Active plan'
                  : status.configured
                    ? 'Check entitlement status'
                    : 'Connect RevenueCat key to subscribe'}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
