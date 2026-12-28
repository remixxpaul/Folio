import { ArrowRight, Moon, Percent, ShieldCheck, Sun } from 'lucide-react';
import { useState } from 'react';
import authBotanicalImg from '../assets/images/folio_auth_botanical.jpg';
import { PLATFORM_COMMISSION_PERCENT, type AuthMode } from '../types';
import { FolioLogo } from './FolioLogo';
import { LegalTermsModal } from './LegalDocumentsView';

interface AuthScreenProps {
  mode: AuthMode;
  theme: 'dark' | 'light';
  busy: boolean;
  error: string | null;
  reason?: string;
  initialReferralCode?: string | null;
  onModeChange: (mode: AuthMode) => void;
  onToggleTheme: () => void;
  onGoogleAuth: (acceptedTerms: boolean, referralCode?: string) => void;
  onEmailAuth: (payload: {
    mode: AuthMode;
    email: string;
    password: string;
    displayName?: string;
    acceptedTerms?: boolean;
    referralCode?: string;
  }) => void;
}

export function AuthScreen({
  mode,
  theme,
  busy,
  error,
  reason,
  initialReferralCode,
  onModeChange,
  onToggleTheme,
  onGoogleAuth,
  onEmailAuth,
}: AuthScreenProps) {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [referralCode, setReferralCode] = useState(initialReferralCode || '');
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setLocalError('Enter both your email address and password.');
      return;
    }
    if (mode === 'signup' && password.length < 6) {
      setLocalError('Password must be at least 6 characters.');
      return;
    }
    if (mode === 'signup' && !acceptedTerms) {
      setLocalError(
        `Please accept the Terms & Conditions (including the ${PLATFORM_COMMISSION_PERCENT}% worker commission notice) before creating your account.`
      );
      return;
    }
    setLocalError(null);
    onEmailAuth({
      mode,
      email: email.trim(),
      password,
      displayName: displayName.trim(),
      acceptedTerms: mode === 'signup' ? acceptedTerms : undefined,
      referralCode: mode === 'signup' && referralCode.trim() ? referralCode.trim().toUpperCase() : undefined,
    });
  };

  const handleGoogleClick = () => {
    if (mode === 'signup' && !acceptedTerms) {
      setLocalError(
        `Please accept the Terms & Conditions (including the ${PLATFORM_COMMISSION_PERCENT}% worker commission notice) to continue.`
      );
      return;
    }
    setLocalError(null);
    onGoogleAuth(acceptedTerms, referralCode.trim() ? referralCode.trim().toUpperCase() : undefined);
  };

  const shownError = localError || error;

  return (
    <div className="min-h-screen bg-[#F4F4EE] dark:bg-[#0E0E0F] text-[#14110F] dark:text-[#F2F1EA] flex flex-col">
      <header className="w-full max-w-[1200px] mx-auto px-5 sm:px-8 h-16 flex items-center justify-between">
        <FolioLogo size="md" wordmarkClassName="text-[22px]" />

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="w-9 h-9 rounded-full flex items-center justify-center bg-white dark:bg-[#1C1917] border border-[#E5DDD5] dark:border-[#2F2A27] text-[#B43B1A] dark:text-[#FB923C] hover:bg-[#EFEAE4] dark:hover:bg-[#262220] folio-press cursor-pointer"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 max-w-[1200px] w-full mx-auto px-5 sm:px-8 py-6 sm:py-10 grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Editorial Visual Panel */}
        <section className="lg:col-span-6 hidden lg:block animate-fade-up">
          <div className="relative rounded-[32px] overflow-hidden aspect-[4/4.6] max-h-[640px] w-full folio-shadow bg-[#171514]">
            <img
              src={authBotanicalImg}
              alt="Sunlit craftsman doorway overlooking a lush olive garden"
              className="absolute inset-0 w-full h-full object-cover animate-hero-drift"
            />
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-t from-[#0E0E0F]/92 via-[#0E0E0F]/32 to-[#0E0E0F]/15"
            />

            <div className="relative z-10 h-full flex flex-col justify-between p-9">
              <span className="inline-flex self-start items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[11px] font-medium text-[#F6F5F2]">
                <ShieldCheck className="w-3.5 h-3.5 text-[#FDBA74]" />
                Escrow-protected local craft
              </span>

              <div className="space-y-4">
                <h1 className="font-display text-4xl xl:text-[46px] font-semibold tracking-tight leading-[1.06] text-white balance-text">
                  Good work deserves calm, fair connections.
                </h1>
                <p className="text-sm text-white/82 max-w-[44ch] leading-relaxed">
                  Connect with trusted painters, nannies, gardeners, and handypeople nearby — or compete on live reverse-price bids with transparent earnings.
                </p>

                <div className="pt-4 border-t border-white/18 grid grid-cols-3 gap-4 text-white">
                  <div>
                    <p className="font-mono text-lg font-bold tabular-nums">4.9★</p>
                    <p className="text-[11px] text-white/70">Avg pro rating</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold tabular-nums">12%</p>
                    <p className="text-[11px] text-white/70">Flat commission</p>
                  </div>
                  <div>
                    <p className="font-mono text-lg font-bold tabular-nums">2-Way</p>
                    <p className="text-[11px] text-white/70">Completion hold</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Clean Editorial Auth Card */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto animate-fade-up stagger-1">
          <div className="bg-white dark:bg-[#171514] border border-[#E8E2DC] dark:border-[#2B2825] rounded-[28px] p-6 sm:p-8 folio-shadow">
            <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#EFEAE4] dark:bg-[#0E0E0F] mb-6">
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  onModeChange('login');
                }}
                className={`h-10 text-sm font-semibold rounded-full transition-all duration-200 cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-[#2A2623] text-[#14110F] dark:text-[#F6F5F2] shadow-xs'
                    : 'text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  onModeChange('signup');
                }}
                className={`h-10 text-sm font-semibold rounded-full transition-all duration-200 cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white dark:bg-[#2A2623] text-[#14110F] dark:text-[#F6F5F2] shadow-xs'
                    : 'text-[#61564E] dark:text-[#A99E95] hover:text-[#14110F] dark:hover:text-white'
                }`}
              >
                Sign up
              </button>
            </div>

            <div key={mode} className="mb-6 animate-page-enter">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#14110F] dark:text-[#F2F1EA]">
                {mode === 'login' ? 'Welcome back' : 'Create your account'}
              </h2>
              <p className="text-sm text-[#61564E] dark:text-[#A99E95] mt-1">
                {reason ||
                  (mode === 'login'
                    ? 'Log in to access the Folio marketplace and your messages.'
                    : 'Start hiring nearby pros or offering your skills.')}
              </p>
            </div>

            {shownError && (
              <div className="mb-5 p-3.5 rounded-2xl bg-[#FDF2F0] dark:bg-[#311A18] border border-[#EBC6BF] dark:border-[#5C2D27] text-xs text-[#9C3528] dark:text-[#F3ABA0] leading-relaxed">
                {shownError}
              </div>
            )}

            <button
              type="button"
              onClick={handleGoogleClick}
              disabled={busy}
              className="group w-full h-12 px-5 rounded-full bg-[#B43B1A] hover:bg-[#993014] dark:bg-[#F26522] dark:hover:bg-[#FF7B3D] disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 folio-press cursor-pointer shadow-xs"
            >
              <span>{busy ? 'Please wait...' : 'Continue with Google'}</span>
              {!busy && (
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
              )}
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E5DDD5] dark:bg-[#2B2825]" />
              <span className="text-xs text-[#786D65] dark:text-[#968B83]">or with email</span>
              <div className="h-px flex-1 bg-[#E5DDD5] dark:bg-[#2B2825]" />
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-name"
                    className="block text-xs font-medium text-[#4F5B53] dark:text-[#AAB8AE] mb-1.5"
                  >
                    Full name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Alex Rivera"
                    className="w-full h-11 px-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#26352D] text-sm text-[#14110F] dark:text-[#F2F1EA] placeholder:text-[#7D8A81] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#FB923C]"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-email"
                  className="block text-xs font-medium text-[#4F5B53] dark:text-[#AAB8AE] mb-1.5"
                >
                  Email address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full h-11 px-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#26352D] text-sm text-[#14110F] dark:text-[#F2F1EA] placeholder:text-[#7D8A81] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#FB923C]"
                />
              </div>

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-[#4F5B53] dark:text-[#AAB8AE] mb-1.5"
                >
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                  className="w-full h-11 px-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#26352D] text-sm text-[#14110F] dark:text-[#F2F1EA] placeholder:text-[#7D8A81] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#FB923C]"
                />
              </div>

              {mode === 'signup' && (
                <div>
                  <label
                    htmlFor="auth-ref"
                    className="block text-xs font-medium text-[#4F5B53] dark:text-[#AAB8AE] mb-1.5"
                  >
                    Referral code <span className="text-[#7D8A81] font-normal">(optional)</span>
                  </label>
                  <input
                    id="auth-ref"
                    type="text"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                    placeholder="FOLIO-XXXX"
                    maxLength={20}
                    className="w-full h-11 px-4 rounded-2xl bg-[#F6F5F2] dark:bg-[#0E0E0F] border border-[#E5DDD5] dark:border-[#26352D] font-mono text-sm text-[#14110F] dark:text-[#F2F1EA] placeholder:text-[#7D8A81] focus:outline-none focus:ring-2 focus:ring-[#B43B1A] dark:focus:ring-[#FB923C]"
                  />
                  {initialReferralCode && referralCode.trim().toUpperCase() === initialReferralCode.toUpperCase() && (
                    <p className="text-[11px] text-[#B43B1A] dark:text-[#FB923C] mt-1">
                      Invite code auto-filled from your scanned QR link.
                    </p>
                  )}
                </div>
              )}

              {mode === 'signup' && (
                <div className="p-3.5 rounded-2xl bg-[#FFF1E8] dark:bg-[#2A1B14] border border-[#EED9CB] dark:border-[#3D2B22] space-y-2.5">
                  <div className="flex items-start gap-2.5">
                    <Percent className="w-4 h-4 text-[#B43B1A] dark:text-[#FB923C] mt-0.5 shrink-0" />
                    <p className="text-xs text-[#5B4F47] dark:text-[#D1C5BB] leading-relaxed">
                      <span className="font-semibold text-[#14110F] dark:text-white">
                        Terms &amp; commission notice:
                      </span>{' '}
                      New accounts start in Client mode (activate a Worker account anytime in Profile). When earning as a worker, Folio takes a flat{' '}
                      <span className="font-semibold text-[#B43B1A] dark:text-[#FB923C]">
                        {PLATFORM_COMMISSION_PERCENT}% commission
                      </span>{' '}
                      from completed jobs and bids.
                    </p>
                  </div>
                  <label className="flex items-start gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => {
                        setAcceptedTerms(e.target.checked);
                        if (e.target.checked) setLocalError(null);
                      }}
                      className="mt-0.5 w-4 h-4 rounded accent-[#B43B1A] shrink-0"
                    />
                    <span className="text-xs text-[#14110F] dark:text-[#DCE7DD] leading-snug">
                      I agree to the{' '}
                      <button
                        type="button"
                        onClick={() => setShowTermsModal(true)}
                        className="font-semibold text-[#B43B1A] dark:text-[#FB923C] underline underline-offset-2 cursor-pointer"
                      >
                        Terms &amp; Conditions and {PLATFORM_COMMISSION_PERCENT}% commission policy
                      </button>
                      .
                    </span>
                  </label>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full h-11 rounded-full bg-[#14110F] dark:bg-[#F2F1EA] text-[#F4F4EE] dark:text-[#141C17] text-sm font-semibold hover:opacity-90 disabled:opacity-60 folio-press cursor-pointer"
              >
                {busy
                  ? 'Working...'
                  : mode === 'login'
                    ? 'Log in with email'
                    : 'Create account'}
              </button>
            </form>

            <p className="mt-5 text-xs text-center text-[#6B5F57] dark:text-[#8FA094]">
              {mode === 'login' ? 'New to Folio? ' : 'Already have an account? '}
              <button
                type="button"
                onClick={() => {
                  setLocalError(null);
                  onModeChange(mode === 'login' ? 'signup' : 'login');
                }}
                className="font-semibold text-[#B43B1A] dark:text-[#FB923C] hover:underline cursor-pointer"
              >
                {mode === 'login' ? 'Sign up' : 'Log in'}
              </button>
            </p>
            <p className="mt-2.5 text-[11px] text-center text-[#7D8A81]">
              <button
                type="button"
                onClick={() => setShowTermsModal(true)}
                className="hover:underline cursor-pointer"
              >
                View Terms, Commission Policy &amp; Privacy
              </button>
            </p>
          </div>
        </section>
      </main>

      <LegalTermsModal
        open={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        initialDoc="terms"
      />
    </div>
  );
}
