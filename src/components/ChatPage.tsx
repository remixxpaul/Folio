import {
  ArrowLeft,
  CalendarCheck,
  Check,
  CheckCheck,
  Info,
  Mic,
  MicOff,
  Phone,
  PhoneCall,
  PhoneOff,
  Search,
  Send,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  formatCurrency,
  formatRelativeDate,
  formatTimeShort,
  getInitials,
  getTradeMeta,
  type ChatConversation,
  type PublicProfile,
} from '../types';
import { AvailabilityBadge } from './AvailabilityBadge';
import { SafetyWarningBanner } from './SafetyWarningBanner';

interface ChatPageProps {
  conversations: ChatConversation[];
  activeWorkerId: string | null;
  workers: PublicProfile[];
  onSelectConversation: (workerId: string) => void;
  onStartChatWithWorker: (worker: PublicProfile, sendBookingCard: boolean) => void;
  onSendMessage: (workerId: string, text: string, kind?: 'text' | 'booking_card') => void;
  onLogCall: (workerId: string, mode: 'voice' | 'video', durationSeconds: number) => void;
  onOpenWorkerProfile: (worker: PublicProfile) => void;
  onBack: () => void;
}

interface ActiveCallState {
  workerId: string;
  workerName: string;
  workerAvatarUrl?: string;
  workerPhone?: string;
  mode: 'voice' | 'video';
  startedAt: number;
  connected: boolean;
  muted: boolean;
  speaker: boolean;
}

const QUICK_PROMPTS = [
  'Are you available this week?',
  'Can you share a quote?',
  'I would like to book you for a job.',
  'What time works best to call?',
];

