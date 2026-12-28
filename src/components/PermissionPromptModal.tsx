import { Bell, Camera, MapPin, ShieldCheck, X } from 'lucide-react';
import { PERMISSION_COPY, type AppPermissionKind } from '../services/permissionsService';

interface PermissionPromptModalProps {
  permission: AppPermissionKind | null;
  onAllow: () => void;
  onDeny: () => void;
}

const ICONS = {
  location: MapPin,
  camera: Camera,
  notifications: Bell,
} as const;

export function PermissionPromptModal({
  permission,
  onAllow,
  onDeny,
}: PermissionPromptModalProps) {
  if (!permission) return null;
  const copy = PERMISSION_COPY[permission];
  const Icon = ICONS[permission];

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="w-full max-w-sm rounded-3xl border border-[#E5DACD] dark:border-[#2F2925] bg-[#FFFCFA] dark:bg-[#191614] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="w-12 h-12 rounded-2xl bg-[#B43B1A]/10 dark:bg-[#F97316]/15 text-[#B43B1A] dark:text-[#F97316] flex items-center justify-center">
            <Icon className="w-6 h-6" />
          </div>
          <button
            type="button"
            onClick={onDeny}
            aria-label="Close"
            className="p-1.5 rounded-full text-[#8B7D72] hover:bg-[#F2EAE1] dark:hover:bg-[#26211E] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <h3 className="mt-4 font-display text-[20px] font-semibold text-[#181310] dark:text-[#FAF5EF]">
          {copy.title}
        </h3>
        <p className="mt-2 text-[13px] leading-relaxed text-[#6B5F57] dark:text-[#ABA097]">
          {copy.description}
        </p>

        <div className="mt-3 flex items-start gap-2 rounded-xl bg-[#F5EFE8] dark:bg-[#221E1B] px-3 py-2 text-[11px] text-[#5F5249] dark:text-[#B9ADA2]">
          <ShieldCheck className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#2E6F52] dark:text-[#7CD4A6]" />
          <span>You can change this permission anytime in your device or browser settings.</span>
        </div>

        <div className="mt-5 flex items-center gap-2.5">
          <button
            type="button"
            onClick={onDeny}
            className="flex-1 h-11 rounded-2xl border border-[#DDD2C5] dark:border-[#342E2A] text-[13px] font-semibold text-[#5C4E45] dark:text-[#CFC4BA] hover:bg-[#F5EFE8] dark:hover:bg-[#24201D] transition-colors cursor-pointer"
          >
            Not now
          </button>
          <button
            type="button"
            onClick={onAllow}
            className="flex-1 h-11 rounded-2xl bg-[#B43B1A] hover:bg-[#993014] text-white text-[13px] font-semibold shadow-xs transition-colors cursor-pointer"
          >
            {copy.allowLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
