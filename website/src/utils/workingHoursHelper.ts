export interface DaySchedule {
  closed?: boolean;
  open?: string;
  close?: string;
}

export type OperatingHoursMap = Record<string, DaySchedule | boolean | undefined>;

export function formatTimeTo12h(raw?: string): string {
  const s = (raw || '').trim();
  if (!s) return '';
  if (/^\d{1,2}:\d{2}\s*(AM|PM)$/i.test(s)) {
    const m = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i)!;
    return `${String(parseInt(m[1], 10)).padStart(2, '0')}:${m[2]} ${m[3].toUpperCase()}`;
  }
  const m24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (m24) {
    const h24 = parseInt(m24[1], 10);
    if (h24 >= 0 && h24 <= 23) {
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${String(h12).padStart(2, '0')}:${m24[2]} ${period}`;
    }
  }
  return s;
}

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
    if (operatingHours.isOpen24x7 === true) {
      return 'Open 24/7 (Always Open)';
    }
    const todayKey = getISTTodayKey();
    const today = operatingHours[todayKey] as DaySchedule | undefined;
    if (today && typeof today === 'object') {
      if (today.closed) return 'Closed Today';
      if (today.open && today.close) {
        return `Today: ${formatTimeTo12h(today.open)} – ${formatTimeTo12h(today.close)}`;
      }
    }
    for (const d of ORDERED_DAYS) {
      const slot = operatingHours[d.key] as DaySchedule | undefined;
      if (slot && typeof slot === 'object' && !slot.closed && slot.open && slot.close) {
        return `${formatTimeTo12h(slot.open)} – ${formatTimeTo12h(slot.close)}`;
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

  if (operatingHours.isOpen24x7 === true) {
    return ORDERED_DAYS.map((d) => ({
      key: d.key,
      label: d.label,
      short: d.short,
      hoursText: 'Open 24 Hours',
      isClosed: false,
      isToday: d.key === todayKey,
    }));
  }

  const hasAnyValidDay = ORDERED_DAYS.some((d) => {
    const v = operatingHours[d.key];
    return Boolean(v && typeof v === 'object');
  });
  if (!hasAnyValidDay) return [];

  return ORDERED_DAYS.map((d) => {
    const slot = operatingHours[d.key] as DaySchedule | undefined;
    const isClosed = !slot || typeof slot !== 'object' || !!slot.closed || !slot.open || !slot.close;
    return {
      key: d.key,
      label: d.label,
      short: d.short,
      hoursText: isClosed ? 'Closed' : `${formatTimeTo12h(slot.open)} – ${formatTimeTo12h(slot.close)}`,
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
        : typeof item.planExpiresAt === 'string' && !item.planExpiresAt.includes('T')
          ? new Date(`${item.planExpiresAt}T23:59:59+05:30`).getTime()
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
