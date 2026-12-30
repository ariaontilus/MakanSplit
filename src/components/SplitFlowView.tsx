import {
  ArrowLeft,
  Camera,
  Check,
  Eye,
  Pencil,
  Plus,
  Share,
  UserPlus,
  Users,
} from 'lucide-react';
import { ActiveBill, BillItem, Friend } from '../types/makan';
import { computeBillTotals, computeFriendShare, formatRM } from '../utils/calculations';

interface SplitFlowViewProps {
  bill: ActiveBill;
  friends: Friend[];
  selectedFriendId: string;
  onSelectFriend: (id: string) => void;
  onBack: () => void;
  onToggleItemAssignment: (itemId: string, friendId: string) => void;
  onSplitAllEvenly: () => void;
  onToggleTax: (kind: 'sst' | 'service') => void;
  onOpenAddFriend: () => void;
  onOpenAddItem: () => void;
  onEditItem: (item: BillItem) => void;
  onOpenShareSheet: () => void;
  onOpenGuestView: () => void;
  onOpenScanBill: () => void;
  onOpenTaxSettings: () => void;
  onSaveToActivity: () => void;
}

export function SplitFlowView({
  bill,
  friends,
  selectedFriendId,
  onSelectFriend,
  onBack,
  onToggleItemAssignment,
  onSplitAllEvenly,
  onToggleTax,
  onOpenAddFriend,
  onOpenAddItem,
  onEditItem,
  onOpenShareSheet,
  onOpenGuestView,
  onOpenScanBill,
  onOpenTaxSettings,
  onSaveToActivity,
}: SplitFlowViewProps) {
  const { subtotal, sstTax, serviceTax, grandTotal, unassignedSubtotal } = computeBillTotals(bill);
  const selectedFriend = friends.find((f) => f.id === selectedFriendId) ?? friends[0];
  const selectedShare = selectedFriend ? computeFriendShare(bill, selectedFriend.id) : '0.00';

  return (
    <div className="space-y-6 animate-auth-fade">
      {/* Top Bar with Back */}
      <div className="flex items-center justify-between pb-3 border-b border-gray-200/80 gap-3">
        <button
          type="button"
          onClick={onBack}
          aria-label="Back to dashboard"
          className="w-11 h-11 rounded-full bg-white shadow-apple flex items-center justify-center text-black hover:bg-gray-50 spring-press shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div className="text-center min-w-0 flex-1">
          <h2 className="text-base font-bold text-black truncate">{bill.place}</h2>
          <p className="text-xs text-ios-secondary truncate">
            {bill.loc} · Receipt #{bill.receiptNo}
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenScanBill}
          aria-label="Scan or replace receipt"
          className="w-11 h-11 rounded-full bg-white shadow-apple flex items-center justify-center text-black hover:bg-gray-50 spring-press shrink-0"
        >
          <Camera className="w-5 h-5" />
        </button>
      </div>

      {/* Receipt Photo Preview (when scanned) */}
      {bill.receiptImageDataUrl && (
        <div className="bg-white rounded-[20px] p-3 border border-gray-100 shadow-apple flex items-center gap-3">
          <img
            src={bill.receiptImageDataUrl}
            alt="Scanned receipt"
            className="w-16 h-20 rounded-xl object-cover border border-gray-200 shrink-0"
          />
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-black">Scanned Receipt Attached</p>
            <p className="text-[11px] text-ios-secondary mt-0.5">
              Tap any item below to edit its price or tap avatars to assign dishes.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenScanBill}
            className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-black text-xs font-semibold shrink-0"
          >
            Rescan
          </button>
        </div>
      )}

      {/* Avatar Dock */}
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <span className="text-xs font-semibold text-ios-secondary">
            Tap avatar to assign items
          </span>
          <span className="text-xs text-ios-blue font-semibold truncate">
            Current: {selectedFriend?.name}
          </span>
        </div>

        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar py-2 px-1">
          {friends.map((friend) => {
            const isSelected = selectedFriendId === friend.id;
            const share = computeFriendShare(bill, friend.id);
            const isPaid = bill.paidFriendIds.includes(friend.id);
            return (
              <button
                key={friend.id}
                type="button"
                onClick={() => onSelectFriend(friend.id)}
                className={`flex-shrink-0 flex flex-col items-center transition-transform duration-150 ${
                  isSelected ? 'scale-105' : 'opacity-75 hover:opacity-100'
                }`}
              >
                <div
                  className={`relative w-14 h-14 p-0.5 rounded-full transition-all ${
                    isSelected
                      ? 'ring-2 ring-ios-blue shadow-apple-lg ring-offset-2 ring-offset-ios-bg'
                      : 'ring-1 ring-gray-200'
                  }`}
                >
                  <div
                    className={`w-full h-full rounded-full ${friend.color} flex items-center justify-center font-bold text-xs shadow-inner`}
                  >
                    {friend.initials}
                  </div>
                  {isPaid && !friend.isHost && (
                    <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-ios-green text-white flex items-center justify-center border-2 border-white">
                      <Check className="w-3 h-3" strokeWidth={3} />
                    </span>
                  )}
                </div>
                <span className="text-xs font-semibold text-black mt-1.5 truncate max-w-[68px]">
                  {friend.name.split(' ')[0]}
                </span>
                <span className="text-[11px] font-bold text-ios-green tabular-nums">
                  RM {share}
                </span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={onOpenAddFriend}
            className="flex-shrink-0 flex flex-col items-center justify-center w-14 h-14 rounded-full bg-white border border-dashed border-gray-300 text-ios-blue hover:border-ios-blue shadow-sm spring-press mb-8"
          >
            <UserPlus className="w-5 h-5" />
            <span className="text-[10px] font-semibold text-ios-secondary mt-0.5">Add</span>
          </button>
        </div>
      </div>

      {/* Responsive 2-column split on desktop */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Itemized Bill Breakdown */}
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <h3 className="text-xs font-semibold text-ios-secondary">
              Itemized Bill Breakdown · {bill.items.length} items
            </h3>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onSplitAllEvenly}
                className="text-xs font-semibold text-ios-secondary hover:text-black flex items-center gap-1 whitespace-nowrap"
              >
                <Users className="w-3.5 h-3.5" />
                Split evenly
              </button>
              <button
                type="button"
                onClick={onOpenAddItem}
                className="text-xs font-semibold text-ios-blue hover:underline flex items-center gap-1 whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Add item
              </button>
            </div>
          </div>

          {bill.items.length === 0 ? (
            <div className="ios-glass-card rounded-[20px] p-8 text-center border border-gray-100 space-y-3">
              <p className="text-sm font-semibold text-black">No items on this receipt yet</p>
              <p className="text-xs text-ios-secondary">
                Add dishes and drinks to start assigning shares to your crew.
              </p>
              <button
                type="button"
                onClick={onOpenAddItem}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-ios-blue text-white text-xs font-semibold spring-press"
              >
                <Plus className="w-4 h-4" />
                Add first item
              </button>
            </div>
          ) : (
            bill.items.map((item) => {
              const isCurrentAssigned = item.assigned.includes(selectedFriendId);
              const splitCount = item.assigned.length;
              const splitCost = splitCount > 0 ? (item.price / splitCount).toFixed(2) : item.price.toFixed(2);

              return (
                <div
                  key={item.id}
                  className={`ios-glass-card rounded-[20px] p-4 flex items-center justify-between gap-3 border transition-all ${
                    isCurrentAssigned
                      ? 'border-ios-blue/50 bg-blue-50/20'
                      : splitCount === 0
                        ? 'border-amber-200 bg-amber-50/20'
                        : 'border-gray-100'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onEditItem(item)}
                    className="flex-1 min-w-0 text-left group"
                  >
                    <div className="flex items-center gap-1.5">
                      {item.count > 1 && (
                        <span className="text-xs font-bold text-ios-secondary tabular-nums">
                          {item.count}x
                        </span>
                      )}
                      <h4 className="text-sm font-bold text-black leading-snug truncate group-hover:text-ios-blue transition-colors">
                        {item.name}
                      </h4>
                      <Pencil className="w-3 h-3 text-gray-300 group-hover:text-ios-blue shrink-0 transition-colors" />
                    </div>
                    <p className="text-xs text-ios-secondary mt-1 tabular-nums">
                      {formatRM(item.price)} ·{' '}
                      {splitCount > 0
                        ? `${splitCount} ${splitCount === 1 ? 'way' : 'ways'} (~RM ${splitCost} ea)`
                        : 'Unassigned'}
                    </p>
                  </button>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <div className="flex -space-x-1.5 overflow-hidden">
                      {item.assigned.map((aId) => {
                        const f = friends.find((x) => x.id === aId);
                        if (!f) return null;
                        return (
                          <span
                            key={aId}
                            title={f.name}
                            className={`w-6 h-6 rounded-full ${f.color} text-[9px] flex items-center justify-center font-bold border border-white shadow-sm`}
                          >
                            {f.initials}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleItemAssignment(item.id, selectedFriendId)}
                      aria-label={
                        isCurrentAssigned
                          ? `Remove ${item.name} from ${selectedFriend?.name}`
                          : `Assign ${item.name} to ${selectedFriend?.name}`
                      }
                      className={`w-10 h-10 rounded-full flex items-center justify-center transition-all spring-press ${
                        isCurrentAssigned
                          ? 'bg-ios-blue text-white shadow-sm'
                          : 'bg-gray-100 text-gray-500 hover:text-black hover:bg-gray-200'
                      }`}
                    >
                      {isCurrentAssigned ? (
                        <Check className="w-4 h-4" strokeWidth={2.5} />
                      ) : (
                        <Plus className="w-4 h-4" strokeWidth={2.2} />
                      )}
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Summary & Actions Column */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
          {/* Tax Breakdown Card */}
          <div className="ios-glass-card rounded-[20px] p-5 space-y-3 text-xs text-ios-secondary border border-gray-100 shadow-apple">
            <div className="flex justify-between items-center">
              <span>Subtotal (Food & Drinks)</span>
              <span className="text-black font-semibold tabular-nums">
                {formatRM(subtotal)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleTax('sst')}
                  className="flex items-center gap-2 hover:text-black transition-colors"
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      bill.tax.sstEnabled
                        ? 'bg-ios-blue border-ios-blue text-white'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    {bill.tax.sstEnabled && <Check className="w-3 h-3" strokeWidth={3} />}
                  </span>
                  <span>
                    SST ({Math.round(bill.tax.sstRate * 100)}%)
                    {bill.tax.sstAmountOverride !== undefined ? ' · custom' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTaxSettings}
                  aria-label="Edit SST"
                  className="text-[11px] font-semibold text-ios-blue hover:underline inline-flex items-center gap-0.5"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <span
                className={`font-semibold tabular-nums ${
                  bill.tax.sstEnabled ? 'text-black' : 'text-gray-400 line-through'
                }`}
              >
                {formatRM(bill.tax.sstEnabled ? sstTax : subtotal * bill.tax.sstRate)}
              </span>
            </div>

            <div className="flex justify-between items-center">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onToggleTax('service')}
                  className="flex items-center gap-2 hover:text-black transition-colors"
                >
                  <span
                    className={`w-4 h-4 rounded flex items-center justify-center border ${
                      bill.tax.serviceEnabled
                        ? 'bg-ios-blue border-ios-blue text-white'
                        : 'border-gray-300 bg-white'
                    }`}
                  >
                    {bill.tax.serviceEnabled && <Check className="w-3 h-3" strokeWidth={3} />}
                  </span>
                  <span>
                    Service Charge ({Math.round(bill.tax.serviceRate * 100)}%)
                    {bill.tax.serviceAmountOverride !== undefined ? ' · custom' : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onOpenTaxSettings}
                  aria-label="Edit Service Charge"
                  className="text-[11px] font-semibold text-ios-blue hover:underline inline-flex items-center gap-0.5"
                >
                  <Pencil className="w-3 h-3" />
                  <span>Edit</span>
                </button>
              </div>
              <span
                className={`font-semibold tabular-nums ${
                  bill.tax.serviceEnabled ? 'text-black' : 'text-gray-400 line-through'
                }`}
              >
                {formatRM(
                  bill.tax.serviceEnabled ? serviceTax : subtotal * bill.tax.serviceRate
                )}
              </span>
            </div>

            {unassignedSubtotal > 0.005 && (
              <div className="flex justify-between items-center text-ios-amber pt-1">
                <span>Unassigned items</span>
                <span className="font-semibold tabular-nums">
                  {formatRM(unassignedSubtotal)}
                </span>
              </div>
            )}

            {bill.rounding !== undefined && Math.abs(bill.rounding) > 0.001 && (
              <div className="flex justify-between items-center">
                <span>Rounding</span>
                <span className="text-black font-semibold tabular-nums">
                  {bill.rounding >= 0 ? '+' : ''}
                  {formatRM(bill.rounding)}
                </span>
              </div>
            )}

            <div className="flex justify-between items-center pt-3 border-t border-gray-100 text-sm font-bold text-black">
              <span>Grand Total</span>
              <span className="text-ios-green font-extrabold tabular-nums">
                {formatRM(grandTotal)}
              </span>
            </div>

            {bill.receiptTotal && Math.abs(grandTotal - bill.receiptTotal) > 0.05 && (
              <div className="mt-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-[11px] text-amber-800 space-y-0.5">
                <p className="font-bold">
                  Receipt Total Check: Printed {formatRM(bill.receiptTotal)} vs Calculated{' '}
                  {formatRM(grandTotal)}
                </p>
                <p>
                  Difference of {formatRM(Math.abs(bill.receiptTotal - grandTotal))}. Check if an
                  item price/quantity or tax % needs a quick tap-to-edit.
                </p>
              </div>
            )}
          </div>

          {/* Primary Actions */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onOpenShareSheet}
              className="w-full h-14 rounded-[20px] bg-ios-blue hover:bg-blue-600 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-apple-lg spring-press tabular-nums"
            >
              <span>Share Breakdown (RM {selectedShare})</span>
              <Share className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenGuestView}
              className="w-full h-12 rounded-[20px] bg-white border border-gray-200 hover:border-gray-300 text-black font-semibold text-xs flex items-center justify-center gap-2 shadow-sm spring-press"
            >
              <Eye className="w-4 h-4" />
              <span>Preview Guest Recipient View</span>
            </button>

            <button
              type="button"
              onClick={onSaveToActivity}
              className="w-full h-11 rounded-[20px] text-ios-blue hover:bg-blue-50/70 font-semibold text-xs flex items-center justify-center gap-1.5 spring-press"
            >
              <Check className="w-4 h-4" />
              <span>Save Snapshot to Activity</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
