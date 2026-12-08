export interface DaySchedule {
  closed?: boolean;
  open?: string;
  close?: string;
}

export type OperatingHoursMap = Record<string, DaySchedule | undefined>;

export const ORDERED_DAYS: { key: string; short: string; label: string }[] = [
  { key: 'monday', short: 'Mon', label: 'Monday' },
  { key: 'tuesday', short: 'Tue', label: 'Tuesday' },
  { key: 'wednesday', short: 'Wed', label: 'Wednesday' },
  { key: 'thursday', short: 'Thu', label: 'Thursday' },
  { key: 'friday', short: 'Fri', label: 'Friday' },
  { key: 'saturday', short: 'Sat', label: 'Saturday' },
  { key: 'sunday', short: 'Sun', label: 'Sunday' },
];

const JS_DAY_TO_KEY = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

/**
 * Always compute Kurnool local weekday in IST (Asia/Kolkata) so SSR servers
 * running on UTC never highlight yesterday between 12:00 AM and 5:29 AM IST.
 */
export function getISTTodayKey(): string {
  try {
    const weekday = new Intl.DateTimeFormat('en-US', {
      weekday: 'long',
      timeZone: 'Asia/Kolkata',
    })
      .format(new Date())
      .toLowerCase();
    if (ORDERED_DAYS.some((d) => d.key === weekday)) return weekday;
  } catch {
    // Fallback below
  }
  const istNow = new Date(Date.now() + 5.5 * 60 * 60 * 1000);
  return JS_DAY_TO_KEY[istNow.getUTCDay()];
}

export function getISTDateString(): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(new Date());
    if (/^\d{4}-\d{2}-\d{2}$/.test(parts)) return parts;
  } catch {
    // Fallback below
  }
  return new Date(Date.now() + 5.5 * 60 * 60 * 1000).toISOString().split('T')[0];
}

export function getTodayWorkingHours(operatingHours?: OperatingHoursMap | null, fallbackTiming?: string): string {
  if (operatingHours && typeof operatingHours === 'object') {
    const todayKey = getISTTodayKey();
    const today = operatingHours[todayKey];
    if (today) {
      if (today.closed) return 'Closed Today';
      if (today.open && today.close) return `Today: ${today.open} – ${today.close}`;
    }
    for (const d of ORDERED_DAYS) {
      const slot = operatingHours[d.key];
      if (slot && !slot.closed && slot.open && slot.close) {
        return `${slot.open} – ${slot.close}`;
      }
    }
  }
  return fallbackTiming?.trim() || '';
}

export function getWeeklyScheduleRows(operatingHours?: OperatingHoursMap | null): {
  key: string;
  label: string;
  short: string;
  hoursText: string;
  isClosed: boolean;
  isToday: boolean;
}[] {
  if (!operatingHours || typeof operatingHours !== 'object') return [];
  const todayKey = getISTTodayKey();
  const hasAnyValidDay = ORDERED_DAYS.some((d) => !!operatingHours[d.key]);
  if (!hasAnyValidDay) return [];

  return ORDERED_DAYS.map((d) => {
    const slot = operatingHours[d.key];
    const isClosed = !slot || !!slot.closed || !slot.open || !slot.close;
    return {
      key: d.key,
      label: d.label,
      short: d.short,
      hoursText: isClosed ? 'Closed' : `${slot.open} – ${slot.close}`,
      isClosed,
      isToday: d.key === todayKey,
    };
  });
}

export function isListingActivePaid(item: {
  planExpiresAt?: any;
  paymentStatus?: string;
  tier?: string;
  planId?: string;
}): boolean {
  if (item.paymentStatus === 'unpaid' || item.paymentStatus === 'refunded' || item.paymentStatus === 'free') {
    return false;
  }
  const expMs = item.planExpiresAt
    ? typeof item.planExpiresAt?.toMillis === 'function'
      ? item.planExpiresAt.toMillis()
      : typeof item.planExpiresAt?.seconds === 'number'
        ? item.planExpiresAt.seconds * 1000
        : new Date(item.planExpiresAt).getTime()
    : NaN;
  const isExp = Number.isFinite(expMs) ? expMs < Date.now() : false;
  if (isExp) return false;
  return Boolean(
    item.paymentStatus === 'paid' ||
      item.tier === 'standard' ||
      item.tier === 'featured' ||
      item.tier === 'premium' ||
      (item.planId && item.planId !== 'free' && item.planId !== 'biz_free' && item.planId !== 'pro_free')
  );
}
