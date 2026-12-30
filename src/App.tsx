import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  History,
  ReceiptText,
  User,
  Users,
} from 'lucide-react';
import {
  ActiveBill,
  ActivityRecord,
  AuthMode,
  BillItem,
  Friend,
  NavTab,
  ReceiptPreset,
  SplitSubView,
  TaxConfig,
  UserProfile,
} from './types/makan';
import {
  AVATAR_COLORS,
  INITIAL_ACTIVE_BILL,
  INITIAL_ACTIVITIES,
  INITIAL_FRIENDS,
  INITIAL_PROFILE,
} from './data/seed';
import {
  computeBillTotals,
  decodeSharedGuestLink,
  exportActivitiesToCsv,
  formatRM,
  getInitials,
} from './utils/calculations';
import {
  fetchUserDataFromDb,
  supabase,
  syncBillToDb,
  syncFriendToDb,
  syncProfileToDb,
} from './utils/api';
import { AuthView } from './components/AuthView';
import { DashboardView } from './components/DashboardView';
import { SplitFlowView } from './components/SplitFlowView';
import { GuestView } from './components/GuestView';
import { ActivityView } from './components/ActivityView';
import { GroupsView } from './components/GroupsView';
import { ProfileView } from './components/ProfileView';
import {
  ActivityDetailSheet,
  AddFriendSheet,
  ConfirmResetSheet,
  EditProfileSheet,
  FriendDetailSheet,
  ItemEditorSheet,
  PrivacySheet,
  ScanBillSheet,
  SettleUpSheet,
  ShareSheet,
  TaxSettingsSheet,
} from './components/Modals';

const STORAGE_KEY = 'makansplit_state_v3';

interface PersistedState {
  isAuthenticated: boolean;
  profile: UserProfile;
  friends: Friend[];
  activeBill: ActiveBill;
  activities: ActivityRecord[];
  notificationsEnabled: boolean;
}

function loadInitialState(): PersistedState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedState>;
      if (parsed.profile && parsed.friends && parsed.activeBill && parsed.activities) {
        return {
          isAuthenticated: parsed.isAuthenticated ?? false,
          profile: parsed.profile,
          friends: parsed.friends,
          activeBill: parsed.activeBill,
          activities: parsed.activities,
          notificationsEnabled: parsed.notificationsEnabled ?? true,
        };
      }
    }
  } catch {
    // fallback
  }
  return {
    isAuthenticated: false,
    profile: {
      name: '',
      shortName: '',
      initials: 'US',
      email: '',
      phone: '',
      bankName: 'Maybank',
      bankAccountLabel: 'Savings',
      accountNumber: '1140-1284-4821',
      duitNowId: 'user@mbb',
    },
    friends: [
      {
        id: 'raj',
        name: 'You',
        initials: 'ME',
        color: 'bg-blue-600 text-white',
        phone: '',
        isHost: true,
      },
    ],
    activeBill: {
      id: 'bill_new',
      slug: 'new-bill',
      place: 'New Restaurant',
      loc: 'Location',
      receiptNo: 'REC-001',
      dateLabel: 'Today · Dining',
      tax: { sstEnabled: true, sstRate: 0.06, serviceEnabled: true, serviceRate: 0.1 },
      paidFriendIds: [],
      items: [],
    },
    activities: [],
    notificationsEnabled: true,
  };
}

const NAV_ITEMS: { id: NavTab; label: string; icon: typeof ReceiptText }[] = [
  { id: 'split', label: 'Split', icon: ReceiptText },
  { id: 'activity', label: 'Activity', icon: History },
  { id: 'groups', label: 'Groups', icon: Users },
  { id: 'profile', label: 'Profile', icon: User },
];

