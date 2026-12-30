import React, { useRef } from 'react';
import {
  Bell,
  Camera,
  ChevronRight,
  Download,
  LogOut,
  Pencil,
  ReceiptText,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { TaxConfig, UserProfile } from '../types/makan';
import { DuitNowQR } from './DuitNowQR';

interface ProfileViewProps {
  profile: UserProfile;
  defaultTax: TaxConfig;
  notificationsEnabled: boolean;
  onToggleNotifications: () => void;
  onUploadAvatar: (dataUrl: string) => void;
  onUploadQr: (dataUrl: string) => void;
  onOpenEditProfile: () => void;
  onOpenTaxSettings: () => void;
  onExportLedger: () => void;
  onOpenPrivacy: () => void;
  onOpenResetConfirm: () => void;
  onLogout: () => void;
}

function readImageAsDataUrl(file: File, onLoad: (dataUrl: string) => void) {
  const reader = new FileReader();
  reader.onload = () => {
    if (typeof reader.result === 'string') {
      onLoad(reader.result);
    }
  };
  reader.readAsDataURL(file);
}

export function ProfileView({
  profile,
  defaultTax,
  notificationsEnabled,
  onToggleNotifications,
  onUploadAvatar,
  onUploadQr,
  onOpenEditProfile,
  onOpenTaxSettings,
  onExportLedger,
  onOpenPrivacy,
  onOpenResetConfirm,
  onLogout,
}: ProfileViewProps) {
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const qrInputRef = useRef<HTMLInputElement>(null);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readImageAsDataUrl(file, onUploadAvatar);
    }
    e.target.value = '';
  };

  const handleQrChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      readImageAsDataUrl(file, onUploadQr);
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-auth-fade max-w-[900px]">
      {/* Centered / Left Header Profile Avatar */}
      <div className="flex flex-col items-center justify-center text-center pt-2 space-y-2.5">
        <div className="relative">
          <div className="w-24 h-24 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 p-1 shadow-apple-lg">
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-2xl text-ios-blue overflow-hidden">
              {profile.avatarDataUrl ? (
                <img
                  src={profile.avatarDataUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                profile.initials
              )}
            </div>
          </div>
          <input
            ref={avatarInputRef}
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => avatarInputRef.current?.click()}
            aria-label="Upload profile photo"
            className="absolute bottom-0 right-0 w-9 h-9 rounded-full bg-ios-blue text-white flex items-center justify-center border-2 border-white shadow-md spring-press"
          >
            <Camera className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h2 className="text-xl font-bold text-black tracking-tight">{profile.name}</h2>
          <p className="text-xs text-ios-secondary font-medium mt-0.5 tabular-nums">
            {profile.phone} · {profile.email}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* DuitNow Linked Account Card */}
        <div className="lg:col-span-6 bg-white rounded-[20px] p-6 shadow-apple border border-gray-100 space-y-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <div className="flex items-center gap-2">
              <span className="w-5 h-5 rounded bg-duitnow text-white font-extrabold text-[10px] flex items-center justify-center">
                D
              </span>
              <span className="text-xs font-bold text-duitnow">
                DuitNow Linked Account
              </span>
            </div>
            <span className="text-xs font-semibold text-ios-green">
              Active · Verified
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-16 h-16 rounded-xl border border-gray-200 p-1 shrink-0 bg-white shadow-xs flex items-center justify-center overflow-hidden">
              <DuitNowQR
                qrImageDataUrl={profile.qrImageDataUrl}
                size="sm"
                label="Linked DuitNow QR"
              />
            </div>
            <div className="flex-1 min-w-0">
              <h4 className="text-sm font-bold text-black truncate">
                {profile.bankAccountLabel}
              </h4>
              <p className="text-xs font-mono text-ios-secondary truncate mt-0.5 tabular-nums">
                {profile.accountNumber}
              </p>
              <p className="text-xs text-gray-500 mt-1 truncate">
                DuitNow ID: {profile.duitNowId}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 pt-1">
            <input
              ref={qrInputRef}
              type="file"
              accept="image/*"
              onChange={handleQrChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => qrInputRef.current?.click()}
              className="h-11 rounded-xl bg-gray-50 hover:bg-gray-100 text-black border border-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5 spring-press whitespace-nowrap"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Update QR</span>
            </button>
            <button
              type="button"
              onClick={onOpenEditProfile}
              className="h-11 rounded-xl bg-gray-50 hover:bg-gray-100 text-black border border-gray-200 font-semibold text-xs flex items-center justify-center gap-1.5 spring-press whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Details</span>
            </button>
          </div>
        </div>

        {/* Settings & Preferences Card */}
        <div className="lg:col-span-6 space-y-4">
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-ios-secondary px-1">
              Settings & Preferences
            </h3>
            <div className="bg-white rounded-[20px] overflow-hidden divide-y divide-gray-100 shadow-apple border border-gray-100">
              {/* Notifications toggle */}
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-blue-50 text-ios-blue flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-black truncate">
                    Notifications & Reminders
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0">
                  <input
                    type="checkbox"
                    checked={notificationsEnabled}
                    onChange={onToggleNotifications}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 rounded-full peer peer-checked:bg-ios-green transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-transform peer-checked:after:translate-x-5 peer-checked:after:border-white" />
                </label>
              </div>

              {/* Tax Rates */}
              <button
                type="button"
                onClick={onOpenTaxSettings}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-gray-50 text-left spring-press"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-amber-50 text-ios-amber flex items-center justify-center shrink-0">
                    <ReceiptText className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="text-sm font-semibold text-black block truncate">
                      Default Tax Rates
                    </span>
                    <span className="text-xs text-ios-secondary tabular-nums">
                      SST {Math.round(defaultTax.sstRate * 100)}% · Service{' '}
                      {Math.round(defaultTax.serviceRate * 100)}%
                    </span>
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-ios-secondary shrink-0" />
              </button>

              {/* Export CSV */}
              <button
                type="button"
                onClick={onExportLedger}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-gray-50 text-left spring-press"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-green-50 text-ios-green flex items-center justify-center shrink-0">
                    <Download className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-black truncate">
                    Export Dining Ledger (CSV)
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-ios-secondary shrink-0" />
              </button>

              {/* PDPA */}
              <button
                type="button"
                onClick={onOpenPrivacy}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-gray-50 text-left spring-press"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-black truncate">
                    Privacy & PDPA Consent
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-ios-secondary shrink-0" />
              </button>

              {/* Reset Data */}
              <button
                type="button"
                onClick={onOpenResetConfirm}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-red-50/50 text-left spring-press"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-9 h-9 rounded-lg bg-red-50 text-ios-red flex items-center justify-center shrink-0">
                    <Trash2 className="w-4 h-4" />
                  </div>
                  <span className="text-sm font-semibold text-ios-red truncate">
                    Reset Account & Data
                  </span>
                </div>
                <ChevronRight className="w-4 h-4 text-ios-red shrink-0" />
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full h-12 rounded-[20px] bg-white hover:bg-red-50/50 text-ios-red font-semibold text-sm flex items-center justify-center gap-2 shadow-apple border border-gray-100 spring-press"
          >
            <LogOut className="w-4 h-4" />
            <span>Log Out</span>
          </button>
        </div>
      </div>

      <p className="text-center text-xs text-ios-secondary pt-2">
        MakanSplit · Malaysian Bill Splitting & DuitNow Settlements
      </p>
    </div>
  );
}
