import { Bell, Home, MessageCircle, Search, User } from 'lucide-react';
import { t, type LanguageCode, type TranslationKey } from '../services/i18n';
import type { AppTab } from '../types';

interface BottomNavProps {
  activeTab: AppTab;
  unreadNotifications: number;
  unreadChats: number;
  userAvatarUrl?: string;
  language?: LanguageCode;
  onTabChange: (tab: AppTab) => void;
}

const TABS: { id: AppTab; labelKey: TranslationKey; icon: typeof Home }[] = [
  { id: 'home', labelKey: 'nav.home', icon: Home },
  { id: 'search', labelKey: 'nav.search', icon: Search },
  { id: 'chat', labelKey: 'nav.chat', icon: MessageCircle },
  { id: 'notifications', labelKey: 'nav.alerts', icon: Bell },
  { id: 'profile', labelKey: 'nav.profile', icon: User },
];

export function BottomNav({
  activeTab,
  unreadNotifications,
  unreadChats,
  userAvatarUrl,
  language = 'en',
  onTabChange,
}: BottomNavProps) {
  return (
    <div className="fixed bottom-3 sm:bottom-4 left-0 right-0 z-40 px-3 sm:px-6 pointer-events-none">
      <nav
        aria-label="Primary bottom navigation"
        className="pointer-events-auto max-w-[520px] mx-auto bg-white/95 dark:bg-[#1B1816]/94 backdrop-blur-xl border border-[#E7DDD2] dark:border-[#2E2824] rounded-[28px] px-2 py-1.5 folio-dock-shadow"
      >
        <div className="grid grid-cols-5 items-center">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const label = t(tab.labelKey, language);
            const active = activeTab === tab.id;
            const isCenter = tab.id === 'chat';
            const badgeCount =
              tab.id === 'notifications'
                ? unreadNotifications
                : tab.id === 'chat'
                  ? unreadChats
                  : 0;
            const isAvatar = tab.id === 'profile' && Boolean(userAvatarUrl);

            if (isCenter) {
              return (
                <div key={tab.id} className="flex flex-col items-center justify-center -mt-6">
                  <button
                    type="button"
                    onClick={() => onTabChange(tab.id)}
                    aria-current={active ? 'page' : undefined}
                    aria-label={label}
                    className={`relative w-14 h-14 rounded-full flex items-center justify-center border-4 border-[#F7F3EE] dark:border-[#11100F] shadow-md folio-press cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D19] dark:focus-visible:ring-[#F26522] ${
                      active
                        ? 'bg-[#8C2D19] dark:bg-[#FF7B3D] text-white scale-105'
                        : 'bg-[#181310] dark:bg-[#F26522] text-white hover:bg-[#8C2D19] dark:hover:bg-[#FF7B3D]'
                    }`}
                  >
                    <Icon className="w-5 h-5" strokeWidth={2.2} />
                    {badgeCount > 0 && (
                      <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F26522] dark:bg-white text-white dark:text-[#181310] text-[10px] font-bold flex items-center justify-center tabular-nums shadow-xs">
                        {badgeCount > 99 ? '99+' : badgeCount}
                      </span>
                    )}
                  </button>
                  <span
                    className={`text-[10px] font-semibold mt-0.5 leading-none whitespace-nowrap transition-colors ${
                      active
                        ? 'text-[#8C2D19] dark:text-[#F27D3B]'
                        : 'text-[#66594F] dark:text-[#A99B90]'
                    }`}
                  >
                    {label}
                  </span>
                </div>
              );
            }

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] py-1.5 rounded-2xl folio-press cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8C2D19] dark:focus-visible:ring-[#F26522] ${
                  active
                    ? 'bg-[#FCECE4] dark:bg-[#2F1A13] text-[#8C2D19] dark:text-[#F27D3B]'
                    : 'text-[#6B5D53] dark:text-[#A99B90] hover:text-[#181310] dark:hover:text-[#FAF5EF]'
                }`}
              >
                <span className="relative flex items-center justify-center">
                  {isAvatar ? (
                    <img
                      src={userAvatarUrl}
                      alt=""
                      referrerPolicy="no-referrer"
                      className={`w-5 h-5 rounded-full object-cover object-top transition-transform ${
                        active ? 'ring-2 ring-[#8C2D19] dark:ring-[#F27D3B] scale-105' : 'opacity-90'
                      }`}
                    />
                  ) : (
                    <Icon
                      className={`w-[19px] h-[19px] transition-transform duration-200 ${
                        active ? 'scale-105' : ''
                      }`}
                      strokeWidth={active ? 2.3 : 1.85}
                    />
                  )}
                  {badgeCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F26522] text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                  )}
                </span>

                <span
                  className={`text-[10px] leading-none tracking-tight whitespace-nowrap ${
                    active ? 'font-semibold' : 'font-medium'
                  }`}
                >
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
