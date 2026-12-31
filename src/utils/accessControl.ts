import type { Timestamp } from 'firebase/firestore';
import { SUBJECTS } from '../data';

export const UPI_ID = 'kirankatriya0603-1@oksbi';
export const UPI_PAYEE_NAME = 'Daily Lesson Planner';
export const SUBJECT_PRICE_INR = 99;
export const DEMO_DAYS = 7;
export const ADMIN_BOOTSTRAP_EMAIL = 'anantahir7721@gmail.com';
export const MAX_SCREENSHOT_BYTES = 700000;

export const PURCHASABLE_SUBJECTS: string[] = SUBJECTS.filter((s) => s !== 'અન્ય');

export interface UserProfileDoc {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  schoolName?: string;
  role: 'user' | 'admin';
  demoUsed: boolean;
  demoSubject: string;
  demoStartDate: string;
  demoEndDate: string;
  demoActivatedAt?: Timestamp | null;
  unlockedSubjects: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface PaymentRequestDoc {
  id: string;
  userId: string;
  userEmail: string;
  userName: string;
  schoolName?: string;
  subjects: string[];
  amount: number;
  upiId: string;
  upiRef?: string;
  screenshotDataUrl: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote?: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
  reviewedAt?: Timestamp | null;
  reviewedBy?: string;
}

export interface UserAccessState {
  isAdmin: boolean;
  unlockedSubjects: string[];
  demoUsed: boolean;
  demoActive: boolean;
  demoExpired: boolean;
  demoSubject: string;
  demoStartDate: string;
  demoEndDate: string;
  demoDaysRemaining: number;
  allowedSubjects: string[];
  lockedSubjects: string[];
  hasAnyActiveAccess: boolean;
  isDemoOnlyMode: boolean;
}

export function formatLocalYmd(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysYmd(ymd: string, days: number): string {
  const parts = ymd.split('-').map(Number);
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  dt.setDate(dt.getDate() + days);
  return formatLocalYmd(dt);
}

export function computeAccessState(
  profile: UserProfileDoc | null,
  isAdmin: boolean
): UserAccessState {
  if (!profile) {
    return {
      isAdmin,
      unlockedSubjects: [],
      demoUsed: false,
      demoActive: false,
      demoExpired: false,
      demoSubject: '',
      demoStartDate: '',
      demoEndDate: '',
      demoDaysRemaining: 0,
      allowedSubjects: [],
      lockedSubjects: PURCHASABLE_SUBJECTS,
      hasAnyActiveAccess: isAdmin,
      isDemoOnlyMode: false,
    };
  }

  if (isAdmin) {
    return {
      isAdmin: true,
      unlockedSubjects: [...PURCHASABLE_SUBJECTS],
      demoUsed: profile.demoUsed,
      demoActive: false,
      demoExpired: false,
      demoSubject: profile.demoSubject,
      demoStartDate: profile.demoStartDate,
      demoEndDate: profile.demoEndDate,
      demoDaysRemaining: 0,
      allowedSubjects: [...PURCHASABLE_SUBJECTS],
      lockedSubjects: [],
      hasAnyActiveAccess: true,
      isDemoOnlyMode: false,
    };
  }

  const nowMs = Date.now();
  let demoExpiresAtMs = 0;
  if (profile.demoUsed) {
    if (profile.demoActivatedAt && typeof profile.demoActivatedAt.toMillis === 'function') {
      demoExpiresAtMs = profile.demoActivatedAt.toMillis() + DEMO_DAYS * 24 * 60 * 60 * 1000;
    } else if (typeof profile.demoEndDate === 'string' && profile.demoEndDate) {
      const parts = profile.demoEndDate.split('-').map(Number);
      if (parts.length === 3) {
        demoExpiresAtMs = new Date(parts[0], parts[1] - 1, parts[2], 23, 59, 59, 999).getTime();
      }
    }
  }

  const demoActive = Boolean(profile.demoUsed && profile.demoSubject && nowMs <= demoExpiresAtMs);
  const demoExpired = Boolean(profile.demoUsed && nowMs > demoExpiresAtMs);
  const demoDaysRemaining = demoActive
    ? Math.max(1, Math.ceil((demoExpiresAtMs - nowMs) / (24 * 60 * 60 * 1000)))
    : 0;

  const unlocked = Array.isArray(profile.unlockedSubjects) ? profile.unlockedSubjects : [];
  const allowedSet = new Set<string>(unlocked);
  if (demoActive && profile.demoSubject) {
    allowedSet.add(profile.demoSubject);
  }

  const allowedSubjects = PURCHASABLE_SUBJECTS.filter((s) => allowedSet.has(s));
  const lockedSubjects = PURCHASABLE_SUBJECTS.filter((s) => !allowedSet.has(s));
  const isDemoOnlyMode = demoActive && unlocked.length === 0;

  return {
    isAdmin: false,
    unlockedSubjects: unlocked,
    demoUsed: profile.demoUsed,
    demoActive,
    demoExpired,
    demoSubject: profile.demoSubject,
    demoStartDate: profile.demoStartDate,
    demoEndDate: profile.demoEndDate,
    demoDaysRemaining,
    allowedSubjects,
    lockedSubjects,
    hasAnyActiveAccess: allowedSubjects.length > 0,
    isDemoOnlyMode,
  };
}

export function buildUpiPaymentUri(subjects: string[], userEmail?: string): string {
  const amount = subjects.length * SUBJECT_PRICE_INR;
  const noteRaw = `Unlock ${subjects.length} subj${userEmail ? ` - ${userEmail.split('@')[0]}` : ''}`;
  const note = noteRaw.slice(0, 60);
  const params = new URLSearchParams({
    pa: UPI_ID,
    pn: UPI_PAYEE_NAME,
    am: String(amount),
    cu: 'INR',
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

export function compressScreenshotToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('કૃપા કરીને માત્ર ઈમેજ ફાઈલ (JPG, PNG, WebP) જ પસંદ કરો.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('ફાઈલ વાંચવામાં ભૂલ આવી.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('ઈમેજ લોડ કરવામાં ભૂલ આવી.'));
      img.onload = () => {
        const tryCompress = (maxWidth: number, quality: number): string => {
          const scale = img.width > maxWidth ? maxWidth / img.width : 1;
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            throw new Error('ઈમેજ કમ્પ્રેસ કરવામાં સમસ્યા આવી.');
          }
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          return canvas.toDataURL('image/jpeg', quality);
        };

        try {
          let result = tryCompress(920, 0.72);
          if (result.length > MAX_SCREENSHOT_BYTES) {
            result = tryCompress(760, 0.6);
          }
          if (result.length > MAX_SCREENSHOT_BYTES) {
            result = tryCompress(600, 0.48);
          }
          if (result.length > MAX_SCREENSHOT_BYTES) {
            reject(new Error('સ્ક્રીનશોટ ખૂબ મોટો છે. કૃપા કરીને નાની/ક્રોપ કરેલી ઈમેજ અપલોડ કરો.'));
            return;
          }
          resolve(result);
        } catch (err) {
          reject(err instanceof Error ? err : new Error('ઈમેજ પ્રોસેસ કરવામાં ભૂલ આવી.'));
        }
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function formatTimestampGujarati(ts?: Timestamp | null): string {
  if (!ts || typeof ts.toDate !== 'function') return '—';
  const d = ts.toDate();
  const day = String(d.getDate()).padStart(2, '0');
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const yr = d.getFullYear();
  const hr = String(d.getHours()).padStart(2, '0');
  const min = String(d.getMinutes()).padStart(2, '0');
  return `${day}/${mon}/${yr} ${hr}:${min}`;
}
