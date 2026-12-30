import { ActiveBill, ActivityRecord, Friend, ReceiptPreset, UserProfile } from '../types/makan';

export function formatRM(value: number): string {
  return `RM ${value.toFixed(2)}`;
}

export function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) return 'FR';
  return (
    cleaned
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .join('')
      .substring(0, 2)
      .toUpperCase() || 'FR'
  );
}

export interface BillTotals {
  subtotal: number;
  sstTax: number;
  serviceTax: number;
  grandTotal: number;
  unassignedSubtotal: number;
}

export function computeBillTotals(bill: ActiveBill): BillTotals {
  const subtotal = bill.items.reduce((acc, item) => acc + item.price, 0);
  const unassignedSubtotal = bill.items
    .filter((item) => item.assigned.length === 0)
    .reduce((acc, item) => acc + item.price, 0);

  const sstTax = Number(
    (bill.tax.sstEnabled
      ? bill.tax.sstAmountOverride !== undefined
        ? bill.tax.sstAmountOverride
        : subtotal * bill.tax.sstRate
      : 0
    ).toFixed(2)
  );
  const serviceTax = Number(
    (bill.tax.serviceEnabled
      ? bill.tax.serviceAmountOverride !== undefined
        ? bill.tax.serviceAmountOverride
        : subtotal * bill.tax.serviceRate
      : 0
    ).toFixed(2)
  );
  const rounding = Number((bill.rounding ?? 0).toFixed(2));
  const grandTotal = Number((subtotal + sstTax + serviceTax + rounding).toFixed(2));

  return { subtotal, sstTax, serviceTax, grandTotal, unassignedSubtotal };
}

export function computeFriendShareNumber(bill: ActiveBill, friendId: string): number {
  const { subtotal, sstTax, serviceTax } = computeBillTotals(bill);
  if (subtotal <= 0) return 0;

  let personalSubtotal = 0;
  for (const item of bill.items) {
    if (item.assigned.includes(friendId) && item.assigned.length > 0) {
      personalSubtotal += item.price / item.assigned.length;
    }
  }

  const taxRatio = personalSubtotal > 0 ? personalSubtotal / subtotal : 0;
  const personalTax = (sstTax + serviceTax) * taxRatio;
  return Number((personalSubtotal + personalTax).toFixed(2));
}

export function computeFriendShare(bill: ActiveBill, friendId: string): string {
  return computeFriendShareNumber(bill, friendId).toFixed(2);
}

export function computeFriendItems(bill: ActiveBill, friendId: string) {
  return bill.items
    .filter((item) => item.assigned.includes(friendId))
    .map((item) => ({
      ...item,
      splitWays: item.assigned.length || 1,
      sharePrice: item.price / (item.assigned.length || 1),
    }));
}

export function computeActiveBillUnpaidTotal(bill: ActiveBill, friends: Friend[]): number {
  return friends
    .filter((f) => !f.isHost && !bill.paidFriendIds.includes(f.id))
    .reduce((sum, f) => sum + computeFriendShareNumber(bill, f.id), 0);
}

export interface SharedGuestPayload {
  p: string; // place
  l: string; // loc
  r: string; // receiptNo
  d: string; // dateLabel
  f: string; // friend name
  i: { n: string; w: number; s: number; p: number }[]; // items: name, splitWays, sharePrice, fullPrice
  sst?: number; // sst rate if enabled
  srv?: number; // service rate if enabled
  t: string; // total payable string
  h: string; // host name
  dn: string; // duitNowId
  bn?: string; // bankName
  ac?: string; // accountNumber
}

export function encodeSharedGuestLink(payload: SharedGuestPayload): string {
  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64url = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const origin =
    typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://makansplit.my';
  return `${origin}/#guest=${base64url}`;
}

export function decodeSharedGuestLink(hash: string): SharedGuestPayload | null {
  try {
    const match = hash.match(/guest=([A-Za-z0-9\-_]+)/);
    if (!match) return null;
    const base64 = match[1].replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64 + '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as SharedGuestPayload;
    if (!parsed || typeof parsed.p !== 'string' || !Array.isArray(parsed.i)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function buildWhatsAppSummary(
  bill: ActiveBill,
  friend: Friend,
  hostName: string,
  duitNowId: string,
  bankName?: string,
  accountNumber?: string
): string {
  const share = computeFriendShare(bill, friend.id);
  const friendItems = computeFriendItems(bill, friend.id);
  const itemLines = friendItems.map(
    (item) =>
      `• ${item.name}${item.splitWays > 1 ? ` (÷${item.splitWays})` : ''}: RM ${item.sharePrice.toFixed(2)}`
  );
  const taxNoteParts: string[] = [];
  if (bill.tax.sstEnabled) taxNoteParts.push(`${Math.round(bill.tax.sstRate * 100)}% SST`);
  if (bill.tax.serviceEnabled) {
    taxNoteParts.push(`${Math.round(bill.tax.serviceRate * 100)}% Service Charge`);
  }

  const bankLine =
    bankName && accountNumber
      ? `Bank Transfer: ${bankName} · ${accountNumber}`
      : bankName
        ? `Bank: ${bankName}`
        : '';

  const shareUrl = encodeSharedGuestLink({
    p: bill.place,
    l: bill.loc,
    r: bill.receiptNo,
    d: bill.dateLabel,
    f: friend.name,
    i: friendItems.map((it) => ({
      n: it.name,
      w: it.splitWays,
      s: Number(it.sharePrice.toFixed(2)),
      p: Number(it.price.toFixed(2)),
    })),
    sst: bill.tax.sstEnabled ? bill.tax.sstRate : undefined,
    srv: bill.tax.serviceEnabled ? bill.tax.serviceRate : undefined,
    t: share,
    h: hostName || 'Host',
    dn: duitNowId,
    bn: bankName,
    ac: accountNumber,
  });

  return [
    `Hi ${friend.name.split(' ')[0]}! Here's your MakanSplit breakdown for ${bill.place} (${bill.loc}):`,
    '',
    ...itemLines,
    taxNoteParts.length ? `Includes ${taxNoteParts.join(' + ')}` : '',
    '',
    `Total Payable: RM ${share}`,
    `Pay ${hostName || 'Host'} via DuitNow: ${duitNowId}`,
    bankLine,
    `View Bill: ${shareUrl}`,
  ]
    .filter((line) => line !== '' && line !== undefined)
    .join('\n')
    .replace(/\n{3,}/g, '\n\n');
}

export function copyTextToClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard && window.isSecureContext) {
    return navigator.clipboard
      .writeText(text)
      .then(() => true)
      .catch(() => fallbackCopy(text));
  }
  return Promise.resolve(fallbackCopy(text));
}

function fallbackCopy(text: string): boolean {
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.left = '-9999px';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function exportActivitiesToCsv(activities: ActivityRecord[]): void {
  const headers = ['Place', 'Location', 'Date', 'People', 'Amount (RM)', 'Pending (RM)', 'Status'];
  const rows = activities.map((act) => [
    `"${act.place.replace(/"/g, '""')}"`,
    `"${act.loc.replace(/"/g, '""')}"`,
    `"${act.date.replace(/"/g, '""')}"`,
    String(act.people),
    act.amount.toFixed(2),
    act.pendingAmount.toFixed(2),
    act.status,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', 'makansplit-dining-ledger.csv');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
