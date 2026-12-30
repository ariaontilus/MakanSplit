import { ActiveBill, ActivityRecord, Friend, ReceiptPreset, UserProfile } from '../types/makan';

export const AVATAR_COLORS = [
  'bg-indigo-500 text-white',
  'bg-pink-500 text-white',
  'bg-emerald-500 text-white',
  'bg-amber-500 text-white',
  'bg-purple-500 text-white',
  'bg-teal-500 text-white',
  'bg-rose-500 text-white',
  'bg-sky-500 text-white',
  'bg-orange-500 text-white',
];

export const INITIAL_PROFILE: UserProfile = {
  name: 'Rajesh Kumar',
  shortName: 'Raj',
  initials: 'RK',
  email: 'rajesh.k@mbb.my',
  phone: '+60 12-345 6789',
  bankName: 'Maybank',
  bankAccountLabel: 'Maybank Savings',
  accountNumber: '1140-1284-4821',
  duitNowId: 'rajesh.k@mbb',
};

export const INITIAL_FRIENDS: Friend[] = [
  {
    id: 'raj',
    name: 'You (Raj)',
    initials: 'ME',
    color: 'bg-blue-600 text-white',
    phone: '+60 12-345 6789',
    isHost: true,
  },
  {
    id: 'al',
    name: 'Alex Wong',
    initials: 'AW',
    color: 'bg-indigo-500 text-white',
    phone: '+60 17-228 9410',
  },
  {
    id: 'pr',
    name: 'Priya Nair',
    initials: 'PN',
    color: 'bg-pink-500 text-white',
    phone: '+60 16-409 1128',
  },
  {
    id: 'da',
    name: 'Danial H.',
    initials: 'DH',
    color: 'bg-emerald-500 text-white',
    phone: '+60 19-832 5504',
  },
  {
    id: 'we',
    name: 'Mei Wei',
    initials: 'MW',
    color: 'bg-amber-500 text-white',
    phone: '+60 11-290 6743',
  },
];

export const INITIAL_ACTIVE_BILL: ActiveBill = {
  id: 'bill_vp_9021',
  slug: 'vp-9021',
  place: 'Village Park Restaurant',
  loc: 'Damansara Uptown',
  receiptNo: 'VP-9021',
  dateLabel: 'Today · Lunch',
  tax: {
    sstEnabled: true,
    sstRate: 0.06,
    serviceEnabled: true,
    serviceRate: 0.1,
  },
  paidFriendIds: [],
  items: [
    {
      id: 'i1',
      name: 'Nasi Lemak Ayam Goreng',
      count: 2,
      price: 31.8,
      assigned: ['raj', 'pr'],
    },
    {
      id: 'i2',
      name: 'Sambal Sotong Add-on',
      count: 1,
      price: 14.5,
      assigned: ['raj', 'al', 'da'],
    },
    {
      id: 'i3',
      name: 'Teh Tarik Peng (Kurang Manis)',
      count: 3,
      price: 13.5,
      assigned: ['pr', 'da', 'we'],
    },
    {
      id: 'i4',
      name: 'Cendol Special',
      count: 1,
      price: 9.9,
      assigned: ['we'],
    },
    {
      id: 'i5',
      name: 'Kopi O Ais',
      count: 1,
      price: 4.2,
      assigned: ['al'],
    },
  ],
};

// Reconciles with the dashboard metrics:
// Total Splitted = 120.00 + 345.80 + 96.50 + 42.10 = 604.40
// Pending (Hai Di Lao, 2 pending) = 142.50 => Reimbursed = 461.90
export const INITIAL_ACTIVITIES: ActivityRecord[] = [
  {
    id: 'p1',
    place: "Madam Kwan's",
    loc: 'Pavilion KL',
    date: 'Yesterday',
    people: 3,
    amount: 120.0,
    pendingCount: 0,
    pendingAmount: 0,
    status: 'Settled',
    participantIds: ['raj', 'al', 'pr'],
  },
  {
    id: 'p2',
    place: 'Hai Di Lao',
    loc: 'The Gardens Mall',
    date: '4 days ago',
    people: 5,
    amount: 345.8,
    pendingCount: 2,
    pendingAmount: 142.5,
    status: 'Pending',
    participantIds: ['raj', 'al', 'pr', 'da', 'we'],
  },
  {
    id: 'p3',
    place: 'Village Park Restaurant',
    loc: 'Damansara Uptown',
    date: 'Last Saturday',
    people: 4,
    amount: 96.5,
    pendingCount: 0,
    pendingAmount: 0,
    status: 'Settled',
    participantIds: ['raj', 'al', 'da', 'we'],
  },
  {
    id: 'p4',
    place: 'Restoran SYAMIL',
    loc: 'SS15 Subang',
    date: '12 Oct',
    people: 3,
    amount: 42.1,
    pendingCount: 0,
    pendingAmount: 0,
    status: 'Settled',
    participantIds: ['raj', 'da', 'we'],
  },
];

export const QUICK_FRIEND_SUGGESTIONS = ['Farah L.', 'Kenji T.', 'Aiman', 'Siti N.'];

export const RECEIPT_PRESETS: ReceiptPreset[] = [
  {
    id: 'mamak',
    place: 'Pelita Nasi Kandar',
    loc: 'Jalan Ampang KL',
    receiptNo: 'PL-4820',
    sstRate: 0.06,
    serviceRate: 0,
    items: [
      { id: 'm1', name: 'Nasi Kandar Ayam Madu', count: 2, price: 29.0 },
      { id: 'm2', name: 'Roti Tissue', count: 1, price: 8.5 },
      { id: 'm3', name: 'Roti Canai Kosong', count: 3, price: 5.4 },
      { id: 'm4', name: 'Teh O Ais Limau', count: 4, price: 14.0 },
    ],
  },
  {
    id: 'kopitiam',
    place: 'Oriental Kopi',
    loc: 'Mid Valley Megamall',
    receiptNo: 'OK-1109',
    sstRate: 0.06,
    serviceRate: 0.1,
    items: [
      { id: 'k1', name: 'Oriental Egg Tart (Box of 6)', count: 1, price: 32.0 },
      { id: 'k2', name: 'Polo Bun with Butter', count: 2, price: 13.8 },
      { id: 'k3', name: 'Mee Siam Ayam Berempah', count: 2, price: 37.8 },
      { id: 'k4', name: 'Kopi Butter Ais', count: 3, price: 23.7 },
    ],
  },
  {
    id: 'bbq',
    place: 'Nando’s Malaysia',
    loc: 'Sunway Pyramid',
    receiptNo: 'ND-7743',
    sstRate: 0.06,
    serviceRate: 0.1,
    items: [
      { id: 'n1', name: 'Full Platter w/ 4 Sides', count: 1, price: 89.9 },
      { id: 'n2', name: 'PERi-PERi Wedges', count: 2, price: 23.8 },
      { id: 'n3', name: 'Bottomless Soft Drinks', count: 4, price: 35.6 },
    ],
  },
];