export function ChatPage({
  conversations,
  activeWorkerId,
  workers,
  onSelectConversation,
  onStartChatWithWorker,
  onSendMessage,
  onLogCall,
  onOpenWorkerProfile,
  onBack,
}: ChatPageProps) {
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [draft, setDraft] = useState('');
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeWorkerId));
  const [activeCall, setActiveCall] = useState<ActiveCallState | null>(null);
  const [callSeconds, setCallSeconds] = useState(0);
  const [brokenAvatars, setBrokenAvatars] = useState<Set<string>>(new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (activeWorkerId) {
      setMobileShowThread(true);
    }
  }, [activeWorkerId]);

  const sortedConversations = useMemo(
    () =>
      [...conversations].sort(
        (a, b) => new Date(b.lastUpdated).getTime() - new Date(a.lastUpdated).getTime()
      ),
    [conversations]
  );

  const filteredConversations = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return sortedConversations;
    return sortedConversations.filter(
      (c) =>
        c.workerName.toLowerCase().includes(q) ||
        c.workerTrade.toLowerCase().includes(q) ||
        c.workerNeighborhood.toLowerCase().includes(q)
    );
  }, [sortedConversations, sidebarSearch]);

  const suggestedWorkers = useMemo(() => {
    const existingIds = new Set(conversations.map((c) => c.workerId));
    const q = sidebarSearch.trim().toLowerCase();
    return workers
      .filter((w) => !existingIds.has(w.uid))
      .filter(
        (w) =>
          !q ||
          w.displayName.toLowerCase().includes(q) ||
          getTradeMeta(w.primaryTrade).workerLabel.toLowerCase().includes(q)
      )
      .slice(0, 6);
  }, [workers, conversations, sidebarSearch]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.workerId === activeWorkerId) ?? null,
    [conversations, activeWorkerId]
  );

  const activeWorker = useMemo(
    () => (activeWorkerId ? workers.find((w) => w.uid === activeWorkerId) ?? null : null),
    [workers, activeWorkerId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, activeWorkerId]);

  // Live timer for in-app call overlay
  useEffect(() => {
    if (!activeCall) {
      setCallSeconds(0);
      return;
    }
    const connectTimer = window.setTimeout(() => {
      setActiveCall((prev) => (prev ? { ...prev, connected: true } : null));
    }, 1100);
    const interval = window.setInterval(() => {
      setCallSeconds((prev) => prev + 1);
    }, 1000);
    return () => {
      window.clearTimeout(connectTimer);
      window.clearInterval(interval);
    };
  }, [activeCall?.startedAt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation) return;
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(activeConversation.workerId, trimmed, 'text');
    setDraft('');
  };

  const handleStartCall = (mode: 'voice' | 'video') => {
    if (!activeConversation) return;
    setActiveCall({
      workerId: activeConversation.workerId,
      workerName: activeConversation.workerName,
      workerAvatarUrl: activeConversation.workerAvatarUrl,
      workerPhone: activeConversation.workerPhone,
      mode,
      startedAt: Date.now(),
      connected: false,
      muted: false,
      speaker: false,
    });
  };

  const handleEndCall = () => {
    if (!activeCall) return;
    const duration = activeCall.connected ? Math.max(1, callSeconds - 1) : 0;
    onLogCall(activeCall.workerId, activeCall.mode, duration);
    setActiveCall(null);
  };

  const formatCallTimer = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const renderAvatar = (name: string, url?: string, sizeCls = 'w-11 h-11') => {
    if (url && !brokenAvatars.has(url)) {
      return (
        <img
          src={url}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setBrokenAvatars((prev) => new Set(prev).add(url))}
          className={`${sizeCls} rounded-full object-cover object-top shrink-0 border border-[#E8E2DC] dark:border-[#2B2825]`}
        />
      );
    }
    return (
      <div
        className={`${sizeCls} rounded-full bg-[#B43B1A] text-white font-semibold text-sm flex items-center justify-center shrink-0`}
      >
        {getInitials(name)}
      </div>
    );
  };

  return (
    <section className="max-w-[1200px] mx-auto px-0 sm:px-8 py-0 sm:py-4 pb-24 sm:pb-24">
      <div className="bg-white dark:bg-[#171514] sm:border border-[#E8E2DC] dark:border-[#2B2825] sm:rounded-[24px] overflow-hidden flex h-[calc(100dvh-176px)] sm:h-[calc(100dvh-200px)] min-h-[460px]">
        {/* Left pane: Conversation list (WhatsApp sidebar) */}
        <aside
          className={`w-full md:w-[320px] lg:w-[340px] shrink-0 border-r border-[#E8E2DC] dark:border-[#2B2825] flex flex-col bg-white dark:bg-[#171514] ${
            mobileShowThread && activeConversation ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="px-4 py-3.5 border-b border-[#EFEAE4] dark:border-[#282421] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to browse"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-[#F3EFF1] dark:hover:bg-[#24201E] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <h1 className="text-lg font-bold text-[#14110F] dark:text-white">Messages</h1>
            </div>
            <span className="text-xs font-mono text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
              {conversations.length}
            </span>
          </div>

          <div className="p-3 border-b border-[#EFEAE4] dark:border-[#282421]">
            <label className="relative block">
              <span className="sr-only">Search chats</span>
              <Search className="w-4 h-4 text-[#6B5F57] dark:text-[#A0948B] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={sidebarSearch}
                onChange={(e) => setSidebarSearch(e.target.value)}
                placeholder="Search chats or workers..."
                className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#F4F0F2] dark:bg-[#0E0E0F] text-sm text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
              />
            </label>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#F0ECEE] dark:divide-[#24201E]">
            {filteredConversations.map((conv) => {
              const lastMsg = conv.messages[conv.messages.length - 1];
              const isSelected = conv.workerId === activeWorkerId;
              return (
                <button
                  key={conv.workerId}
                  type="button"
                  onClick={() => {
                    onSelectConversation(conv.workerId);
                    setMobileShowThread(true);
                  }}
                  className={`w-full px-4 py-3 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#F5ECF0] dark:bg-[#2A1B14]'
                      : 'hover:bg-[#F9F6F7] dark:hover:bg-[#1D171B]'
                  }`}
                >
                  <div className="relative shrink-0">
                    {renderAvatar(conv.workerName, conv.workerAvatarUrl)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#14110F] dark:text-white truncate">
                        {conv.workerName}
                      </p>
                      <span className="text-[11px] text-[#6B5F57] dark:text-[#A0948B] shrink-0 tabular-nums">
                        {formatTimeShort(conv.lastUpdated)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-0.5">
                      <p className="text-xs text-[#61564E] dark:text-[#A99E95] truncate">
                        {lastMsg ? (
                          <>
                            {lastMsg.sender === 'me' && lastMsg.kind !== 'call_log' && (
                              <span className="inline-flex align-middle mr-1">
                                <CheckCheck
                                  className={`w-3.5 h-3.5 ${
                                    lastMsg.status === 'read'
                                      ? 'text-[#34B7F1]'
                                      : 'text-[#A0948B]'
                                  }`}
                                />
                              </span>
                            )}
                            {lastMsg.text}
                          </>
                        ) : (
                          `${conv.workerTrade} · ${conv.workerNeighborhood}`
                        )}
                      </p>
                      {conv.unreadCount > 0 && (
                        <span className="min-w-[18px] h-[18px] px-1 rounded-full bg-[#B43B1A] text-white text-[10px] font-bold flex items-center justify-center shrink-0 tabular-nums">
                          {conv.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}

            {suggestedWorkers.length > 0 && (
              <div className="pt-3 pb-2">
                <p className="px-4 pb-2 text-[11px] font-mono text-[#6B5F57] dark:text-[#A0948B]">
                  Start a new chat
                </p>
                {suggestedWorkers.map((w) => {
                  const trade = getTradeMeta(w.primaryTrade);
                  return (
                    <button
                      key={w.uid}
                      type="button"
                      onClick={() => {
                        onStartChatWithWorker(w, false);
                        setMobileShowThread(true);
                      }}
                      className="w-full px-4 py-2.5 flex items-center gap-3 text-left hover:bg-[#F9F6F7] dark:hover:bg-[#1D171B] transition-colors cursor-pointer"
                    >
                      {renderAvatar(w.displayName, w.avatarUrl, 'w-9 h-9')}
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[#14110F] dark:text-white truncate">
                          {w.displayName}
                        </p>
                        <p className="text-xs text-[#61564E] dark:text-[#A99E95] truncate">
                          {trade.workerLabel} · {w.neighborhood}
                        </p>
                      </div>
                      <AvailabilityBadge available={w.available} compact />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>

        {/* Right pane: Active WhatsApp-inspired conversation */}
        <div
          className={`flex-1 flex flex-col min-w-0 bg-[#EFEAE2] dark:bg-[#0B090A] ${
            !mobileShowThread && activeConversation ? 'hidden md:flex' : 'flex'
          }`}
        >
          {activeConversation ? (
            <>
              {/* Chat Header */}
              <div className="px-4 py-3 bg-white dark:bg-[#171514] border-b border-[#E8E2DC] dark:border-[#2B2825] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileShowThread(false)}
                    aria-label="Show conversations"
                    className="md:hidden w-9 h-9 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-[#F3EFF1] dark:hover:bg-[#24201E] cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => activeWorker && onOpenWorkerProfile(activeWorker)}
                    className="flex items-center gap-3 min-w-0 text-left cursor-pointer group"
                  >
                    {renderAvatar(
                      activeConversation.workerName,
                      activeConversation.workerAvatarUrl,
                      'w-10 h-10'
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#14110F] dark:text-white truncate group-hover:text-[#B43B1A] transition-colors">
                        {activeConversation.workerName}
                      </p>
                      <div className="flex items-center gap-2 text-xs">
                        <AvailabilityBadge
                          available={activeConversation.workerAvailable}
                          compact
                        />
                        <span className="hidden sm:inline text-[#6B5F57] dark:text-[#A0948B] truncate">
                          · {activeConversation.workerTrade}
                        </span>
                      </div>
                    </div>
                  </button>
                </div>

                {/* Direct call & profile info actions */}
                <div className="flex items-center gap-1.5 shrink-0">
                  {activeConversation.workerPhone && (
                    <a
                      href={`tel:${activeConversation.workerPhone.replace(/[^\d+]/g, '')}`}
                      onClick={(e) => {
                        e.preventDefault();
                        handleStartCall('voice');
                      }}
                      title={`Call ${activeConversation.workerPhone}`}
                      aria-label={`Call ${activeConversation.workerName}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[#E8F6F0] dark:bg-[#162D24] text-[#B43B1A] dark:text-[#FB923C] hover:opacity-85 transition-opacity"
                    >
                      <Phone className="w-4 h-4" />
                    </a>
                  )}
                  {!activeConversation.workerPhone && (
                    <button
                      type="button"
                      onClick={() => handleStartCall('voice')}
                      aria-label={`Voice call ${activeConversation.workerName}`}
                      className="w-9 h-9 rounded-full flex items-center justify-center bg-[#E8F6F0] dark:bg-[#162D24] text-[#B43B1A] dark:text-[#FB923C] hover:opacity-85 transition-opacity cursor-pointer"
                    >
                      <Phone className="w-4 h-4" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleStartCall('video')}
                    aria-label={`Video call ${activeConversation.workerName}`}
                    className="w-9 h-9 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-[#F3EFF1] dark:hover:bg-[#24201E] cursor-pointer"
                  >
                    <Video className="w-4 h-4" />
                  </button>
                  {activeWorker && (
                    <button
                      type="button"
                      onClick={() => onOpenWorkerProfile(activeWorker)}
                      aria-label="View worker profile details"
                      className="w-9 h-9 rounded-full flex items-center justify-center text-[#61564E] dark:text-[#A99E95] hover:bg-[#F3EFF1] dark:hover:bg-[#24201E] cursor-pointer"
                    >
                      <Info className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Message Thread with subtle WhatsApp-style dot texture */}
              <div
                className="flex-1 overflow-y-auto px-4 sm:px-6 py-5 space-y-2.5"
                style={{
                  backgroundImage:
                    'radial-gradient(rgba(194,75,130,0.08) 1px, transparent 1px)',
                  backgroundSize: '20px 20px',
                }}
              >
                <div className="flex justify-center mb-3">
                  <span className="px-3 py-1 rounded-lg bg-white/85 dark:bg-[#19231D]/90 border border-[#E8E2DC] dark:border-[#2B2825] text-[11px] font-medium text-[#61564E] dark:text-[#A99E95]">
                    Today · Direct booking chat
                  </span>
                </div>

                {activeConversation.messages.map((msg) => {
                  if (msg.kind === 'call_log') {
                    return (
                      <div key={msg.id} className="flex justify-center my-2">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/90 dark:bg-[#18211C] border border-[#E8E2DC] dark:border-[#2B2825] text-xs text-[#61564E] dark:text-[#C5B3A6]">
                          <PhoneCall className="w-3.5 h-3.5 text-[#B43B1A] dark:text-[#FB923C]" />
                          <span>{msg.text}</span>
                          <span className="text-[10px] text-[#A0948B] tabular-nums">
                            {formatTimeShort(msg.timestamp)}
                          </span>
                        </div>
                      </div>
                    );
                  }

                  const mine = msg.sender === 'me';

                  if (msg.kind === 'booking_card') {
                    return (
                      <div
                        key={msg.id}
                        className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div className="max-w-[85%] sm:max-w-sm rounded-2xl overflow-hidden bg-white dark:bg-[#18211C] border border-[#D8E5DF] dark:border-[#29443A] shadow-xs">
                          <div className="px-4 py-2.5 bg-[#0F6E52] text-white flex items-center gap-2">
                            <CalendarCheck className="w-4 h-4 shrink-0" />
                            <span className="text-xs font-semibold">Booking request sent</span>
                          </div>
                          <div className="p-4 space-y-1.5 text-xs">
                            <p className="text-sm font-semibold text-[#14110F] dark:text-white">
                              {activeConversation.workerName}
                            </p>
                            <p className="text-[#61564E] dark:text-[#A99E95]">
                              {activeConversation.workerTrade} · {activeConversation.workerNeighborhood}
                            </p>
                            <p className="font-mono font-semibold text-[#0F6E52] dark:text-[#FB923C] tabular-nums">
                              {activeConversation.workerHourlyRate > 0
                                ? `${formatCurrency(activeConversation.workerHourlyRate)}/hr`
                                : 'Custom quote'}
                            </p>
                            <p className="text-[#61564E] dark:text-[#C4B7BE] pt-1 leading-relaxed">
                              {msg.text}
                            </p>
                            <div className="flex items-center justify-end gap-1 pt-1 text-[10px] text-[#6B5F57] dark:text-[#A0948B] tabular-nums">
                              <span>{formatTimeShort(msg.timestamp)}</span>
                              {mine &&
                                (msg.status === 'read' ? (
                                  <CheckCheck className="w-3.5 h-3.5 text-[#34B7F1]" />
                                ) : (
                                  <Check className="w-3.5 h-3.5" />
                                ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={msg.id}
                      className={`flex ${mine ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-3.5 py-2 shadow-xs ${
                          mine
                            ? 'bg-[#D9F5E8] dark:bg-[#0D5B47] text-[#111B21] dark:text-[#F4FAF7] rounded-tr-sm'
                            : 'bg-white dark:bg-[#201A1E] text-[#111B21] dark:text-[#F2F1EA] border border-[#E8E2DC]/80 dark:border-[#2B2825] rounded-tl-sm'
                        }`}
                      >
                        <p className="text-sm leading-relaxed whitespace-pre-line break-words">
                          {msg.text}
                        </p>
                        <div className="flex items-center justify-end gap-1 mt-1 text-[10px] text-[#5C6B64] dark:text-white/65 tabular-nums">
                          <span>{formatTimeShort(msg.timestamp)}</span>
                          {mine &&
                            (msg.status === 'read' ? (
                              <CheckCheck className="w-3.5 h-3.5 text-[#027EB5] dark:text-[#53BDEB]" />
                            ) : msg.status === 'delivered' ? (
                              <CheckCheck className="w-3.5 h-3.5" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            ))}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick booking prompts strip */}
              <div className="px-4 py-2 bg-[#F6F5F2] dark:bg-[#130F12] border-t border-[#E8E2DC] dark:border-[#282421] flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0">
                {QUICK_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() =>
                      onSendMessage(activeConversation.workerId, prompt, 'text')
                    }
                    className="h-7 px-3 rounded-full text-xs bg-white dark:bg-[#1E181C] border border-[#E5DDD5] dark:border-[#2B2825] text-[#14110F] dark:text-[#DCE3DC] hover:border-[#B43B1A] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                  >
                    {prompt}
                  </button>
                ))}
              </div>

              <SafetyWarningBanner variant="chat" />

              {/* Message Composer */}
              <form
                onSubmit={handleSubmit}
                className="px-3 sm:px-4 py-3 bg-white dark:bg-[#171514] border-t border-[#E8E2DC] dark:border-[#2B2825] flex items-center gap-2 shrink-0"
              >
                <button
                  type="button"
                  onClick={() =>
                    onSendMessage(
                      activeConversation.workerId,
                      `Hi ${activeConversation.workerName.split(' ')[0]}, I'd like to confirm a booking request for ${activeConversation.workerTrade.toLowerCase()} help in ${activeConversation.workerNeighborhood}.`,
                      'booking_card'
                    )
                  }
                  title="Send booking request card"
                  aria-label="Send booking request card"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#0F6E52] dark:text-[#FB923C] hover:bg-[#E8F6F0] dark:hover:bg-[#162D24] shrink-0 cursor-pointer transition-colors"
                >
                  <CalendarCheck className="w-5 h-5" />
                </button>
                <input
                  type="text"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Type a message..."
                  className="flex-1 h-11 px-4 rounded-full bg-[#F4F0F2] dark:bg-[#0E0E0F] text-sm text-[#14110F] dark:text-white placeholder:text-[#7A877E] focus:outline-none focus:ring-2 focus:ring-[#B43B1A]"
                />
                <button
                  type="submit"
                  disabled={!draft.trim()}
                  aria-label="Send message"
                  className="w-11 h-11 rounded-full bg-[#B43B1A] hover:bg-[#993014] disabled:opacity-45 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
              <div className="w-16 h-16 rounded-2xl bg-[#B43B1A]/15 text-[#B43B1A] dark:text-[#FB923C] flex items-center justify-center mb-4">
                <PhoneCall className="w-7 h-7" />
              </div>
              <h2 className="text-xl font-bold text-[#14110F] dark:text-white mb-2">
                Select a worker to chat or call
              </h2>
              <p className="text-sm text-[#61564E] dark:text-[#A99E95] max-w-sm">
                Tap Book now on any worker profile or pick someone from the left to send messages, share a booking request, or place a direct call.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* In-App Direct Call Overlay */}
      {activeCall && (
        <div
          className="fixed inset-0 z-50 bg-[#0E0E0F]/90 backdrop-blur-md flex items-center justify-center p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Calling ${activeCall.workerName}`}
        >
          <div className="w-full max-w-sm rounded-3xl ambient-plum-card border border-white/15 p-8 text-center text-white space-y-6">
            <div className="flex flex-col items-center gap-4">
              {renderAvatar(
                activeCall.workerName,
                activeCall.workerAvatarUrl,
                'w-24 h-24'
              )}
              <div>
                <h2 className="text-2xl font-bold text-[#14110F] dark:text-white">
                  {activeCall.workerName}
                </h2>
                <p className="text-sm text-[#61564E] dark:text-[#C5B3A6] mt-1 font-mono tabular-nums">
                  {activeCall.connected
                    ? `${activeCall.mode === 'video' ? 'Video call' : 'Connected'} · ${formatCallTimer(Math.max(0, callSeconds - 1))}`
                    : activeCall.mode === 'video'
                      ? 'Starting video call...'
                      : 'Ringing...'}
                </p>
                {activeCall.workerPhone && (
                  <a
                    href={`tel:${activeCall.workerPhone.replace(/[^\d+]/g, '')}`}
                    className="inline-block mt-2 text-xs font-mono text-[#B43B1A] dark:text-[#FB923C] underline"
                  >
                    Open phone dialer ({activeCall.workerPhone})
                  </a>
                )}
              </div>
            </div>

            <div className="flex items-center justify-center gap-4 pt-2">
              <button
                type="button"
                onClick={() =>
                  setActiveCall((prev) => (prev ? { ...prev, muted: !prev.muted } : null))
                }
                aria-label={activeCall.muted ? 'Unmute microphone' : 'Mute microphone'}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  activeCall.muted
                    ? 'bg-white text-[#14110F]'
                    : 'bg-black/25 dark:bg-white/15 text-[#14110F] dark:text-white'
                }`}
              >
                {activeCall.muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
              </button>

              <button
                type="button"
                onClick={handleEndCall}
                aria-label="End call"
                className="w-16 h-16 rounded-full bg-[#DC2626] hover:bg-[#B91C1C] text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <PhoneOff className="w-6 h-6" />
              </button>

              <button
                type="button"
                onClick={() =>
                  setActiveCall((prev) =>
                    prev ? { ...prev, speaker: !prev.speaker } : null
                  )
                }
                aria-label={activeCall.speaker ? 'Disable speaker' : 'Enable speaker'}
                className={`w-12 h-12 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                  activeCall.speaker
                    ? 'bg-white text-[#14110F]'
                    : 'bg-black/25 dark:bg-white/15 text-[#14110F] dark:text-white'
                }`}
              >
                {activeCall.speaker ? (
                  <VolumeX className="w-5 h-5" />
                ) : (
                  <Volume2 className="w-5 h-5" />
                )}
              </button>
            </div>
            <p className="text-[11px] text-[#6B5F57] dark:text-[#9EB0A3]">
              Started {formatRelativeDate(new Date(activeCall.startedAt))}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
