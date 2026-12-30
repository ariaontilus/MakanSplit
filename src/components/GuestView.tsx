import {
  BadgeCheck,
  CheckCircle2,
  Copy,
  CreditCard,
  Lock,
} from 'lucide-react';
import { ActiveBill, Friend, UserProfile } from '../types/makan';
import {
  computeFriendItems,
  computeFriendShare,
  copyTextToClipboard,
  formatRM,
} from '../utils/calculations';
import { DuitNowQR } from './DuitNowQR';

interface GuestViewProps {
  bill: ActiveBill;
  profile: UserProfile;
  friends: Friend[];
  guestFriendId: string;
  onSelectGuestFriend: (id: string) => void;
  onTogglePaid: (friendId: string) => void;
  onReturnDashboard: () => void;
  onToast: (msg: string) => void;
}

export function GuestView({
  bill,
  profile,
  friends,
  guestFriendId,
  onSelectGuestFriend,
  onTogglePaid,
  onReturnDashboard,
  onToast,
}: GuestViewProps) {
  const nonHostFriends = friends.filter((f) => !f.isHost);
  const activeGuest =
    friends.find((f) => f.id === guestFriendId) ?? nonHostFriends[0] ?? friends[0];
  const share = activeGuest ? computeFriendShare(bill, activeGuest.id) : '0.00';
  const orderedItems = activeGuest ? computeFriendItems(bill, activeGuest.id) : [];
  const isPaid = activeGuest ? bill.paidFriendIds.includes(activeGuest.id) : false;

  const taxParts: string[] = [];
  if (bill.tax.sstEnabled) taxParts.push(`${Math.round(bill.tax.sstRate * 100)}% SST`);
  if (bill.tax.serviceEnabled) {
    taxParts.push(`${Math.round(bill.tax.serviceRate * 100)}% Service Tax`);
  }

  const handleCopyDuitNowId = async () => {
    const ok = await copyTextToClipboard(profile.duitNowId);
    onToast(ok ? `Copied DuitNow ID: ${profile.duitNowId}` : profile.duitNowId);
  };

  return (
    <div className="max-w-[520px] mx-auto space-y-6 animate-auth-fade">
      {/* Simulated Share Link Bar */}
      <div className="rounded-full bg-gray-200/80 px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-ios-secondary">
        <div className="flex items-center gap-1.5 truncate">
          <Lock className="w-3.5 h-3.5 text-ios-green shrink-0" />
          <span className="font-mono text-black truncate">
            {typeof window !== 'undefined' ? window.location.host : 'makansplit.my'}/b/{bill.slug}
          </span>
        </div>
        <select
          aria-label="Preview guest recipient"
          value={activeGuest?.id ?? ''}
          onChange={(e) => onSelectGuestFriend(e.target.value)}
          className="text-xs bg-white px-2.5 py-1 rounded-full font-semibold text-black shadow-xs focus:outline-none border border-gray-200/60"
        >
          {nonHostFriends.map((f) => (
            <option key={f.id} value={f.id}>
              {f.name.split(' ')[0]}&apos;s View
            </option>
          ))}
        </select>
      </div>

      {/* Venue & Request Header */}
      <div className="text-center space-y-1.5">
        <p className="text-xs font-semibold text-ios-blue">{bill.loc}</p>
        <h2 className="text-xl font-bold text-black tracking-tight">
          {bill.place} Split
        </h2>
        <p className="text-xs text-ios-secondary">
          {profile.shortName} requested your share for {bill.dateLabel.toLowerCase()}
        </p>
      </div>

      {/* Total Payable Card */}
      <div className="ios-glass-card rounded-[20px] p-6 text-center border-2 border-ios-blue shadow-apple-lg space-y-1.5">
        <span className="text-xs font-semibold text-ios-secondary">
          {activeGuest?.name.split(' ')[0]}&apos;s Total Payable
        </span>
        <div className="text-4xl font-extrabold text-black tracking-tight py-1 tabular-nums">
          RM {share}
        </div>
        <p className="text-xs text-ios-green font-semibold flex items-center justify-center gap-1.5">
          <BadgeCheck className="w-4 h-4" />
          <span>
            {taxParts.length > 0 ? `Includes ${taxParts.join(' + ')}` : 'No tax applied'}
          </span>
        </p>
      </div>

      {/* Personal Itemized Summary */}
      {orderedItems.length > 0 && (
        <div className="bg-white rounded-[20px] border border-gray-100 shadow-apple divide-y divide-gray-100 overflow-hidden">
          {orderedItems.map((item) => (
            <div key={item.id} className="px-4 py-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-black truncate">{item.name}</p>
                {item.splitWays > 1 && (
                  <p className="text-[11px] text-ios-secondary tabular-nums">
                    Shared {item.splitWays} ways ({formatRM(item.price)})
                  </p>
                )}
              </div>
              <span className="text-xs font-bold text-black tabular-nums shrink-0">
                {formatRM(item.sharePrice)}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* DuitNow QR Card */}
      <div className="bg-white rounded-[20px] p-6 shadow-apple border border-gray-100 flex flex-col items-center text-center space-y-4">
        <div className="flex items-center justify-between w-full border-b border-gray-100 pb-3">
          <div className="flex items-center gap-1.5">
            <span className="w-5 h-5 rounded bg-duitnow text-white font-extrabold text-[11px] flex items-center justify-center">
              D
            </span>
            <span className="font-bold text-xs text-duitnow tracking-tight">DuitNow</span>
            <span className="text-[10px] font-semibold text-gray-500">QR</span>
          </div>
          <span className="text-[11px] text-ios-secondary font-medium">
            {profile.bankName} National QR
          </span>
        </div>

        <div className="p-3 bg-white border border-gray-200 rounded-2xl shadow-sm">
          <DuitNowQR
            qrImageDataUrl={profile.qrImageDataUrl}
            size="lg"
            label={`${profile.name} DuitNow QR`}
          />
        </div>

        <div className="space-y-1">
          <p className="text-sm font-bold text-black">{profile.name}</p>
          <p className="text-xs text-ios-secondary font-mono tabular-nums">
            {profile.bankName} Account · Ending {profile.accountNumber.slice(-4)}
          </p>
          <button
            type="button"
            onClick={handleCopyDuitNowId}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-ios-blue hover:underline pt-1"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Copy DuitNow ID ({profile.duitNowId})</span>
          </button>
          <p className="text-[11px] text-gray-400 pt-1">
            Accepts Touch &apos;n Go, MAE, GrabPay, Public Bank
          </p>
        </div>
      </div>

      {/* Confirmation Actions */}
      <div className="space-y-2.5 pt-1">
        <button
          type="button"
          onClick={() => activeGuest && onTogglePaid(activeGuest.id)}
          className={`w-full h-14 rounded-[20px] font-bold text-sm flex items-center justify-center gap-2 shadow-apple-lg spring-press ${
            isPaid
              ? 'bg-ios-green text-white'
              : 'bg-black hover:bg-gray-800 text-white'
          }`}
        >
          {isPaid ? (
            <>
              <CheckCircle2 className="w-5 h-5" />
              <span>Paid via DuitNow</span>
            </>
          ) : (
            <>
              <CreditCard className="w-5 h-5" />
              <span>I&apos;ve Paid via DuitNow</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onReturnDashboard}
          className="w-full h-12 rounded-[20px] bg-white border border-gray-200 hover:border-gray-300 text-black font-semibold text-xs flex items-center justify-center shadow-sm spring-press"
        >
          Return to MakanSplit Dashboard
        </button>
      </div>
    </div>
  );
}
