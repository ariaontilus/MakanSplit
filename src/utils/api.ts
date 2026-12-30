import { createClient } from '@supabase/supabase-js';
import type { ActiveBill, Friend, TaxConfig, UserProfile } from '../types/makan';

const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://vmtenihcrvvyghjabeti.supabase.co';
const SUPABASE_ANON_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZtdGVuaWhjcnZ2eWdoamFiZXRpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTg1NjA2MzgsImV4cCI6MjExNDEzNjYzOH0.YHa5SIN8_4mPoGYjvV1w76z2bkdZaYh9BieGHEF_KoI';

const API_BASE = (import.meta.env.VITE_API_BASE_URL || '').replace(/\/$/, '');

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export interface ExtractedReceiptItem {
  id: string;
  name: string;
  count: number;
  price: number;
}

export interface ExtractedReceiptResult {
  place: string;
  loc: string;
  receiptNo: string;
  items: ExtractedReceiptItem[];
  tax: TaxConfig;
  rounding: number;
  receiptTotal?: number;
}

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10MB
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);

export function validateReceiptImageFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type.toLowerCase())) {
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['jpg', 'jpeg', 'png'].includes(ext)) {
      return 'Invalid image format (JPEG/PNG max 10MB only).';
    }
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return 'Image exceeds 10MB limit. Please choose a smaller photo.';
  }
  return null;
}

/**
 * Re-encodes JPEG/PNG via HTMLCanvas to strip EXIF/GPS metadata and keep
 * high-res phone camera images fast & reliable for Gemini Vision OCR.
 */
export function prepareReceiptImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const img = new Image();
      img.onerror = () => reject(new Error('Could not decode image file.'));
      img.onload = () => {
        const MAX_DIM = 1600;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width >= height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Re-encode as JPEG (strips EXIF/GPS metadata automatically)
        resolve(canvas.toDataURL('image/jpeg', 0.88));
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

export async function extractReceiptWithAI(
  base64Image: string
): Promise<ExtractedReceiptResult> {
  const endpoint = `${API_BASE}/api/ai/extract`;
  let res: Response;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64: base64Image }),
    });
  } catch {
    throw new Error(
      'Cannot reach the AI scanner server. Make sure the backend is running (npm run server).'
    );
  }

  let json: any = null;
  try {
    json = await res.json();
  } catch {
    throw new Error('Unexpected response from AI scanner server.');
  }

  if (!res.ok || !json?.success || !json?.data) {
    throw new Error(json?.error || 'Could not detect items from this receipt.');
  }

  return json.data as ExtractedReceiptResult;
}

/**
 * Normalizes Malaysian & international phone numbers for WhatsApp wa.me links.
 * Example: "012-345 6789" -> "60123456789", "+60 11-2233 4455" -> "601122334455"
 */
export function normalizePhoneForWhatsApp(phone: string): string {
  const digits = phone.replace(/[^0-9]/g, '');
  if (!digits) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('0')) return `60${digits.slice(1)}`;
  if (digits.length === 9 || digits.length === 10) {
    if (digits.startsWith('1')) return `60${digits}`;
  }
  return digits;
}

export function formatDisplayPhone(phone: string): string {
  const trimmed = phone.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('+')) return trimmed;
  const digits = trimmed.replace(/[^0-9]/g, '');
  if (digits.startsWith('0') && digits.length >= 9) {
    return `+60 ${digits.slice(1)}`;
  }
  if (digits.startsWith('60') && digits.length >= 10) {
    return `+${digits}`;
  }
  return trimmed;
}

/**
 * Minimal vCard (.vcf) parser so users can import contacts on desktop or
 * Android WebViews that don't support navigator.contacts.select().
 */
export function parseVCardContacts(vcfText: string): { name: string; phone: string }[] {
  const cards = vcfText.split(/BEGIN:VCARD/i).slice(1);
  const results: { name: string; phone: string }[] = [];
  for (const card of cards) {
    const fnMatch = card.match(/^FN[^:]*:(.+)$/im);
    const nMatch = card.match(/^N[^:]*:([^;\r\n]*);([^;\r\n]*)/im);
    const telMatch = card.match(/^TEL[^:]*:(.+)$/im);
    const rawName = fnMatch
      ? fnMatch[1].trim()
      : nMatch
        ? `${nMatch[2]} ${nMatch[1]}`.trim()
        : '';
    const rawPhone = telMatch ? telMatch[1].trim() : '';
    if (rawName && rawPhone) {
      results.push({ name: rawName, phone: formatDisplayPhone(rawPhone) });
    }
  }
  return results;
}

// ---------- Supabase Sync Helpers (gracefully no-op when unauthenticated / offline) ----------

export async function syncProfileToDb(userId: string, profile: UserProfile): Promise<void> {
  try {
    await supabase.from('profiles').upsert({
      id: userId,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      bank_name: profile.bankName,
      bank_account_label: profile.bankAccountLabel,
      account_number: profile.accountNumber,
      duitnow_id: profile.duitNowId,
      avatar_url: profile.avatarDataUrl || null,
      qr_image_url: profile.qrImageDataUrl || null,
      updated_at: new Date().toISOString(),
    });
  } catch {
    // Offline fallback — state remains in localStorage
  }
}

export async function syncFriendToDb(userId: string, friend: Friend): Promise<void> {
  try {
    await supabase.from('friends').insert({
      user_id: userId,
      name: friend.name,
      phone: friend.phone || '',
      color: friend.color,
      is_host: Boolean(friend.isHost),
    });
  } catch {
    // Ignore when offline or table policies not applied yet
  }
}

export async function syncBillToDb(userId: string, bill: ActiveBill): Promise<void> {
  try {
    await supabase.from('bills').insert({
      user_id: userId,
      slug: bill.slug,
      place: bill.place,
      loc: bill.loc,
      receiptNo: bill.receiptNo,
      date_label: bill.dateLabel,
      items: bill.items,
      tax: bill.tax,
      paid_friend_ids: bill.paidFriendIds,
    });
  } catch {
    // Ignore when offline or table policies not applied yet
  }
}

export async function fetchUserDataFromDb(userId: string): Promise<{
  profile?: Partial<UserProfile>;
  friends?: Friend[];
}> {
  try {
    const [{ data: p }, { data: f }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('friends').select('*').eq('user_id', userId).order('created_at', { ascending: true }),
    ]);

    const mappedProfile: Partial<UserProfile> | undefined = p
      ? {
          name: p.name || '',
          phone: p.phone || '',
          email: p.email || '',
          bankName: p.bank_name || 'Maybank',
          bankAccountLabel: p.bank_account_label || 'Savings',
          accountNumber: p.account_number || '',
          duitNowId: p.duitnow_id || p.phone || p.email || '',
          avatarDataUrl: p.avatar_url || undefined,
          qrImageDataUrl: p.qr_image_url || undefined,
        }
      : undefined;

    const mappedFriends: Friend[] | undefined =
      Array.isArray(f) && f.length > 0
        ? f.map((row: any) => ({
            id: row.id,
            name: row.name,
            phone: row.phone || '',
            initials: (row.name || 'FR')
              .split(/\s+/)
              .map((s: string) => s[0])
              .join('')
              .slice(0, 2)
              .toUpperCase(),
            color: row.color || 'bg-blue-600 text-white',
            isHost: Boolean(row.is_host),
          }))
        : undefined;

    return { profile: mappedProfile, friends: mappedFriends };
  } catch {
    return {};
  }
}
