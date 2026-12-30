import {
  ChevronRight,
  Handshake,
  QrCode,
  Send,
  TrendingUp,
  Utensils,
} from 'lucide-react';
import { ActiveBill, ActivityRecord, Friend, UserProfile } from '../types/makan';
import { computeBillTotals, formatRM } from '../utils/calculations';

interface DashboardViewProps {
  profile: UserProfile;
  activeBill: ActiveBill;
  friends: Friend[];
  activities: ActivityRecord[];
  overallOwedToUser: number;
  onOpenProfile: () => void;
  onOpenSplitFlow: () => void;
  onOpenSettleUp: () => void;
  onOpenShareSheet: () => void;
  onOpenNewBill: () => void;
  onSelectActivity: (activity: ActivityRecord) => void;
}

export function DashboardView({
  profile,
  activeBill,
  friends,
  activities,
  overallOwedToUser,
  onOpenProfile,
  onOpenSplitFlow,
  onOpenSettleUp,
  onOpenShareSheet,
  onOpenNewBill,
  onSelectActivity,
}: DashboardViewProps) {
  const { grandTotal } = computeBillTotals(activeBill);
  const nonHostFriends = friends.filter((f) => !f.isHost);
  const paidCount = nonHostFriends.filter((f) => activeBill.paidFriendIds.includes(f.id)).length;
  const allSettled = nonHostFriends.length > 0 && paidCount === nonHostFriends.length;
  const pendingActivities = activities.filter((a) => a.status === 'Pending');

  return (
    <div className="space-y-6 animate-auth-fade">
      {/* Greeting & Avatar */}
      <div className="flex items-center justify-between pt-1">
        <div>
          <p className="text-xs font-medium text-ios-secondary">Welcome back</p>
          <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-black">
            {profile.name}
          </h1>
        </div>
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label="Open profile"
          className="w-12 h-12 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 p-0.5 shadow-sm spring-press shrink-0 lg:hidden"
        >
          <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-sm text-ios-blue overflow-hidden">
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
        </button>
      </div>

      {/* Main 2-column responsive layout on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left column: Balance + DuitNow + Primary Scan CTA */}
        <div className="lg:col-span-7 space-y-5">
          {/* Overall Net Balance Card */}
          <div className="ios-glass-card rounded-[20px] p-6 border border-gray-100/80 shadow-apple">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-ios-secondary">
                Overall Net Balance
              </span>
              <span className="text-xs font-semibold text-ios-green flex items-center gap-1 tabular-nums">
                <TrendingUp className="w-3.5 h-3.5" />
                {overallOwedToUser > 0 ? '+RM 38.20 this wk' : 'All settled'}
              </span>
            </div>

            <div className="my-5">
              <p className="text-xs text-ios-secondary font-normal">
                {overallOwedToUser > 0 ? 'Friends owe you' : 'Balance clear'}
              </p>
              <p className="text-4xl font-extrabold tracking-tight text-black mt-1 tabular-nums">
                {formatRM(overallOwedToUser)}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-4 border-t border-gray-100">
              <button
                type="button"
                onClick={onOpenSettleUp}
                className="h-12 rounded-xl bg-gray-100 hover:bg-gray-200 text-black font-semibold text-xs flex items-center justify-center gap-2 spring-press whitespace-nowrap"
              >
                <Handshake className="w-4 h-4 text-ios-green" />
                <span>Settle Up</span>
              </button>
              <button
                type="button"
                onClick={onOpenShareSheet}
                className="h-12 rounded-xl bg-ios-blue hover:bg-blue-600 text-white font-semibold text-xs flex items-center justify-center gap-2 shadow-sm spring-press whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>Remind All</span>
              </button>
            </div>
          </div>

          {/* DuitNow Linked Account Card */}
          <button
            type="button"
            onClick={onOpenProfile}
            className="w-full text-left ios-glass-card rounded-[20px] p-4 flex items-center justify-between border border-gray-100 shadow-apple hover:border-gray-300 spring-press"
          >
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 text-duitnow flex items-center justify-center font-extrabold text-xs shadow-sm shrink-0">
                QR
              </div>
              <div>
                <p className="text-sm font-semibold text-black leading-snug">
                  DuitNow Linked: {profile.bankName}
                </p>
                <p className="text-xs text-ios-secondary">
                  Auto-credit instant settlements · {profile.duitNowId}
                </p>
              </div>
            </div>
            <ChevronRight className="w-5 h-5 text-ios-secondary shrink-0" />
          </button>

          {/* Primary Large Scan Button */}
          <button
            type="button"
            onClick={onOpenNewBill}
            className="w-full h-14 rounded-[20px] bg-ios-blue hover:bg-blue-600 text-white font-semibold text-sm flex items-center justify-center gap-2.5 shadow-apple-lg spring-press"
          >
            <QrCode className="w-5 h-5" />
            <span>Scan Makan Bill</span>
          </button>
        </div>

        {/* Right column: Active Dining Trip + Pending Quick List */}
        <div className="lg:col-span-5 space-y-5">
          {/* Active Dining Trip */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-base font-bold tracking-tight text-black">
                Active Dining Trip
              </h2>
              <button
                type="button"
                onClick={onOpenSplitFlow}
                className="text-xs text-ios-blue font-semibold hover:underline"
              >
                Edit Bill
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenSplitFlow}
              className="w-full text-left ios-glass-card rounded-[20px] p-5 border border-ios-blue/30 shadow-apple hover:border-ios-blue spring-press space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-blue-50 text-ios-blue flex items-center justify-center shadow-sm shrink-0">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold text-black truncate">
                      {activeBill.place}
                    </h3>
                    <p className="text-xs text-ios-secondary mt-0.5 truncate">
                      {activeBill.loc} · {friends.length} Diners
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-sm font-bold text-black tabular-nums">
                    {formatRM(grandTotal)}
                  </p>
                  <p
                    className={`text-xs font-semibold ${
                      allSettled ? 'text-ios-green' : 'text-ios-amber'
                    }`}
                  >
                    {allSettled ? 'Settled' : 'Splitting now'}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between pt-3.5 border-t border-gray-100">
                <div className="flex -space-x-2">
                  {nonHostFriends.slice(0, 5).map((friend) => (
                    <div
                      key={friend.id}
                      title={friend.name}
                      className={`w-7 h-7 rounded-full ${friend.color} flex items-center justify-center text-[10px] font-bold border-2 border-white`}
                    >
                      {friend.initials}
                    </div>
                  ))}
                  {nonHostFriends.length > 5 && (
                    <div className="w-7 h-7 rounded-full bg-gray-200 text-gray-700 flex items-center justify-center text-[10px] font-bold border-2 border-white">
                      +{nonHostFriends.length - 5}
                    </div>
                  )}
                </div>
                <span className="text-xs font-semibold text-ios-blue flex items-center whitespace-nowrap">
                  Assign items
                  <ChevronRight className="w-4 h-4 ml-0.5" />
                </span>
              </div>
            </button>
          </div>

          {/* Pending Follow-ups (Desktop fills space naturally; compact on mobile) */}
          {pendingActivities.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-sm font-bold tracking-tight text-black">
                  Pending Collections
                </h2>
                <span className="text-xs text-ios-secondary tabular-nums">
                  {pendingActivities.length} open
                </span>
              </div>
              <div className="bg-white rounded-[20px] border border-gray-100 shadow-apple divide-y divide-gray-100 overflow-hidden">
                {pendingActivities.map((act) => (
                  <button
                    key={act.id}
                    type="button"
                    onClick={() => onSelectActivity(act)}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-50 text-left spring-press"
                  >
                    <div className="min-w-0 pr-3">
                      <p className="text-xs font-bold text-black truncate">{act.place}</p>
                      <p className="text-xs text-ios-secondary mt-0.5 truncate">
                        {act.loc} · {act.pendingCount} pending
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-xs font-bold text-ios-amber tabular-nums">
                        {formatRM(act.pendingAmount)}
                      </p>
                      <p className="text-[11px] text-ios-secondary tabular-nums">
                        of {formatRM(act.amount)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