export default function App() {
  const initial = useMemo(() => loadInitialState(), []);
  const [sharedGuestData, setSharedGuestData] = useState(() =>
    typeof window !== 'undefined' ? decodeSharedGuestLink(window.location.hash) : null
  );
  const [sharedGuestPaid, setSharedGuestPaid] = useState(false);

  useEffect(() => {
    const onHashChange = () => {
      setSharedGuestData(decodeSharedGuestLink(window.location.hash));
      setSharedGuestPaid(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Restore Supabase session on page refresh so DB sync keeps working
  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(async ({ data }) => {
      const uid = data.session?.user?.id;
      if (!active || !uid) return;
      setUserId(uid);
      const loaded = await fetchUserDataFromDb(uid);
      if (!active) return;
      if (loaded.profile) {
        setProfile((prev) => ({
          ...prev,
          ...loaded.profile,
          shortName: loaded.profile?.name ? loaded.profile.name.split(' ')[0] : prev.shortName,
          initials: loaded.profile?.name ? getInitials(loaded.profile.name) : prev.initials,
        }));
      }
      if (loaded.friends && loaded.friends.length > 0) {
        setFriends(loaded.friends);
      }
    });

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      setUserId(session?.user?.id ?? null);
    });

    return () => {
      active = false;
      authSub.subscription.unsubscribe();
    };
  }, []);

  const [isAuthenticated, setIsAuthenticated] = useState(initial.isAuthenticated);
  const [userId, setUserId] = useState<string | null>(null);
  const [authInitialMode, setAuthInitialMode] = useState<AuthMode>('signin');
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [friends, setFriends] = useState<Friend[]>(initial.friends);
  const [activeBill, setActiveBill] = useState<ActiveBill>(initial.activeBill);
  const [activities, setActivities] = useState<ActivityRecord[]>(initial.activities);
  const [notificationsEnabled, setNotificationsEnabled] = useState(
    initial.notificationsEnabled
  );

  const [activeNavTab, setActiveNavTab] = useState<NavTab>('split');
  const [splitSubView, setSplitSubView] = useState<SplitSubView>('dashboard');
  const [selectedFriendId, setSelectedFriendId] = useState<string>('raj');
  const [guestFriendId, setGuestFriendId] = useState<string>('raj');

  // Modals
  const [isAddFriendOpen, setIsAddFriendOpen] = useState(false);
  const [isShareSheetOpen, setIsShareSheetOpen] = useState(false);
  const [isSettleUpOpen, setIsSettleUpOpen] = useState(false);
  const [isScanBillOpen, setIsScanBillOpen] = useState(false);
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [isTaxSettingsOpen, setIsTaxSettingsOpen] = useState(false);
  const [isPrivacyOpen, setIsPrivacyOpen] = useState(false);
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<BillItem | null | undefined>(undefined);
  const [selectedActivity, setSelectedActivity] = useState<ActivityRecord | null>(null);
  const [selectedGroupFriend, setSelectedGroupFriend] = useState<Friend | null>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, 2600);
  };

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  useEffect(() => {
    try {
      const payload: PersistedState = {
        isAuthenticated,
        profile,
        friends,
        activeBill,
        activities,
        notificationsEnabled,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore
    }
  }, [isAuthenticated, profile, friends, activeBill, activities, notificationsEnabled]);

  const overallOwedToUser = useMemo(() => {
    return activities.reduce((sum, a) => sum + a.pendingAmount, 0);
  }, [activities]);

  const handleAuthenticate = async ({
    mode,
    userId: authUserId,
    email,
    name,
    phone,
  }: {
    mode: AuthMode;
    userId?: string;
    email: string;
    name?: string;
    phone?: string;
  }) => {
    const resolvedUserId = authUserId || null;
    setUserId(resolvedUserId);

    let dbProfile: Partial<UserProfile> | undefined;
    let dbFriends: Friend[] | undefined;

    if (resolvedUserId) {
      const loaded = await fetchUserDataFromDb(resolvedUserId);
      dbProfile = loaded.profile;
      dbFriends = loaded.friends;
    }

    const nextName = dbProfile?.name || name || email.split('@')[0];
    const nextShort = nextName.split(' ')[0];
    const nextInitials = getInitials(nextName);
    const nextPhone = dbProfile?.phone || phone || '';

    setProfile((prev) => ({
      ...prev,
      ...dbProfile,
      name: nextName,
      shortName: nextShort,
      initials: nextInitials,
      email,
      phone: nextPhone || prev.phone,
      duitNowId: dbProfile?.duitNowId || email,
    }));

    if (dbFriends && dbFriends.length > 0) {
      setFriends(dbFriends);
      const host = dbFriends.find((f) => f.isHost) ?? dbFriends[0];
      setSelectedFriendId(host.id);
    } else {
      setFriends((prev) =>
        prev.map((f) =>
          f.isHost ? { ...f, name: `You (${nextShort})`, phone: nextPhone || f.phone } : f
        )
      );
    }

    setIsAuthenticated(true);
    setActiveNavTab('split');
    setSplitSubView('dashboard');
    triggerToast(mode === 'signin' ? `Welcome back, ${nextShort}!` : 'Account created!');
  };

  const handleAddFriend = (rawName: string, phone: string = '') => {
    const cleanName = rawName.trim();
    if (!cleanName) return;
    const newFriend: Friend = {
      id: `f_${Date.now()}`,
      name: cleanName,
      phone: phone.trim(),
      initials: getInitials(cleanName),
      color: AVATAR_COLORS[friends.length % AVATAR_COLORS.length],
    };
    setFriends((prev) => [...prev, newFriend]);
    setSelectedFriendId(newFriend.id);
    if (userId) {
      syncFriendToDb(userId, newFriend);
    }
    triggerToast(`Added ${cleanName}${phone ? ` (${phone})` : ''}`);
  };

  const handleRemoveFriend = (friendId: string) => {
    const target = friends.find((f) => f.id === friendId);
    if (!target || target.isHost) return;
    setFriends((prev) => prev.filter((f) => f.id !== friendId));
    setActiveBill((prev) => ({
      ...prev,
      paidFriendIds: prev.paidFriendIds.filter((id) => id !== friendId),
      items: prev.items.map((item) => ({
        ...item,
        assigned: item.assigned.filter((id) => id !== friendId),
      })),
    }));
    triggerToast(`Removed ${target.name}`);
  };

  const handleToggleItemAssignment = (itemId: string, friendId: string) => {
    setActiveBill((prev) => ({
      ...prev,
      items: prev.items.map((item) => {
        if (item.id !== itemId) return item;
        const exists = item.assigned.includes(friendId);
        return {
          ...item,
          assigned: exists
            ? item.assigned.filter((id) => id !== friendId)
            : [...item.assigned, friendId],
        };
      }),
    }));
  };

  const handleSplitAllEvenly = () => {
    const allIds = friends.map((f) => f.id);
    setActiveBill((prev) => ({
      ...prev,
      items: prev.items.map((item) => ({ ...item, assigned: allIds })),
    }));
    triggerToast('Split all items evenly across crew');
  };

  const handleSaveItem = (saved: BillItem) => {
    setActiveBill((prev) => {
      const exists = prev.items.some((i) => i.id === saved.id);
      return {
        ...prev,
        items: exists
          ? prev.items.map((i) => (i.id === saved.id ? saved : i))
          : [...prev.items, saved],
      };
    });
    triggerToast(activeBill.items.some((i) => i.id === saved.id) ? `Updated ${saved.name}` : `Added ${saved.name}`);
  };

  const handleDeleteItem = (itemId: string) => {
    setActiveBill((prev) => ({
      ...prev,
      items: prev.items.filter((i) => i.id !== itemId),
    }));
    triggerToast('Item removed');
  };

  const handleToggleTax = (kind: 'sst' | 'service') => {
    setActiveBill((prev) => ({
      ...prev,
      tax: {
        ...prev.tax,
        sstEnabled: kind === 'sst' ? !prev.tax.sstEnabled : prev.tax.sstEnabled,
        serviceEnabled: kind === 'service' ? !prev.tax.serviceEnabled : prev.tax.serviceEnabled,
      },
    }));
  };

  const handleToggleFriendPaid = (friendId: string) => {
    const friend = friends.find((f) => f.id === friendId);
    const wasPaid = activeBill.paidFriendIds.includes(friendId);
    setActiveBill((prev) => ({
      ...prev,
      paidFriendIds: wasPaid
        ? prev.paidFriendIds.filter((id) => id !== friendId)
        : [...prev.paidFriendIds, friendId],
    }));
    triggerToast(wasPaid ? `Marked unpaid` : `Payment confirmed for ${friend?.name.split(' ')[0]}`);
  };

  const handleSaveToActivity = () => {
    const { grandTotal } = computeBillTotals(activeBill);
    const nonHost = friends.filter((f) => !f.isHost);
    const unpaidCount = nonHost.filter((f) => !activeBill.paidFriendIds.includes(f.id)).length;

    const record: ActivityRecord = {
      id: `act_${Date.now()}`,
      place: activeBill.place,
      loc: activeBill.loc,
      date: 'Today',
      people: friends.length,
      amount: grandTotal,
      pendingCount: unpaidCount,
      pendingAmount: unpaidCount > 0 ? Number(((grandTotal / friends.length) * unpaidCount).toFixed(2)) : 0,
      status: unpaidCount > 0 ? 'Pending' : 'Settled',
      participantIds: friends.map((f) => f.id),
      items: activeBill.items,
      tax: activeBill.tax,
    };

    setActivities((prev) => [record, ...prev]);
    if (userId) {
      syncBillToDb(userId, activeBill);
    }
    setActiveNavTab('activity');
    triggerToast(`Saved ${activeBill.place} (${formatRM(grandTotal)})`);
  };

  const handleToggleActivitySettled = (activityId: string) => {
    setActivities((prev) =>
      prev.map((act) => {
        if (act.id !== activityId) return act;
        const willSettle = act.status !== 'Settled';
        return {
          ...act,
          status: willSettle ? 'Settled' : 'Pending',
          pendingCount: willSettle ? 0 : Math.max(1, act.people - 1),
          pendingAmount: willSettle ? 0 : Number((act.amount / Math.max(2, act.people)).toFixed(2)),
        };
      })
    );
    triggerToast('Activity settlement status updated');
  };

  const handleCreateNewBill = ({
    place,
    loc,
    receiptNo,
    preset,
    items: scannedItems,
    rounding,
    receiptTotal,
    receiptImageDataUrl,
    tax,
  }: {
    place: string;
    loc: string;
    receiptNo: string;
    preset?: ReceiptPreset;
    items?: Omit<BillItem, 'assigned'>[];
    rounding?: number;
    receiptTotal?: number;
    receiptImageDataUrl?: string;
    tax: TaxConfig;
  }) => {
    const allIds = friends.map((f) => f.id);
    const items: BillItem[] =
      scannedItems && scannedItems.length > 0
        ? scannedItems.map((item, idx) => ({
            ...item,
            id: item.id || `scan_${idx}_${Date.now()}`,
            assigned: allIds,
          }))
        : preset
          ? preset.items.map((item) => ({
              ...item,
              id: `${preset.id}_${item.id}_${Date.now()}`,
              assigned: allIds,
            }))
          : [];

    const newBill: ActiveBill = {
      id: `bill_${Date.now()}`,
      slug: receiptNo.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      place,
      loc,
      receiptNo,
      dateLabel: 'Today · Dining',
      items,
      tax,
      rounding,
      receiptTotal,
      paidFriendIds: [],
      receiptImageDataUrl,
    };

    setActiveBill(newBill);
    if (userId) {
      syncBillToDb(userId, newBill);
    }
    setActiveNavTab('split');
    setSplitSubView('split_flow');
    if (items.length > 0) {
      triggerToast(`Detected ${items.length} item${items.length === 1 ? '' : 's'} from ${place}!`);
    } else {
      triggerToast(`Started new bill for ${place}`);
    }
  };

  const handleResetDemoData = () => {
    supabase.auth.signOut().catch(() => {});
    setUserId(null);
    window.localStorage.removeItem(STORAGE_KEY);
    setIsAuthenticated(false);
    setProfile({
      name: '',
      shortName: '',
      initials: 'US',
      email: '',
      phone: '',
      bankName: 'Maybank',
      bankAccountLabel: 'Savings',
      accountNumber: '1140-1284-4821',
      duitNowId: 'user@mbb',
    });
    setFriends([
      {
        id: 'raj',
        name: 'You',
        initials: 'ME',
        color: 'bg-blue-600 text-white',
        phone: '',
        isHost: true,
      },
    ]);
    setActiveBill({
      id: 'bill_new',
      slug: 'new-bill',
      place: 'New Restaurant',
      loc: 'Location',
      receiptNo: 'REC-001',
      dateLabel: 'Today · Dining',
      tax: { sstEnabled: true, sstRate: 0.06, serviceEnabled: true, serviceRate: 0.1 },
      paidFriendIds: [],
      items: [],
    });
    setActivities([]);
    setNotificationsEnabled(true);
    triggerToast('Logged out & cleared session');
  };

  if (sharedGuestData) {
    const guestBill: ActiveBill = {
      id: `shared_${sharedGuestData.r}`,
      slug: sharedGuestData.r.toLowerCase().replace(/[^a-z0-9-]/g, ''),
      place: sharedGuestData.p,
      loc: sharedGuestData.l,
      receiptNo: sharedGuestData.r,
      dateLabel: sharedGuestData.d || 'Dining',
      tax: {
        sstEnabled: Boolean(sharedGuestData.sst),
        sstRate: sharedGuestData.sst ?? 0.06,
        serviceEnabled: Boolean(sharedGuestData.srv),
        serviceRate: sharedGuestData.srv ?? 0.1,
      },
      paidFriendIds: sharedGuestPaid ? ['guest'] : [],
      items: sharedGuestData.i.map((it, idx) => ({
        id: `sg_${idx}`,
        name: it.n,
        count: 1,
        price: it.p,
        assigned: Array.from({ length: Math.max(1, it.w) }, (_, k) =>
          k === 0 ? 'guest' : `other_${k}`
        ),
      })),
    };
    const guestProfile: UserProfile = {
      name: sharedGuestData.h,
      shortName: sharedGuestData.h.split(' ')[0],
      initials: getInitials(sharedGuestData.h),
      email: '',
      phone: '',
      bankName: sharedGuestData.bn || 'DuitNow',
      bankAccountLabel: 'Savings',
      accountNumber: sharedGuestData.ac || '',
      duitNowId: sharedGuestData.dn,
    };
    const guestFriends: Friend[] = [
      {
        id: 'guest',
        name: sharedGuestData.f,
        initials: getInitials(sharedGuestData.f),
        color: 'bg-blue-600 text-white',
      },
    ];

    return (
      <div className="min-h-screen bg-ios-bg px-4 py-8">
        {toastMessage && (
          <div role="status" className="makan-toast-alert">
            <CheckCircle2 className="w-4 h-4 text-ios-green shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        <GuestView
          bill={guestBill}
          profile={guestProfile}
          friends={guestFriends}
          guestFriendId="guest"
          onSelectGuestFriend={() => {}}
          onTogglePaid={() => {
            setSharedGuestPaid((prev) => {
              const next = !prev;
              triggerToast(next ? 'Marked as Paid!' : 'Marked as Unpaid');
              return next;
            });
          }}
          onReturnDashboard={() => {
            window.location.hash = '';
            setSharedGuestData(null);
          }}
          onToast={triggerToast}
        />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <>
        {toastMessage && (
          <div role="status" className="makan-toast-alert">
            <CheckCircle2 className="w-4 h-4 text-ios-green shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}
        <AuthView
          initialMode={authInitialMode}
          defaultEmail={profile.email}
          onAuthenticate={handleAuthenticate}
          onToast={triggerToast}
        />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-ios-bg text-black flex flex-col lg:flex-row">
      {toastMessage && (
        <div role="status" className="makan-toast-alert">
          <CheckCircle2 className="w-4 h-4 text-ios-green shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Desktop Left Sidebar Navigation */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 lg:sticky lg:top-0 lg:h-screen bg-white border-r border-gray-200/80 px-5 py-7 justify-between">
        <div className="space-y-8">
          <button
            type="button"
            onClick={() => {
              setActiveNavTab('split');
              setSplitSubView('dashboard');
            }}
            className="flex items-center gap-3 text-left spring-press"
          >
            <div className="w-10 h-10 rounded-xl bg-ios-blue text-white flex items-center justify-center shadow-sm shrink-0">
              <ReceiptText className="w-5 h-5" strokeWidth={2} />
            </div>
            <span className="text-lg font-bold tracking-tight text-black whitespace-nowrap">
              MakanSplit
            </span>
          </button>

          <nav className="space-y-1.5" aria-label="Main navigation">
            {NAV_ITEMS.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeNavTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setActiveNavTab(tab.id);
                    if (tab.id === 'split' && splitSubView === 'guest_view') {
                      setSplitSubView('dashboard');
                    }
                  }}
                  className={`w-full h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-semibold transition-colors whitespace-nowrap ${
                    isActive
                      ? 'bg-blue-50 text-ios-blue'
                      : 'text-ios-secondary hover:bg-gray-100 hover:text-black'
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" strokeWidth={isActive ? 2.3 : 1.9} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <button
          type="button"
          onClick={() => setActiveNavTab('profile')}
          className="w-full p-3 rounded-2xl bg-gray-50 hover:bg-gray-100 border border-gray-100 flex items-center gap-3 text-left spring-press"
        >
          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-blue-500 to-indigo-600 p-0.5 shrink-0">
            <div className="w-full h-full rounded-full bg-white flex items-center justify-center font-bold text-xs text-ios-blue overflow-hidden">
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
          <div className="min-w-0">
            <p className="text-xs font-bold text-black truncate">{profile.name || 'User'}</p>
            <p className="text-[11px] text-ios-secondary truncate">
              {profile.bankName} DuitNow
            </p>
          </div>
        </button>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 w-full max-w-[1040px] mx-auto px-5 sm:px-6 lg:px-10 pt-6 lg:pt-10 pb-28 lg:pb-12">
        {activeNavTab === 'split' && (
          <>
            {splitSubView === 'dashboard' && (
              <DashboardView
                profile={profile}
                activeBill={activeBill}
                friends={friends}
                activities={activities}
                overallOwedToUser={overallOwedToUser}
                onOpenProfile={() => setActiveNavTab('profile')}
                onOpenSplitFlow={() => setSplitSubView('split_flow')}
                onOpenSettleUp={() => setIsSettleUpOpen(true)}
                onOpenShareSheet={() => setIsShareSheetOpen(true)}
                onOpenNewBill={() => setIsScanBillOpen(true)}
                onSelectActivity={(act) => setSelectedActivity(act)}
              />
            )}

            {splitSubView === 'split_flow' && (
              <SplitFlowView
                bill={activeBill}
                friends={friends}
                selectedFriendId={selectedFriendId}
                onSelectFriend={setSelectedFriendId}
                onBack={() => setSplitSubView('dashboard')}
                onToggleItemAssignment={handleToggleItemAssignment}
                onSplitAllEvenly={handleSplitAllEvenly}
                onToggleTax={handleToggleTax}
                onOpenAddFriend={() => setIsAddFriendOpen(true)}
                onOpenAddItem={() => setEditingItem(null)}
                onEditItem={(item) => setEditingItem(item)}
                onOpenShareSheet={() => setIsShareSheetOpen(true)}
                onOpenGuestView={() => {
                  const nonHost = friends.find((f) => f.id === selectedFriendId && !f.isHost)
                    ? selectedFriendId
                    : friends.find((f) => !f.isHost)?.id ?? friends[0]?.id ?? 'raj';
                  setGuestFriendId(nonHost);
                  setSplitSubView('guest_view');
                }}
                onOpenScanBill={() => setIsScanBillOpen(true)}
                onOpenTaxSettings={() => setIsTaxSettingsOpen(true)}
                onSaveToActivity={handleSaveToActivity}
              />
            )}

            {splitSubView === 'guest_view' && (
              <GuestView
                bill={activeBill}
                profile={profile}
                friends={friends}
                guestFriendId={guestFriendId}
                onSelectGuestFriend={setGuestFriendId}
                onTogglePaid={handleToggleFriendPaid}
                onReturnDashboard={() => setSplitSubView('dashboard')}
                onToast={triggerToast}
              />
            )}
          </>
        )}

        {activeNavTab === 'activity' && (
          <ActivityView
            activities={activities}
            onSelectActivity={(act) => setSelectedActivity(act)}
          />
        )}

        {activeNavTab === 'groups' && (
          <GroupsView
            friends={friends}
            activeBill={activeBill}
            activities={activities}
            overallOwedToUser={overallOwedToUser}
            onAddFriend={(name, phone) => handleAddFriend(name, phone)}
            onSelectFriend={(friend) => setSelectedGroupFriend(friend)}
            onSelectActivity={(act) => setSelectedActivity(act)}
            onToast={triggerToast}
          />
        )}

        {activeNavTab === 'profile' && (
          <ProfileView
            profile={profile}
            defaultTax={activeBill.tax}
            notificationsEnabled={notificationsEnabled}
            onToggleNotifications={() => {
              setNotificationsEnabled((prev) => {
                const next = !prev;
                triggerToast(next ? 'Notifications enabled' : 'Notifications disabled');
                return next;
              });
            }}
            onUploadAvatar={(dataUrl) => {
              setProfile((prev) => {
                const next = { ...prev, avatarDataUrl: dataUrl };
                if (userId) syncProfileToDb(userId, next);
                return next;
              });
              triggerToast('Profile photo updated');
            }}
            onUploadQr={(dataUrl) => {
              setProfile((prev) => {
                const next = { ...prev, qrImageDataUrl: dataUrl };
                if (userId) syncProfileToDb(userId, next);
                return next;
              });
              triggerToast('DuitNow QR updated');
            }}
            onOpenEditProfile={() => setIsEditProfileOpen(true)}
            onOpenTaxSettings={() => setIsTaxSettingsOpen(true)}
            onExportLedger={() => {
              exportActivitiesToCsv(activities);
              triggerToast('Exported CSV');
            }}
            onOpenPrivacy={() => setIsPrivacyOpen(true)}
            onOpenResetConfirm={() => setIsResetConfirmOpen(true)}
            onLogout={() => {
              setIsAuthenticated(false);
              setAuthInitialMode('signin');
              triggerToast('Logged out');
            }}
          />
        )}
      </main>

      {/* Mobile Translucent Glass Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 items-center px-2 pt-2 pb-safe ios-glass-nav border-t border-gray-200/70 shadow-apple-sheet"
      >
        {NAV_ITEMS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeNavTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveNavTab(tab.id);
                if (tab.id === 'split' && splitSubView === 'guest_view') {
                  setSplitSubView('dashboard');
                }
              }}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors spring-press ${
                isActive
                  ? 'text-ios-blue font-semibold'
                  : 'text-ios-secondary font-medium hover:text-black'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.4 : 1.9} />
              <span className="text-[11px]">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Interactive Modals */}
      {isAddFriendOpen && (
        <AddFriendSheet
          onClose={() => setIsAddFriendOpen(false)}
          onAddFriend={(name, phone) => handleAddFriend(name, phone)}
          onToast={triggerToast}
        />
      )}

      {isShareSheetOpen && (
        <ShareSheet
          bill={activeBill}
          friends={friends}
          profile={profile}
          onClose={() => setIsShareSheetOpen(false)}
          onOpenGuestForFriend={(friendId) => {
            setGuestFriendId(friendId);
            setActiveNavTab('split');
            setSplitSubView('guest_view');
          }}
          onToast={triggerToast}
        />
      )}

      {editingItem !== undefined && (
        <ItemEditorSheet
          item={editingItem}
          friends={friends}
          defaultFriendId={selectedFriendId}
          onSave={handleSaveItem}
          onDelete={handleDeleteItem}
          onClose={() => setEditingItem(undefined)}
        />
      )}

      {isSettleUpOpen && (
        <SettleUpSheet
          bill={activeBill}
          friends={friends}
          activities={activities}
          onToggleFriendPaid={handleToggleFriendPaid}
          onSettleActivity={(id) => {
            handleToggleActivitySettled(id);
          }}
          onClose={() => setIsSettleUpOpen(false)}
        />
      )}

      {isScanBillOpen && (
        <ScanBillSheet
          currentTax={activeBill.tax}
          onCreateBill={handleCreateNewBill}
          onClose={() => setIsScanBillOpen(false)}
        />
      )}

      {selectedActivity && (
        <ActivityDetailSheet
          activity={selectedActivity}
          onToggleSettled={handleToggleActivitySettled}
          onClose={() => setSelectedActivity(null)}
        />
      )}

      {selectedGroupFriend && (
        <FriendDetailSheet
          friend={selectedGroupFriend}
          bill={activeBill}
          profile={profile}
          onTogglePaid={handleToggleFriendPaid}
          onPreviewGuest={(friendId) => {
            setGuestFriendId(friendId);
            setActiveNavTab('split');
            setSplitSubView('guest_view');
          }}
          onRemove={handleRemoveFriend}
          onToast={triggerToast}
          onClose={() => setSelectedGroupFriend(null)}
        />
      )}

      {isEditProfileOpen && (
        <EditProfileSheet
          profile={profile}
          onSave={(updates) => {
            setProfile((prev) => {
              const nextProfile: UserProfile = {
                ...prev,
                ...updates,
                shortName: updates.name ? updates.name.split(' ')[0] : prev.shortName,
                initials: updates.name ? getInitials(updates.name) : prev.initials,
              };
              if (userId) {
                syncProfileToDb(userId, nextProfile);
              }
              return nextProfile;
            });
            triggerToast('Profile updated');
          }}
          onClose={() => setIsEditProfileOpen(false)}
        />
      )}

      {isTaxSettingsOpen && (
        <TaxSettingsSheet
          tax={activeBill.tax}
          subtotal={computeBillTotals(activeBill).subtotal}
          rounding={activeBill.rounding ?? 0}
          onSave={(nextTax, nextRounding) => {
            setActiveBill((prev) => ({
              ...prev,
              tax: nextTax,
              rounding: nextRounding ?? prev.rounding,
            }));
            triggerToast('Tax & service charge updated');
          }}
          onClose={() => setIsTaxSettingsOpen(false)}
        />
      )}

      {isPrivacyOpen && <PrivacySheet onClose={() => setIsPrivacyOpen(false)} />}

      {isResetConfirmOpen && (
        <ConfirmResetSheet
          onConfirm={handleResetDemoData}
          onClose={() => setIsResetConfirmOpen(false)}
        />
      )}
    </div>
  );
}
