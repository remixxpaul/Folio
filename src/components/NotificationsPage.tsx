import {
  Bell,
  BellOff,
  Briefcase,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Gavel,
  MessageCircle,
  Send,
  Star,
  Trash2,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import type { LanguageCode } from '../services/i18n';
import {
  formatRelativeDate,
  type LocalNotification,
  type NotificationCategory,
  type NotificationStatus,
} from '../types';
import { PageTutorialTip } from './PageTutorialTip';

interface NotificationsPageProps {
  notifications: LocalNotification[];
  browserAlertsEnabled: boolean;
  language?: LanguageCode;
  showTutorial?: boolean;
  onDismissTutorial?: () => void;
  onSkipAllTutorials?: () => void;
  onToggleBrowserAlerts: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onDismiss: (id: string) => void;
  onClearAll: () => void;
  onOpenAction: (notification: LocalNotification) => void;
}

type NotifFilter = 'all' | 'unread' | NotificationStatus;

function statusBadgeMeta(status: NotificationStatus) {
  if (status === 'pending') {
    return {
      label: 'Pending',
      icon: Clock,
      cls: 'text-[#9A6512] dark:text-[#F0BD68]',
    };
  }
  if (status === 'completed') {
    return {
      label: 'Completed',
      icon: CheckCircle2,
      cls: 'text-[#1F7A4D] dark:text-[#7CD4A6]',
    };
  }
  if (status === 'rejected') {
    return {
      label: 'Rejected',
      icon: XCircle,
      cls: 'text-[#B42318] dark:text-[#F89C8E]',
    };
  }
  return {
    label: 'Update',
    icon: Bell,
    cls: 'text-[#B43B1A] dark:text-[#FB923C]',
  };
}

function categoryIcon(category: NotificationCategory) {
  switch (category) {
    case 'bid_setup':
    case 'bid_finished':
      return Gavel;
    case 'request_sent':
      return Send;
    case 'request_rejected':
      return XCircle;
    case 'booking':
      return CalendarCheck;
    case 'message':
      return MessageCircle;
    case 'profile':
      return UserCheck;
    case 'review':
      return Star;
    default:
      return Briefcase;
  }
}

export function NotificationsPage({
  notifications,
  browserAlertsEnabled,
  language = 'en',
  showTutorial = false,
  onDismissTutorial,
  onSkipAllTutorials,
  onToggleBrowserAlerts,
  onMarkRead,
  onMarkAllRead,
  onDismiss,
  onClearAll,
  onOpenAction,
}: NotificationsPageProps) {
  const [filter, setFilter] = useState<NotifFilter>('all');

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const filtered = useMemo(() => {
    return notifications.filter((n) => {
      if (filter === 'all') return true;
      if (filter === 'unread') return !n.read;
      return n.status === filter;
    });
  }, [notifications, filter]);

  const filterTabs: { id: NotifFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: notifications.length },
    { id: 'unread', label: 'Unread', count: unreadCount },
    {
      id: 'pending',
      label: 'Pending',
      count: notifications.filter((n) => n.status === 'pending').length,
    },
    {
      id: 'completed',
      label: 'Completed',
      count: notifications.filter((n) => n.status === 'completed').length,
    },
    {
      id: 'rejected',
      label: 'Rejected',
      count: notifications.filter((n) => n.status === 'rejected').length,
    },
  ];

  const supportsBrowserNotifs =
    typeof window !== 'undefined' && 'Notification' in window;

  return (
    <section className="max-w-[920px] mx-auto px-5 sm:px-8 py-8 sm:py-10 pb-28 space-y-6">
      <PageTutorialTip
        pageId="notifications"
        visible={showTutorial}
        language={language}
        onDismiss={() => onDismissTutorial?.()}
        onSkipAll={() => onSkipAllTutorials?.()}
      />

      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-mono text-[#B43B1A] dark:text-[#FB923C] mb-1">Activity</p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181310] dark:text-[#FAF5EF]">
            Notifications
          </h1>
          <p className="text-sm text-[#6B5F57] dark:text-[#A99E95] mt-1 tabular-nums">
            {unreadCount > 0
              ? `${unreadCount} unread ${unreadCount === 1 ? 'update' : 'updates'} for bids, requests, and messages`
              : 'All caught up on your bids, requests, and messages.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {supportsBrowserNotifs && (
            <button
              type="button"
              onClick={onToggleBrowserAlerts}
              className={`h-9 px-3.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                browserAlertsEnabled
                  ? 'bg-[#FDF3EE] dark:bg-[#2A1D16] border-[#EBCBB8] dark:border-[#4D3324] text-[#B43B1A] dark:text-[#FB923C]'
                  : 'bg-white dark:bg-[#191614] border-[#E5DDD5] dark:border-[#2E2926] text-[#6B5F57] dark:text-[#A99E95]'
              }`}
            >
              {browserAlertsEnabled ? (
                <Bell className="w-3.5 h-3.5" />
              ) : (
                <BellOff className="w-3.5 h-3.5" />
              )}
              <span>{browserAlertsEnabled ? 'Device alerts on' : 'Enable device alerts'}</span>
            </button>
          )}
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="h-9 px-3.5 rounded-xl text-xs font-semibold bg-[#B43B1A] hover:bg-[#993014] text-white inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Mark all read</span>
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="h-9 px-3.5 rounded-xl text-xs font-medium border border-[#E5DDD5] dark:border-[#2E2926] bg-white dark:bg-[#191614] text-[#6B5F57] dark:text-[#A99E95] hover:text-[#181310] dark:hover:text-white inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear all</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter segmented bar */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {filterTabs.map((tab) => {
          const active = filter === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`h-9 px-4 rounded-full text-xs font-medium whitespace-nowrap shrink-0 border transition-colors cursor-pointer tabular-nums ${
                active
                  ? 'bg-[#B43B1A] border-[#B43B1A] text-white'
                  : 'bg-white dark:bg-[#191614] border-[#E5DDD5] dark:border-[#2E2926] text-[#181310] dark:text-[#E8E0D9] hover:border-[#B43B1A]/60'
              }`}
            >
              {tab.label} ({tab.count})
            </button>
          );
        })}
      </div>

      {/* Spaced Notification Cards — unified warm palette */}
      {filtered.length > 0 ? (
        <div className="space-y-4">
          {filtered.map((item) => {
            const Icon = categoryIcon(item.category);
            const meta = statusBadgeMeta(item.status);
            const StatusIcon = meta.icon;
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 sm:p-6 flex items-start gap-4 transition-all shadow-xs ${
                  !item.read
                    ? 'bg-[#FEF6F0] dark:bg-[#221A15] border-[#EBCAB5] dark:border-[#4A3224]'
                    : 'bg-white dark:bg-[#181513] border-[#E7DFD6] dark:border-[#2B2622]'
                }`}
              >
                <div
                  className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    item.status === 'completed'
                      ? 'bg-[#EAF6EF] dark:bg-[#172C21] text-[#1F7A4D] dark:text-[#7CD4A6]'
                      : item.status === 'rejected'
                        ? 'bg-[#FDEEEB] dark:bg-[#2F1A17] text-[#B42318] dark:text-[#F89C8E]'
                        : item.status === 'pending'
                          ? 'bg-[#FEF5E6] dark:bg-[#2E2313] text-[#9A6512] dark:text-[#F0BD68]'
                          : 'bg-[#FBEFE8] dark:bg-[#2E1E16] text-[#B43B1A] dark:text-[#FB923C]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>

                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <h2 className="text-[15px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
                        {item.title}
                      </h2>
                      {!item.read && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#B43B1A]/12 text-[#B43B1A] dark:bg-[#FB923C]/20 dark:text-[#FDB885]">
                          New
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-[#786B61] dark:text-[#A3968C] tabular-nums shrink-0">
                      {formatRelativeDate(item.createdAt)}
                    </span>
                  </div>

                  <p className="text-sm text-[#5C5048] dark:text-[#B8ACA2] leading-relaxed">
                    {item.body}
                  </p>

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5">
                    <span
                      className={`inline-flex items-center gap-1.5 text-xs font-medium ${meta.cls}`}
                    >
                      <StatusIcon className="w-3.5 h-3.5" />
                      {meta.label}
                    </span>

                    <div className="flex items-center gap-4 text-xs">
                      {item.actionTab && (
                        <button
                          type="button"
                          onClick={() => onOpenAction(item)}
                          className="font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
                        >
                          {item.actionLabel || 'Open'}
                        </button>
                      )}
                      {!item.read && (
                        <button
                          type="button"
                          onClick={() => onMarkRead(item.id)}
                          className="text-[#6B5F57] dark:text-[#A99E95] hover:text-[#181310] dark:hover:text-white cursor-pointer"
                        >
                          Mark read
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDismiss(item.id)}
                        className="text-[#918378] hover:text-[#B42318] dark:hover:text-[#F89C8E] cursor-pointer"
                      >
                        Dismiss
                      </button>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="bg-white dark:bg-[#181513] border border-[#E7DFD6] dark:border-[#2B2622] rounded-3xl px-6 py-16 text-center">
          <div className="w-12 h-12 rounded-2xl bg-[#F5EFE8] dark:bg-[#241F1C] text-[#6B5F57] dark:text-[#A99E95] flex items-center justify-center mx-auto mb-3">
            <Bell className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-semibold text-[#181310] dark:text-[#FAF5EF] mb-1">
            No notifications here
          </h2>
          <p className="text-sm text-[#6B5F57] dark:text-[#A99E95] max-w-sm mx-auto">
            You will receive instant alerts with an optional chime whenever you open a bid, finish a job, send a request, or receive a message.
          </p>
        </div>
      )}
    </section>
  );
}
