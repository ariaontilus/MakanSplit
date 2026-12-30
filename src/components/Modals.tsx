import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  BookUser,
  Camera,
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ActiveBill,
  ActivityRecord,
  BillItem,
  Friend,
  ReceiptPreset,
  TaxConfig,
  UserProfile,
} from '../types/makan';
import {
  buildWhatsAppSummary,
  computeFriendShare,
  copyTextToClipboard,
  formatRM,
} from '../utils/calculations';
import {
  extractReceiptWithAI,
  formatDisplayPhone,
  normalizePhoneForWhatsApp,
  parseVCardContacts,
  prepareReceiptImage,
  validateReceiptImageFile,
} from '../utils/api';

function Sheet({
  title,
  subtitle,
  children,
  onClose,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-sm sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-[460px] max-h-[90vh] overflow-y-auto bg-white rounded-t-[28px] sm:rounded-[24px] p-6 shadow-xl space-y-4 border-t sm:border border-gray-100">
        <div className="w-10 h-1 rounded-full bg-gray-300 mx-auto -mt-2 mb-1 sm:hidden" />
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-black">{title}</h3>
            {subtitle && <p className="text-xs text-gray-500">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-gray-100 text-gray-500 hover:text-black flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function AddFriendSheet({
  onClose,
  onAddFriend,
  onToast,
}: {
  onClose: () => void;
  onAddFriend: (name: string, phone: string) => void;
  onToast: (msg: string) => void;
}) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [importing, setImporting] = useState(false);
  const vcfInputRef = useRef<HTMLInputElement>(null);

  const handleImportContact = async () => {
    try {
      setImporting(true);
      const nav = navigator as any;
      if ('contacts' in nav && nav.contacts && typeof nav.contacts.select === 'function') {
        const result = await nav.contacts.select(['name', 'tel'], { multiple: false });
        if (result && result.length > 0) {
          const contact = result[0];
          const pickedName = contact.name?.[0] || '';
          const pickedPhone = contact.tel?.[0] ? formatDisplayPhone(contact.tel[0]) : '';
          if (pickedName) setName(pickedName);
          if (pickedPhone) setPhone(pickedPhone);
          onToast('Contact imported! Tap Add Friend to save.');
          return;
        }
      }
      // Fallback: open vCard (.vcf) picker for devices without Web Contact Picker API
      onToast('Choose a contact card (.vcf) or enter details below.');
      vcfInputRef.current?.click();
    } catch {
      onToast('Contact access unavailable. Enter details manually below.');
    } finally {
      setImporting(false);
    }
  };

  const handleVcfFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const parsed = parseVCardContacts(String(reader.result || ''));
      if (parsed.length > 0) {
        setName(parsed[0].name);
        setPhone(parsed[0].phone);
        onToast(`Imported ${parsed[0].name} from contact card!`);
      } else {
        onToast('No valid contact found in file.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onAddFriend(name.trim(), formatDisplayPhone(phone.trim()));
    onClose();
  };

  return (
    <Sheet title="Add Friend to Split" subtitle="Import from contacts or add manually" onClose={onClose}>
      <div className="space-y-4">
        <input
          ref={vcfInputRef}
          type="file"
          accept=".vcf,text/vcard"
          onChange={handleVcfFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={handleImportContact}
          disabled={importing}
          className="w-full h-12 rounded-2xl bg-blue-50 hover:bg-blue-100 text-ios-blue font-bold text-xs flex items-center justify-center gap-2 border border-blue-200 spring-press"
        >
          {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <BookUser className="w-4 h-4" />}
          <span>Import from Phone Contacts</span>
        </button>

        <div className="relative flex py-1 items-center">
          <div className="flex-grow border-t border-gray-200"></div>
          <span className="flex-shrink mx-4 text-gray-400 text-[11px] uppercase tracking-wider font-semibold">or enter manually</span>
          <div className="flex-grow border-t border-gray-200"></div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Friend&apos;s Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Kenji Tan"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 px-4 text-sm text-black focus:outline-none focus:border-blue-500"
            />
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">WhatsApp Phone Number</label>
            <input
              type="tel"
              required
              placeholder="012-345 6789 or +60 12-345 6789"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 px-4 text-sm text-black focus:outline-none focus:border-blue-500"
            />
          </div>
          <div className="grid grid-cols-2 gap-3 pt-2">
            <button type="button" onClick={onClose} className="h-12 rounded-xl bg-gray-100 text-black font-semibold text-xs">
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim() || !phone.trim()}
              className="h-12 rounded-xl bg-blue-600 disabled:opacity-40 text-white font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <span>Add Friend</span>
              <Check className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </Sheet>
  );
}

export function ShareSheet({
  bill,
  friends,
  profile,
  onClose,
  onOpenGuestForFriend,
  onToast,
}: {
  bill: ActiveBill;
  friends: Friend[];
  profile: UserProfile;
  onClose: () => void;
  onOpenGuestForFriend: (friendId: string) => void;
  onToast: (msg: string) => void;
}) {
  const nonHostFriends = friends.filter((f) => !f.isHost);

  const buildMsg = (friend: Friend) =>
    buildWhatsAppSummary(
      bill,
      friend,
      profile.shortName || profile.name || 'Host',
      profile.duitNowId,
      profile.bankName,
      profile.accountNumber
    );

  const handleWhatsApp = (friend: Friend) => {
    const phoneClean = normalizePhoneForWhatsApp(friend.phone || '');
    if (!phoneClean) {
      onToast(`Please add a WhatsApp phone number for ${friend.name}`);
      return;
    }
    const msg = buildMsg(friend);
    const url = `https://wa.me/${phoneClean}?text=${encodeURIComponent(msg)}`;
    window.open(url, '_blank', 'noopener,noreferrer');
    onOpenGuestForFriend(friend.id);
    onClose();
  };

  const handleCopy = async (friend: Friend) => {
    const ok = await copyTextToClipboard(buildMsg(friend));
    onToast(ok ? `Copied ${friend.name.split(' ')[0]}'s bill breakdown!` : 'Could not copy message.');
  };

  return (
    <Sheet title="Direct WhatsApp Reminder" subtitle={bill.place} onClose={onClose}>
      <div className="space-y-4">
        {nonHostFriends.length === 0 ? (
          <div className="p-6 rounded-2xl bg-gray-50 text-center space-y-2">
            <p className="text-xs font-semibold text-black">No friends added yet</p>
            <p className="text-[11px] text-gray-500">
              Add friends from your contacts or manually so you can send them their split on WhatsApp.
            </p>
          </div>
        ) : (
          <>
            <p className="text-xs font-semibold text-gray-600">
              Tap WhatsApp to send itemized bill, DuitNow ID &amp; bank details:
            </p>
            <div className="space-y-2 max-h-72 overflow-y-auto">
              {nonHostFriends.map((f) => {
                const share = computeFriendShare(bill, f.id);
                return (
                  <div key={f.id} className="p-3.5 rounded-2xl border border-gray-100 bg-white flex items-center justify-between gap-2.5 shadow-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`w-10 h-10 rounded-full ${f.color} flex items-center justify-center font-bold text-xs shrink-0`}>
                        {f.initials}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-black truncate">{f.name}</p>
                        <p className="text-[11px] text-gray-500 truncate tabular-nums">
                          RM {share} · {f.phone || 'No phone'}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleCopy(f)}
                        aria-label={`Copy message for ${f.name}`}
                        className="w-9 h-9 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 flex items-center justify-center"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleWhatsApp(f)}
                        disabled={!f.phone}
                        className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-30 text-white text-xs font-bold flex items-center gap-1.5 shadow-sm"
                      >
                        <span>WhatsApp</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </Sheet>
  );
}

export function ScanBillSheet({
  currentTax,
  onCreateBill,
  onClose,
}: {
  currentTax: TaxConfig;
  onCreateBill: (data: {
    place: string;
    loc: string;
    receiptNo: string;
    preset?: ReceiptPreset;
    items?: Omit<BillItem, 'assigned'>[];
    rounding?: number;
    receiptTotal?: number;
    receiptImageDataUrl?: string;
    tax: TaxConfig;
  }) => void;
  onClose: () => void;
}) {
  const [analyzing, setAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [place, setPlace] = useState('');
  const [loc, setLoc] = useState('');

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setScanError(null);
    const validationError = validateReceiptImageFile(file);
    if (validationError) {
      setScanError(validationError);
      return;
    }

    setAnalyzing(true);
    let preparedBase64 = '';
    try {
      preparedBase64 = await prepareReceiptImage(file);
      setPreviewUrl(preparedBase64);

      const extracted = await extractReceiptWithAI(preparedBase64);

      onCreateBill({
        place: extracted.place || 'Scanned Restaurant',
        loc: extracted.loc || 'Malaysia',
        receiptNo:
          extracted.receiptNo || `REC-${Math.floor(1000 + Math.random() * 9000)}`,
        items: extracted.items,
        rounding: extracted.rounding,
        receiptTotal: extracted.receiptTotal,
        receiptImageDataUrl: preparedBase64,
        tax: extracted.tax || currentTax,
      });
      onClose();
    } catch (err: any) {
      setScanError(
        err?.message || 'Blurry receipt — could not extract items. Try again or enter manually.'
      );
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Sheet title="Scan Receipt with AI" subtitle="Auto-extracts items, SST & service charge" onClose={onClose}>
      <div className="space-y-4">
        {scanError && (
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-xs text-red-700">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="leading-snug">{scanError}</span>
          </div>
        )}

        {analyzing ? (
          <div className="relative overflow-hidden border border-blue-200 rounded-2xl p-6 flex flex-col items-center justify-center gap-3 bg-blue-50/60">
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Receipt preview"
                className="w-24 h-28 object-cover rounded-xl border border-white shadow-sm opacity-75"
              />
            )}
            <div className="flex items-center gap-2 text-ios-blue">
              <Loader2 className="w-5 h-5 animate-spin" />
              <Sparkles className="w-4 h-4 animate-pulse" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-xs font-bold text-black">Extracting items &amp; SST...</p>
              <p className="text-[11px] text-ios-secondary">
                Gemini Vision is reading dishes, prices &amp; taxes
              </p>
            </div>
            <div className="w-full space-y-2 pt-2">
              <div className="h-3 rounded-full bg-white/80 animate-pulse w-3/4 mx-auto" />
              <div className="h-3 rounded-full bg-white/80 animate-pulse w-1/2 mx-auto" />
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            <label className="border-2 border-dashed border-gray-200 hover:border-blue-500 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer bg-gray-50 spring-press text-center">
              <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <Upload className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-black">Upload Gallery / File</span>
              <span className="text-[10px] text-gray-400">JPEG / PNG · max 10MB</span>
              <input type="file" accept="image/jpeg,image/png" onChange={handleFileSelected} className="hidden" />
            </label>

            <label className="border-2 border-dashed border-gray-200 hover:border-blue-500 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 cursor-pointer bg-gray-50 spring-press text-center">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <Camera className="w-5 h-5" />
              </div>
              <span className="text-xs font-bold text-black">Take Photo Camera</span>
              <span className="text-[10px] text-gray-400">Live camera snap</span>
              <input type="file" accept="image/jpeg,image/png" capture="environment" onChange={handleFileSelected} className="hidden" />
            </label>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!place.trim()) return;
            onCreateBill({
              place: place.trim(),
              loc: loc.trim() || 'Local',
              receiptNo: `REC-${Math.floor(1000 + Math.random() * 9000)}`,
              receiptImageDataUrl: previewUrl || undefined,
              tax: currentTax,
            });
            onClose();
          }}
          className="space-y-3 pt-2 border-t border-gray-100"
        >
          <p className="text-xs font-semibold text-gray-600">Or Enter Manually</p>
          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              placeholder="Restaurant name"
              value={place}
              onChange={(e) => setPlace(e.target.value)}
              className="h-11 rounded-xl bg-gray-50 border border-gray-200 px-3 text-xs text-black"
            />
            <input
              type="text"
              placeholder="Location"
              value={loc}
              onChange={(e) => setLoc(e.target.value)}
              className="h-11 rounded-xl bg-gray-50 border border-gray-200 px-3 text-xs text-black"
            />
          </div>
          <button type="submit" disabled={!place.trim()} className="w-full h-11 rounded-xl bg-blue-600 disabled:opacity-40 text-white font-semibold text-xs">
            Create Bill
          </button>
        </form>
      </div>
    </Sheet>
  );
}

export function ItemEditorSheet({
  item,
  friends,
  defaultFriendId,
  onSave,
  onDelete,
  onClose,
}: {
  item: BillItem | null;
  friends: Friend[];
  defaultFriendId: string;
  onSave: (saved: BillItem) => void;
  onDelete: (id: string) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(item?.name ?? '');
  const [price, setPrice] = useState(item?.price ? String(item.price) : '');
  const [assigned, setAssigned] = useState<string[]>(item?.assigned ?? [defaultFriendId]);

  return (
    <Sheet title={item ? 'Edit Item' : 'Add Item'} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const p = parseFloat(price);
          if (!name.trim() || isNaN(p) || p <= 0) return;
          onSave({
            id: item?.id ?? `i_${Date.now()}`,
            name: name.trim(),
            count: 1,
            price: p,
            assigned,
          });
          onClose();
        }}
        className="space-y-4"
      >
        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Item Name</label>
          <input
            type="text"
            required
            placeholder="e.g. Nasi Lemak"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 px-4 text-sm text-black"
          />
        </div>
        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Price (RM)</label>
          <input
            type="number"
            step="0.01"
            required
            placeholder="0.00"
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            className="w-full h-12 rounded-xl bg-gray-50 border border-gray-200 px-4 text-sm text-black"
          />
        </div>
        <div className="grid grid-cols-2 gap-3 pt-2">
          {item ? (
            <button
              type="button"
              onClick={() => {
                onDelete(item.id);
                onClose();
              }}
              className="h-12 rounded-xl bg-red-50 text-red-600 font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              <Trash2 className="w-4 h-4" />
              <span>Delete</span>
            </button>
          ) : (
            <button type="button" onClick={onClose} className="h-12 rounded-xl bg-gray-100 text-black font-semibold text-xs">
              Cancel
            </button>
          )}
          <button type="submit" className="h-12 rounded-xl bg-blue-600 text-white font-semibold text-xs flex items-center justify-center gap-1.5">
            <span>Save</span>
            <Check className="w-4 h-4" />
          </button>
        </div>
      </form>
    </Sheet>
  );
}

export function SettleUpSheet({
  bill,
  friends,
  activities,
  onToggleFriendPaid,
  onSettleActivity,
  onClose,
}: {
  bill: ActiveBill;
  friends: Friend[];
  activities: ActivityRecord[];
  onToggleFriendPaid: (friendId: string) => void;
  onSettleActivity: (activityId: string) => void;
  onClose: () => void;
}) {
  const nonHost = friends.filter((f) => !f.isHost);
  return (
    <Sheet title="Settle Up" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs font-semibold text-gray-600">Pending Payments</p>
        <div className="space-y-2">
          {nonHost.map((f) => {
            const paid = bill.paidFriendIds.includes(f.id);
            const share = computeFriendShare(bill, f.id);
            return (
              <div key={f.id} className="p-3 rounded-2xl bg-gray-50 flex items-center justify-between">
                <div>
                  <p className="text-xs font-bold text-black">{f.name}</p>
                  <p className="text-[11px] text-gray-500">RM {share}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleFriendPaid(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${
                    paid ? 'bg-emerald-600 text-white' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {paid ? 'Paid' : 'Mark Paid'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </Sheet>
  );
}

export function ActivityDetailSheet({
  activity,
  onToggleSettled,
  onClose,
}: {
  activity: ActivityRecord;
  onToggleSettled: (id: string) => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={activity.place} subtitle={`${activity.loc}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="p-4 rounded-2xl bg-gray-50 flex justify-between items-center">
          <div>
            <p className="text-xs text-gray-500">Total</p>
            <p className="text-xl font-bold text-black">{formatRM(activity.amount)}</p>
          </div>
          <div>
            <p className="text-xs text-gray-500">Status</p>
            <p className={`text-sm font-bold ${activity.status === 'Settled' ? 'text-emerald-600' : 'text-amber-600'}`}>
              {activity.status}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            onToggleSettled(activity.id);
            onClose();
          }}
          className="w-full h-12 rounded-xl bg-blue-600 text-white font-semibold text-xs"
        >
          Toggle Settlement Status
        </button>
      </div>
    </Sheet>
  );
}

export function FriendDetailSheet({
  friend,
  onRemove,
  onClose,
}: {
  friend: Friend;
  bill: ActiveBill;
  profile: UserProfile;
  onTogglePaid: (friendId: string) => void;
  onPreviewGuest: (friendId: string) => void;
  onRemove: (friendId: string) => void;
  onToast: (msg: string) => void;
  onClose: () => void;
}) {
  return (
    <Sheet title={friend.name} subtitle={friend.phone || 'Diner'} onClose={onClose}>
      <div className="space-y-4">
        <div className="p-4 rounded-2xl bg-gray-50 flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full ${friend.color} flex items-center justify-center font-bold text-xs`}>
            {friend.initials}
          </div>
          <div>
            <p className="text-sm font-bold text-black">{friend.name}</p>
            <p className="text-xs text-gray-500">{friend.phone || 'No phone number'}</p>
          </div>
        </div>
        {!friend.isHost && (
          <button
            type="button"
            onClick={() => {
              onRemove(friend.id);
              onClose();
            }}
            className="w-full h-11 rounded-xl bg-red-50 text-red-600 font-semibold text-xs flex items-center justify-center gap-1.5"
          >
            <Trash2 className="w-4 h-4" />
            <span>Remove Friend</span>
          </button>
        )}
      </div>
    </Sheet>
  );
}

const MALAYSIAN_BANKS = [
  'Maybank',
  'CIMB Bank',
  'Public Bank',
  'RHB Bank',
  'Hong Leong Bank',
  'AmBank',
  'Bank Islam',
  'Touch n Go eWallet',
  'GXBank',
  'GrabPay',
  'OCBC',
  'UOB',
];

export function EditProfileSheet({
  profile,
  onSave,
  onClose,
}: {
  profile: UserProfile;
  onSave: (updates: Partial<UserProfile>) => void;
  onClose: () => void;
}) {
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone);
  const [bankName, setBankName] = useState(profile.bankName || 'Maybank');
  const [bankAccountLabel, setBankAccountLabel] = useState(profile.bankAccountLabel || 'Savings');
  const [accountNumber, setAccountNumber] = useState(profile.accountNumber);
  const [duitNowId, setDuitNowId] = useState(profile.duitNowId);

  return (
    <Sheet
      title="Edit Profile & DuitNow"
      subtitle="Shown to friends when they pay your share"
      onClose={onClose}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSave({
            name: name.trim(),
            phone: phone.trim(),
            bankName: bankName.trim() || 'Maybank',
            bankAccountLabel: bankAccountLabel.trim() || 'Savings',
            accountNumber: accountNumber.trim(),
            duitNowId: duitNowId.trim() || phone.trim() || profile.email,
          });
          onClose();
        }}
        className="space-y-3.5"
      >
        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Hasan Mohaddis"
            className="w-full h-11 rounded-xl bg-gray-50 border border-gray-200 px-3.5 text-sm text-black"
          />
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">Phone Number</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+60 12-345 6789"
            className="w-full h-11 rounded-xl bg-gray-50 border border-gray-200 px-3.5 text-sm text-black"
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Bank / eWallet</label>
            <select
              value={MALAYSIAN_BANKS.includes(bankName) ? bankName : 'Other'}
              onChange={(e) => {
                if (e.target.value !== 'Other') setBankName(e.target.value);
              }}
              className="w-full h-11 rounded-xl bg-gray-50 border border-gray-200 px-3 text-xs font-semibold text-black"
            >
              {MALAYSIAN_BANKS.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
              {!MALAYSIAN_BANKS.includes(bankName) && <option value="Other">{bankName}</option>}
            </select>
          </div>
          <div>
            <label className="text-xs font-semibold text-gray-600 block mb-1">Account Label</label>
            <input
              type="text"
              value={bankAccountLabel}
              onChange={(e) => setBankAccountLabel(e.target.value)}
              placeholder="e.g. MAE / Savings"
              className="w-full h-11 rounded-xl bg-gray-50 border border-gray-200 px-3 text-xs text-black"
            />
          </div>
        </div>

        <div>
          <label className="text-xs font-semibold text-gray-600 block mb-1">
            Bank Account Number
          </label>
          <input
            type="text"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder="e.g. 1140-1284-4821"
            className="w-full h-11 rounded-xl bg-gray-50 border border-gray-200 px-3.5 text-sm font-mono text-black"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-gray-600">DuitNow ID</label>
            {phone.trim() && (
              <button
                type="button"
                onClick={() => setDuitNowId(phone.trim())}
                className="text-[11px] font-semibold text-ios-blue hover:underline"
              >
                Use my phone number
              </button>
            )}
          </div>
          <input
            type="text"
            value={duitNowId}
            onChange={(e) => setDuitNowId(e.target.value)}
            placeholder="Phone (+60...), NRIC, or DuitNow ID"
            className="w-full h-11 rounded-xl bg-gray-50 border border-gray-200 px-3.5 text-sm text-black"
          />
          <p className="text-[11px] text-gray-400 mt-1">
            In Malaysia, your DuitNow ID is usually the mobile number or NRIC linked to your bank/eWallet. You can also upload your DuitNow QR image on your Profile card.
          </p>
        </div>

        <button type="submit" className="w-full h-12 rounded-xl bg-blue-600 text-white font-semibold text-xs">
          Save Profile &amp; DuitNow Details
        </button>
      </form>
    </Sheet>
  );
}

export function TaxSettingsSheet({
  tax,
  subtotal,
  rounding,
  onSave,
  onClose,
}: {
  tax: TaxConfig;
  subtotal?: number;
  rounding?: number;
  onSave: (tax: TaxConfig, nextRounding?: number) => void;
  onClose: () => void;
}) {
  const [sst, setSst] = useState(tax.sstEnabled);
  const [sstPct, setSstPct] = useState(String(Number((tax.sstRate * 100).toFixed(2))));
  const [sstOverride, setSstOverride] = useState(
    tax.sstAmountOverride !== undefined ? String(tax.sstAmountOverride.toFixed(2)) : ''
  );

  const [srv, setSrv] = useState(tax.serviceEnabled);
  const [srvPct, setSrvPct] = useState(String(Number((tax.serviceRate * 100).toFixed(2))));
  const [srvOverride, setSrvOverride] = useState(
    tax.serviceAmountOverride !== undefined ? String(tax.serviceAmountOverride.toFixed(2)) : ''
  );

  const [roundingInput, setRoundingInput] = useState(
    rounding !== undefined && rounding !== 0 ? String(rounding.toFixed(2)) : ''
  );

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSstRate = Math.max(0, Math.min(50, parseFloat(sstPct) || 0)) / 100;
    const parsedSrvRate = Math.max(0, Math.min(50, parseFloat(srvPct) || 0)) / 100;
    const parsedSstOverride = sstOverride.trim() !== '' ? parseFloat(sstOverride) : undefined;
    const parsedSrvOverride = srvOverride.trim() !== '' ? parseFloat(srvOverride) : undefined;
    const parsedRounding = roundingInput.trim() !== '' ? parseFloat(roundingInput) : 0;

    onSave(
      {
        sstEnabled: sst,
        sstRate: parsedSstRate,
        sstAmountOverride:
          parsedSstOverride !== undefined && Number.isFinite(parsedSstOverride) && parsedSstOverride >= 0
            ? Number(parsedSstOverride.toFixed(2))
            : undefined,
        serviceEnabled: srv,
        serviceRate: parsedSrvRate,
        serviceAmountOverride:
          parsedSrvOverride !== undefined && Number.isFinite(parsedSrvOverride) && parsedSrvOverride >= 0
            ? Number(parsedSrvOverride.toFixed(2))
            : undefined,
      },
      Number.isFinite(parsedRounding) ? Number(parsedRounding.toFixed(2)) : 0
    );
    onClose();
  };

  return (
    <Sheet
      title="Edit SST & Service Charge"
      subtitle="Adjust rate (%) or enter exact RM from receipt"
      onClose={onClose}
    >
      <form onSubmit={handleSave} className="space-y-4">
        {/* SST Card */}
        <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/70 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-black">SST</span>
            <input
              type="checkbox"
              checked={sst}
              onChange={(e) => setSst(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
          </div>
          {sst && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-gray-500 block mb-1">
                  Rate (%)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    value={sstPct}
                    onChange={(e) => {
                      setSstPct(e.target.value);
                      setSstOverride('');
                    }}
                    className="w-full h-10 rounded-xl bg-white border border-gray-200 px-3 text-xs font-semibold text-black"
                  />
                  {[6, 8].map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setSstPct(String(r));
                        setSstOverride('');
                      }}
                      className={`px-2.5 h-10 rounded-xl text-[11px] font-bold border ${
                        Number(sstPct) === r && !sstOverride
                          ? 'bg-ios-blue text-white border-ios-blue'
                          : 'bg-white text-gray-600 border-gray-200'
                      }`}
                    >
                      {r}%
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-gray-500 block mb-1">
                  Exact RM (optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={
                    subtotal !== undefined
                      ? ((subtotal * (parseFloat(sstPct) || 0)) / 100).toFixed(2)
                      : 'Auto'
                  }
                  value={sstOverride}
                  onChange={(e) => setSstOverride(e.target.value)}
                  className="w-full h-10 rounded-xl bg-white border border-gray-200 px-3 text-xs font-semibold text-black"
                />
              </div>
            </div>
          )}
        </div>

        {/* Service Charge Card */}
        <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/70 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-black">Service Charge</span>
            <input
              type="checkbox"
              checked={srv}
              onChange={(e) => setSrv(e.target.checked)}
              className="w-4 h-4 accent-blue-600"
            />
          </div>
          {srv && (
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-[11px] font-semibold text-gray-500 block mb-1">
                  Rate (%)
                </label>
                <div className="flex items-center gap-1">
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="50"
                    value={srvPct}
                    onChange={(e) => {
                      setSrvPct(e.target.value);
                      setSrvOverride('');
                    }}
                    className="w-full h-10 rounded-xl bg-white border border-gray-200 px-3 text-xs font-semibold text-black"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setSrvPct('10');
                      setSrvOverride('');
                    }}
                    className={`px-2.5 h-10 rounded-xl text-[11px] font-bold border ${
                      Number(srvPct) === 10 && !srvOverride
                        ? 'bg-ios-blue text-white border-ios-blue'
                        : 'bg-white text-gray-600 border-gray-200'
                    }`}
                  >
                    10%
                  </button>
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-gray-500 block mb-1">
                  Exact RM (optional)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder={
                    subtotal !== undefined
                      ? ((subtotal * (parseFloat(srvPct) || 0)) / 100).toFixed(2)
                      : 'Auto'
                  }
                  value={srvOverride}
                  onChange={(e) => setSrvOverride(e.target.value)}
                  className="w-full h-10 rounded-xl bg-white border border-gray-200 px-3 text-xs font-semibold text-black"
                />
              </div>
            </div>
          )}
        </div>

        {/* Rounding */}
        {rounding !== undefined && (
          <div className="p-3.5 rounded-2xl bg-gray-50 border border-gray-200/70 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-black">Rounding Adjustment (RM)</p>
              <p className="text-[11px] text-gray-500">e.g. -0.02 or 0.03</p>
            </div>
            <input
              type="number"
              step="0.01"
              placeholder="0.00"
              value={roundingInput}
              onChange={(e) => setRoundingInput(e.target.value)}
              className="w-24 h-10 rounded-xl bg-white border border-gray-200 px-3 text-xs font-semibold text-right text-black"
            />
          </div>
        )}

        <button type="submit" className="w-full h-12 rounded-xl bg-blue-600 text-white font-semibold text-xs">
          Save Tax &amp; Service Charge
        </button>
      </form>
    </Sheet>
  );
}

export function PrivacySheet({ onClose }: { onClose: () => void }) {
  return (
    <Sheet title="Privacy & Security" onClose={onClose}>
      <div className="space-y-3 text-xs text-gray-600">
        <p>🔒 End-to-end encrypted user session.</p>
        <p>🛡️ Supabase RLS policies enforced.</p>
        <button type="button" onClick={onClose} className="w-full h-11 bg-gray-100 text-black font-semibold rounded-xl">
          Close
        </button>
      </div>
    </Sheet>
  );
}

export function ConfirmResetSheet({
  onConfirm,
  onClose,
}: {
  onConfirm: () => void;
  onClose: () => void;
}) {
  return (
    <Sheet title="Reset App" onClose={onClose}>
      <div className="space-y-4">
        <p className="text-xs text-gray-600">Clear all data and return to fresh sign in.</p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={onClose} className="h-11 bg-gray-100 text-black font-semibold rounded-xl text-xs">
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className="h-11 bg-red-600 text-white font-semibold rounded-xl text-xs"
          >
            Reset
          </button>
        </div>
      </div>
    </Sheet>
  );
}
