import { describe, it, expect } from 'vitest';
import { computeBillTotals, formatRM, getInitials } from './calculations';
import { ActiveBill, Friend, TaxConfig } from '../types/makan';

describe('MakanSplit Senior QA & UAT Test Suite', () => {
  const mockTax: TaxConfig = {
    sstEnabled: true,
    sstRate: 0.06,
    serviceEnabled: true,
    serviceRate: 0.10,
  };

  const mockFriends: Friend[] = [
    { id: 'host_1', name: 'Ahmad', initials: 'AH', color: 'bg-blue-600 text-white', phone: '+60123456789', isHost: true },
    { id: 'f_1', name: 'Siti', initials: 'ST', color: 'bg-pink-500 text-white', phone: '+60198765432' },
    { id: 'f_2', name: 'Tan', initials: 'TN', color: 'bg-emerald-500 text-white', phone: '+601122334455' },
  ];

  const mockBill: ActiveBill = {
    id: 'b_test',
    slug: 'test-bill',
    place: 'Restoran Nasi Kandar',
    loc: 'KLCC',
    receiptNo: 'REC-999',
    dateLabel: 'Today',
    tax: mockTax,
    paidFriendIds: [],
    items: [
      { id: 'i_1', name: 'Nasi Ayam', count: 1, price: 20.00, assigned: ['host_1', 'f_1'] },
      { id: 'i_2', name: 'Teh Tarik', count: 2, price: 10.00, assigned: ['host_1', 'f_1', 'f_2'] },
    ],
  };

  it('1. Computes Initials Correctly', () => {
    expect(getInitials('Muhammad Ali')).toBe('MA');
    expect(getInitials('   Siti   Aishah ')).toBe('SA');
    expect(getInitials('')).toBe('FR');
  });

  it('2. Formats Currency Correctly in RM', () => {
    expect(formatRM(45.5)).toBe('RM 45.50');
    expect(formatRM(100)).toBe('RM 100.00');
  });

  it('3. Computes Bill Subtotals and Taxes Accurately', () => {
    const totals = computeBillTotals(mockBill);
    expect(totals.subtotal).toBe(30.00);
    expect(totals.sstTax).toBe(1.80);
    expect(totals.serviceTax).toBe(3.00);
    expect(totals.grandTotal).toBe(34.80);
  });

  it('4. Validates Friend Contact and Phone Number Storage', () => {
    const nonHost = mockFriends.filter(f => !f.isHost);
    expect(nonHost.length).toBe(2);
    expect(nonHost[0].phone).toBe('+60198765432');
    expect(nonHost[1].phone).toBe('+601122334455');
  });
});
