export interface DaySchedule {
  closed?: boolean;
  open?: string;
  close?: string;
}

export type OperatingHoursMap = Record<string, DaySchedule>;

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
 * Returns today's formatted operating hours string from `operatingHours` schedule,
 * falling back cleanly to legacy `timing` string if `operatingHours` is not present.
 */
export function getTodayWorkingHours(operatingHours?: OperatingHoursMap | null, fallbackTiming?: string): string {
  if (operatingHours && typeof operatingHours === 'object') {
    const todayKey = JS_DAY_TO_KEY[new Date().getDay()];
    const today = operatingHours[todayKey];
    if (today) {
      if (today.closed) return 'Closed Today';
      if (today.open && today.close) return `Today: ${today.open} – ${today.close}`;
    }
    // Fallback to first open day if today key is missing
    for (const d of ORDERED_DAYS) {
      const slot = operatingHours[d.key];
      if (slot && !slot.closed && slot.open && slot.close) {
        return `${slot.open} – ${slot.close}`;
      }
    }
  }
  return fallbackTiming?.trim() || '';
}

/**
 * Generates a concise summary string (e.g. "09:00 AM - 09:00 PM") from `operatingHours`
 * to keep legacy `timing` field in sync whenever `operatingHours` is saved.
 */
export function summarizeOperatingHours(operatingHours?: OperatingHoursMap | null, fallbackTiming?: string): string {
  if (operatingHours && typeof operatingHours === 'object') {
    const mon = operatingHours.monday;
    if (mon && !mon.closed && mon.open && mon.close) {
      return `${mon.open} - ${mon.close}`;
    }
    for (const d of ORDERED_DAYS) {
      const slot = operatingHours[d.key];
      if (slot && !slot.closed && slot.open && slot.close) {
        return `${slot.open} - ${slot.close}`;
      }
    }
    return 'Closed';
  }
  return fallbackTiming?.trim() || '';
}

/**
 * Returns full ordered 7-day rows for rendering the exact saved weekly schedule.
 */
export function getWeeklyScheduleRows(operatingHours?: OperatingHoursMap | null): {
  key: string;
  label: string;
  short: string;
  hoursText: string;
  isClosed: boolean;
  isToday: boolean;
}[] {
  if (!operatingHours || typeof operatingHours !== 'object') return [];
  const todayKey = JS_DAY_TO_KEY[new Date().getDay()];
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
