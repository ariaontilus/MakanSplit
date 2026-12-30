export type NavTab = 'split' | 'activity' | 'groups' | 'profile';
export type SplitSubView = 'dashboard' | 'split_flow' | 'guest_view';
export type AuthMode = 'signin' | 'signup';
export type ActivityFilter = 'all' | 'pending' | 'settled';

export interface Friend {
  id: string;
  name: string;
  initials: string;
  color: string;
  phone?: string;
  isHost?: boolean;
}

export interface BillItem {
  id: string;
  name: string;
  count: number;
  price: number;
  assigned: string[];
}

export interface TaxConfig {
  sstEnabled: boolean;
  sstRate: number; // e.g., 0.06 for 6%
  serviceEnabled: boolean;
  serviceRate: number; // e.g., 0.10 for 10%
  sstAmountOverride?: number;
  serviceAmountOverride?: number;
}

export interface ActiveBill {
  id: string;
  slug: string;
  place: string;
  loc: string;
  receiptNo: string;
  dateLabel: string;
  items: BillItem[];
  tax: TaxConfig;
  rounding?: number;
  receiptTotal?: number;
  paidFriendIds: string[];
  receiptImageDataUrl?: string;
}

export interface ActivityRecord {
  id: string;
  place: string;
  loc: string;
  date: string;
  people: number;
  amount: number;
  pendingCount: number;
  pendingAmount: number;
  status: 'Settled' | 'Pending';
  participantIds?: string[];
  items?: BillItem[];
  tax?: TaxConfig;
}

export interface UserProfile {
  name: string;
  shortName: string;
  initials: string;
  email: string;
  phone: string;
  bankName: string;
  bankAccountLabel: string;
  accountNumber: string;
  duitNowId: string;
  avatarDataUrl?: string;
  qrImageDataUrl?: string;
}

export interface ReceiptPreset {
  id: string;
  place: string;
  loc: string;
  receiptNo: string;
  sstRate: number;
  serviceRate: number;
  items: Omit<BillItem, 'assigned'>[];
}
