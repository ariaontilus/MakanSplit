import React, { useRef, useState } from 'react';
import { ChevronRight, UserPlus, BookUser, Loader2 } from 'lucide-react';
import { ActiveBill, ActivityRecord, Friend } from '../types/makan';
import { computeFriendShare, formatRM } from '../utils/calculations';
import { formatDisplayPhone, parseVCardContacts } from '../utils/api';

interface GroupsViewProps {
  friends: Friend[];
  activeBill: ActiveBill;
  activities: ActivityRecord[];
  overallOwedToUser: number;
  onAddFriend: (name: string, phone: string) => void;
  onSelectFriend: (friend: Friend) => void;
  onSelectActivity: (activity: ActivityRecord) => void;
  onToast: (msg: string) => void;
}

export function GroupsView({
  friends,
  activeBill,
  activities,
  overallOwedToUser,
  onAddFriend,
  onSelectFriend,
  onSelectActivity,
  onToast,
}: GroupsViewProps) {
  const [inputName, setInputName] = useState('');
  const [inputPhone, setInputPhone] = useState('');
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
          if (contact.name?.[0]) setInputName(contact.name[0]);
          if (contact.tel?.[0]) setInputPhone(formatDisplayPhone(contact.tel[0]));
          onToast('Contact imported! Tap Add Friend to save.');
          return;
        }
      }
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
        setInputName(parsed[0].name);
        setInputPhone(parsed[0].phone);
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
    if (!inputName.trim()) return;
    onAddFriend(inputName.trim(), formatDisplayPhone(inputPhone.trim()));
    setInputName('');
    setInputPhone('');
  };

  return (
    <div className="space-y-6 animate-auth-fade">
      <div className="pt-1">
        <p className="text-xs font-medium text-ios-secondary">Social Circle</p>
        <h1 className="text-2xl lg:text-3xl font-bold tracking-tight text-black">
          Friends & Groups
        </h1>
      </div>

      {/* Quick Add Friend Card with Phone Contacts Import */}
      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-[20px] p-5 lg:p-6 shadow-apple border border-gray-100 space-y-3"
      >
        <div className="flex items-center justify-between">
          <input
            ref={vcfInputRef}
            type="file"
            accept=".vcf,text/vcard"
            onChange={handleVcfFile}
            className="hidden"
          />
          <label className="text-xs font-bold text-ios-secondary">
            Quick Add Friend
          </label>
          <button
            type="button"
            onClick={handleImportContact}
            disabled={importing}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-ios-blue text-xs font-bold transition-colors spring-press"
          >
            {importing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <BookUser className="w-3.5 h-3.5" />}
            <span>Import from Contacts</span>
          </button>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            placeholder="Friend's Name"
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            className="flex-1 h-12 rounded-xl bg-gray-50 border border-gray-200 px-4 text-sm font-medium text-black placeholder:text-gray-400 focus:outline-none focus:border-ios-blue focus:bg-white"
          />
          <input
            type="tel"
            placeholder="WhatsApp Phone Number"
            value={inputPhone}
            onChange={(e) => setInputPhone(e.target.value)}
            className="flex-1 h-12 rounded-xl bg-gray-50 border border-gray-200 px-4 text-sm font-medium text-black placeholder:text-gray-400 focus:outline-none focus:border-ios-blue focus:bg-white"
          />
          <button
            type="submit"
            disabled={!inputName.trim()}
            className="h-12 px-6 rounded-xl bg-ios-blue hover:bg-blue-600 disabled:opacity-40 text-white font-semibold text-xs flex items-center justify-center gap-1.5 shadow-sm spring-press shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Add Friend</span>
          </button>
        </div>
      </form>

      {/* Responsive 2-column grid for Crew and Recent Group Splits */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Makan Crew Grid */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-bold text-ios-secondary">Your Makan Crew</h2>
            <span className="text-xs text-ios-secondary tabular-nums">
              {friends.length} members
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {friends.map((friend) => {
              const currentShare = computeFriendShare(activeBill, friend.id);
              const isPaid = activeBill.paidFriendIds.includes(friend.id);
              let subtitle = `Active bill RM ${currentShare}`;
              let subtitleColor = 'text-ios-secondary';

              if (friend.isHost) {
                subtitle = `+${formatRM(overallOwedToUser)}`;
                subtitleColor = 'text-ios-green font-semibold';
              } else if (isPaid) {
                subtitle = 'Settled current bill';
                subtitleColor = 'text-ios-green';
              } else if (parseFloat(currentShare) > 0) {
                subtitle = `Owes RM ${currentShare}`;
                subtitleColor = 'text-ios-amber';
              } else {
                subtitle = 'Settled RM 0.00';
              }

              return (
                <button
                  key={friend.id}
                  type="button"
                  onClick={() => onSelectFriend(friend)}
                  className="bg-white rounded-[20px] p-4 border border-gray-100 shadow-apple flex items-center gap-3 hover:border-gray-300 text-left spring-press"
                >
                  <div
                    className={`w-11 h-11 rounded-full ${friend.color} flex items-center justify-center text-xs font-bold shadow-xs shrink-0`}
                  >
                    {friend.initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h4 className="text-sm font-bold text-black truncate">{friend.name}</h4>
                    <p className={`text-xs truncate mt-0.5 tabular-nums ${subtitleColor}`}>
                      {subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Recent Group Splits */}
        <div className="lg:col-span-5 space-y-3">
          <h2 className="text-xs font-bold text-ios-secondary px-1">
            Recent Group Splits
          </h2>
          <div className="bg-white rounded-[20px] border border-gray-100 shadow-apple divide-y divide-gray-100 overflow-hidden">
            {activities.slice(0, 4).map((act) => (
              <button
                key={act.id}
                type="button"
                onClick={() => onSelectActivity(act)}
                className="w-full p-4 flex items-center justify-between gap-3 hover:bg-gray-50 text-left spring-press"
              >
                <div className="min-w-0">
                  <h4 className="text-sm font-bold text-black leading-snug truncate">
                    {act.place}
                  </h4>
                  <p className="text-xs text-ios-secondary mt-0.5 truncate">
                    {act.people} people · {act.loc}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-black tabular-nums">
                    {formatRM(act.amount)}
                  </span>
                  <ChevronRight className="w-4 h-4 text-ios-secondary" />
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
