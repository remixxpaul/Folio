import { useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  ID_TYPE_OPTIONS,
  type CountryIdType,
  type IdVerificationRecord,
} from '../services/idVerification';
import { validateUgandaPhone } from '../utils/phoneValidation';
import type { LanguageCode } from '../services/i18n';
import { PageTutorialTip } from './PageTutorialTip';

interface IdVerificationViewProps {
  record: IdVerificationRecord;
  defaultName?: string;
  defaultPhone?: string;
  language: LanguageCode;
  showTutorial: boolean;
  onDismissTutorial: () => void;
  onSkipAllTutorials: () => void;
  onBack: () => void;
  onRequestCameraPermission: (onGranted: () => void) => void;
  onSubmit: (payload: {
    idType: CountryIdType;
    legalName: string;
    idNumber: string;
    phoneNumber: string;
    frontImageUrl: string;
  }) => void;
  onApproveDemo: () => void;
}

export function IdVerificationView({
  record,
  defaultName = '',
  defaultPhone = '',
  language,
  showTutorial,
  onDismissTutorial,
  onSkipAllTutorials,
  onBack,
  onRequestCameraPermission,
  onSubmit,
  onApproveDemo,
}: IdVerificationViewProps) {
  const [idType, setIdType] = useState<CountryIdType>(record.idType);
  const [legalName, setLegalName] = useState(record.legalName || defaultName);
  const [idNumber, setIdNumber] = useState(record.idNumber);
  const [phoneNumber, setPhoneNumber] = useState(record.phoneNumber || defaultPhone);
  const [frontImageUrl, setFrontImageUrl] = useState(record.frontImageUrl);
  const [error, setError] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const selectedType = ID_TYPE_OPTIONS.find((o) => o.id === idType) ?? ID_TYPE_OPTIONS[0];

  const handlePickFile = () => {
    onRequestCameraPermission(() => {
      fileRef.current?.click();
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please upload a clear photo (JPG or PNG) of your country ID.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setFrontImageUrl(reader.result);
        setError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (legalName.trim().length < 3) {
      setError('Enter your full legal name exactly as printed on your ID.');
      return;
    }
    if (idNumber.trim().length < 6) {
      setError('Enter a valid ID / NIN number.');
      return;
    }
    const phoneCheck = validateUgandaPhone(phoneNumber, { required: true });
    if (!phoneCheck.ok) {
      setError(phoneCheck.error || 'Enter a valid Ugandan phone number.');
      return;
    }
    if (!frontImageUrl) {
      setError('Upload a clear photo of your country ID to continue.');
      return;
    }
    setError('');
    onSubmit({
      idType,
      legalName: legalName.trim(),
      idNumber: idNumber.trim(),
      phoneNumber: phoneCheck.formatted,
      frontImageUrl,
    });
  };

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-24">
      <div className="flex items-center gap-3 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="w-9 h-9 rounded-full border border-[#E3DACF] dark:border-[#2F2A26] bg-white dark:bg-[#1B1816] flex items-center justify-center text-[#181310] dark:text-[#FAF5EF] cursor-pointer"
          aria-label="Back"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <div>
          <h1 className="font-display text-[22px] font-semibold text-[#181310] dark:text-[#FAF5EF] leading-tight">
            ID verification
          </h1>
          <p className="text-[12px] text-[#6B5F57] dark:text-[#A0948B]">
            Required for workers before bidding, claiming jobs, or receiving payouts.
          </p>
        </div>
      </div>

      <PageTutorialTip
        pageId="verification"
        visible={showTutorial}
        language={language}
        onDismiss={onDismissTutorial}
        onSkipAll={onSkipAllTutorials}
      />

      {/* Status card */}
      <div
        className={`mb-5 rounded-2xl border p-4 flex items-start gap-3 ${
          record.status === 'verified'
            ? 'border-[#B9DEC9] dark:border-[#234535] bg-[#EFF8F2] dark:bg-[#13231B]'
            : record.status === 'pending'
            ? 'border-[#EBD3A7] dark:border-[#4B381B] bg-[#FEF8EB] dark:bg-[#231B11]'
            : 'border-[#F0C8B8] dark:border-[#4A2B1F] bg-[#FDF3EE] dark:bg-[#231814]'
        }`}
      >
        {record.status === 'verified' ? (
          <ShieldCheck className="w-5 h-5 text-[#1F7A4D] dark:text-[#7CD4A6] shrink-0 mt-0.5" />
        ) : record.status === 'pending' ? (
          <Clock className="w-5 h-5 text-[#B47A16] dark:text-[#F4C467] shrink-0 mt-0.5" />
        ) : (
          <ShieldAlert className="w-5 h-5 text-[#B43B1A] dark:text-[#F97316] shrink-0 mt-0.5" />
        )}
        <div className="flex-1 min-w-0">
          <p className="text-[14px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
            {record.status === 'verified'
              ? 'Your country ID is verified'
              : record.status === 'pending'
              ? 'Verification under review'
              : 'ID not yet verified'}
          </p>
          <p className="mt-0.5 text-[12px] text-[#6B5F57] dark:text-[#B0A49B]">
            {record.status === 'verified'
              ? 'You can bid on jobs, claim instant tasks, and withdraw earnings via Mobile Money.'
              : record.status === 'pending'
              ? 'We have received your ID photo. In this demo you can approve immediately below to test worker payouts.'
              : 'Workers must upload a valid Uganda National ID, passport, or driver’s permit before working or getting paid.'}
          </p>
          {record.status === 'pending' && (
            <button
              type="button"
              onClick={onApproveDemo}
              className="mt-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#1F7A4D] hover:bg-[#17613C] text-white text-[12px] font-semibold cursor-pointer"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              Approve demo verification
            </button>
          )}
        </div>
      </div>

      {/* Form */}
      <form
        onSubmit={handleFormSubmit}
        className="rounded-3xl border border-[#E3DACF] dark:border-[#2F2A26] bg-white dark:bg-[#191614] p-5 space-y-4"
      >
        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-2">
            Document type
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {ID_TYPE_OPTIONS.map((opt) => {
              const active = idType === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setIdType(opt.id)}
                  className={`px-3 py-2.5 rounded-2xl border text-[12px] font-semibold text-left transition-all cursor-pointer ${
                    active
                      ? 'border-[#B43B1A] bg-[#FDF2EC] dark:bg-[#2B1D17] text-[#B43B1A] dark:text-[#F97316]'
                      : 'border-[#E3DACF] dark:border-[#2F2A26] text-[#5C4E45] dark:text-[#B8ACA2]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
              Full legal name
            </label>
            <input
              type="text"
              value={legalName}
              onChange={(e) => setLegalName(e.target.value)}
              placeholder="e.g. Ssemwogerere Patrick"
              className="w-full h-11 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 text-[13px] text-[#181310] dark:text-[#FAF5EF] outline-none focus:border-[#B43B1A]"
            />
          </div>
          <div>
            <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
              ID / NIN number
            </label>
            <input
              type="text"
              value={idNumber}
              onChange={(e) => setIdNumber(e.target.value)}
              placeholder={selectedType.hint}
              className="w-full h-11 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 text-[13px] text-[#181310] dark:text-[#FAF5EF] uppercase outline-none focus:border-[#B43B1A]"
            />
          </div>
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1">
            Uganda phone number (for payout match)
          </label>
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="e.g. +256 772 123 456"
            className="w-full h-11 rounded-xl border border-[#DDD2C5] dark:border-[#342E2A] bg-[#FAF7F3] dark:bg-[#12100E] px-3 text-[13px] text-[#181310] dark:text-[#FAF5EF] outline-none focus:border-[#B43B1A]"
          />
        </div>

        <div>
          <label className="block text-[12px] font-semibold text-[#4E4239] dark:text-[#C8BCB2] mb-1.5">
            Front photo of your country ID
          </label>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={handlePickFile}
            className="w-full rounded-2xl border-2 border-dashed border-[#D8CBBC] dark:border-[#3B332D] bg-[#FAF7F3] dark:bg-[#141210] p-4 flex flex-col items-center justify-center gap-2 hover:border-[#B43B1A] transition-colors cursor-pointer"
          >
            {frontImageUrl ? (
              <>
                <img
                  src={frontImageUrl}
                  alt="Uploaded country ID preview"
                  className="max-h-44 rounded-xl object-contain border border-[#E3DACF] dark:border-[#2F2A26]"
                />
                <span className="text-[12px] font-semibold text-[#B43B1A] dark:text-[#F97316] inline-flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5" />
                  Replace ID photo
                </span>
              </>
            ) : (
              <>
                <span className="w-10 h-10 rounded-full bg-[#B43B1A]/10 dark:bg-[#F97316]/15 text-[#B43B1A] dark:text-[#F97316] flex items-center justify-center">
                  <Upload className="w-5 h-5" />
                </span>
                <span className="text-[13px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
                  Take photo or upload ID image
                </span>
                <span className="text-[11px] text-[#7B6E64] dark:text-[#9A8E84]">
                  Clear daylight · all four corners visible
                </span>
              </>
            )}
          </button>
        </div>

        {error && (
          <p className="rounded-xl bg-[#FDF0EC] dark:bg-[#2C1814] border border-[#F0C2B5] dark:border-[#532B23] px-3 py-2 text-[12px] text-[#A83014] dark:text-[#F89C85]">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-2.5 pt-1">
          <button
            type="submit"
            className="flex-1 min-w-[160px] h-11 rounded-2xl bg-[#B43B1A] hover:bg-[#993014] text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer"
          >
            {record.status === 'verified' ? 'Update verification details' : 'Submit ID for verification'}
          </button>
          {record.status === 'unverified' && frontImageUrl && (
            <button
              type="button"
              onClick={() => {
                handleFormSubmit({ preventDefault: () => {} } as React.FormEvent);
              }}
              className="hidden"
            />
          )}
        </div>
      </form>
    </div>
  );
}
