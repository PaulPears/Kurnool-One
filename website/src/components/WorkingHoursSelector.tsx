'use client';

import React from 'react';
import { Clock, Copy, CheckCircle2, XCircle } from 'lucide-react';

export interface DaySchedule {
  closed: boolean;
  open: string;
  close: string;
}

export interface OperatingHoursSchedule {
  isOpen24x7?: boolean;
  monday: DaySchedule;
  tuesday: DaySchedule;
  wednesday: DaySchedule;
  thursday: DaySchedule;
  friday: DaySchedule;
  saturday: DaySchedule;
  sunday: DaySchedule;
  [key: string]: DaySchedule | boolean | undefined;
}

export type DayKey =
  | 'monday'
  | 'tuesday'
  | 'wednesday'
  | 'thursday'
  | 'friday'
  | 'saturday'
  | 'sunday';

export const DAYS_LIST: { key: DayKey; label: string; short: string }[] = [
  { key: 'monday', label: 'Monday', short: 'Mon' },
  { key: 'tuesday', label: 'Tuesday', short: 'Tue' },
  { key: 'wednesday', label: 'Wednesday', short: 'Wed' },
  { key: 'thursday', label: 'Thursday', short: 'Thu' },
  { key: 'friday', label: 'Friday', short: 'Fri' },
  { key: 'saturday', label: 'Saturday', short: 'Sat' },
  { key: 'sunday', label: 'Sunday', short: 'Sun' },
];

export const STANDARD_TIMES = [
  '06:00 AM', '06:30 AM', '07:00 AM', '07:30 AM', '08:00 AM', '08:30 AM',
  '09:00 AM', '09:30 AM', '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM',
  '12:00 PM', '12:30 PM', '01:00 PM', '01:30 PM', '02:00 PM', '02:30 PM',
  '03:00 PM', '03:30 PM', '04:00 PM', '04:30 PM', '05:00 PM', '05:30 PM',
  '06:00 PM', '06:30 PM', '07:00 PM', '07:30 PM', '08:00 PM', '08:30 PM',
  '09:00 PM', '09:30 PM', '10:00 PM', '10:30 PM', '11:00 PM', '11:59 PM',
];

export const DEFAULT_OPERATING_HOURS: OperatingHoursSchedule = {
  isOpen24x7: false,
  monday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
  tuesday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
  wednesday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
  thursday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
  friday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
  saturday: { closed: false, open: '09:00 AM', close: '09:00 PM' },
  sunday: { closed: false, open: '10:00 AM', close: '08:00 PM' },
};

/**
 * Converts legacy 24-hour strings (e.g. "09:00", "20:30") or loose 12-hour strings
 * into canonical "hh:mm AM/PM" format so Web and Android App stay 100% compatible.
 */
export function normalizeTimeTo12h(raw?: string, fallback = '09:00 AM'): string {
  const s = (raw || '').trim();
  if (!s) return fallback;

  // Already 12-hour AM/PM
  const match12 = s.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    const h = String(parseInt(match12[1], 10)).padStart(2, '0');
    const m = match12[2];
    const period = match12[3].toUpperCase();
    return `${h}:${m} ${period}`;
  }

  // 24-hour HH:mm
  const match24 = s.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    const h24 = parseInt(match24[1], 10);
    const m = match24[2];
    if (h24 >= 0 && h24 <= 23) {
      const period = h24 >= 12 ? 'PM' : 'AM';
      const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
      return `${String(h12).padStart(2, '0')}:${m} ${period}`;
    }
  }

  return s;
}

export function normalizeSchedule(
  raw?: Record<string, any> | null,
  fallback: OperatingHoursSchedule = DEFAULT_OPERATING_HOURS
): OperatingHoursSchedule {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const result: OperatingHoursSchedule = {
    isOpen24x7: Boolean(raw.isOpen24x7),
    monday: { ...fallback.monday },
    tuesday: { ...fallback.tuesday },
    wednesday: { ...fallback.wednesday },
    thursday: { ...fallback.thursday },
    friday: { ...fallback.friday },
    saturday: { ...fallback.saturday },
    sunday: { ...fallback.sunday },
  };
  for (const { key } of DAYS_LIST) {
    const slot = raw[key];
    if (slot && typeof slot === 'object') {
      result[key] = {
        closed: Boolean(slot.closed),
        open: normalizeTimeTo12h(slot.open, fallback[key].open),
        close: normalizeTimeTo12h(slot.close, fallback[key].close),
      };
    }
  }
  return result;
}

export function generateWorkingHoursSummary(schedule: OperatingHoursSchedule): string {
  if (schedule.isOpen24x7) return 'Open 24/7 (Always Open)';

  const mon = schedule.monday || { closed: false, open: '09:00 AM', close: '09:00 PM' };
  const sameAllWeek = DAYS_LIST.every(({ key }) => {
    const s = schedule[key];
    return s && s.closed === mon.closed && s.open === mon.open && s.close === mon.close;
  });

  if (sameAllWeek) {
    if (mon.closed) return 'Closed All Days';
    return `Everyday: ${mon.open} - ${mon.close}`;
  }

  const firstOpenWeekday = DAYS_LIST.slice(0, 6)
    .map((d) => schedule[d.key])
    .find((s) => s && !s.closed);
  const sun = schedule.sunday;

  if (!firstOpenWeekday) {
    if (sun && !sun.closed) return `Sun: ${sun.open} - ${sun.close}`;
    return 'Closed All Days';
  }

  if (!sun || sun.closed) {
    return `Mon-Sat: ${firstOpenWeekday.open} - ${firstOpenWeekday.close}, Sun: Closed`;
  }
  return `Mon-Sat: ${firstOpenWeekday.open} - ${firstOpenWeekday.close}, Sun: ${sun.open} - ${sun.close}`;
}

interface WorkingHoursSelectorProps {
  value: OperatingHoursSchedule;
  onChange: (schedule: OperatingHoursSchedule, summary: string) => void;
  title?: string;
  subtitle?: string;
  accent?: 'blue' | 'teal';
}

export default function WorkingHoursSelector({
  value,
  onChange,
  title = 'Working Hours & Daily Availability',
  subtitle = 'Set opening and closing timings for each day of the week (12-hour AM/PM)',
  accent = 'blue',
}: WorkingHoursSelectorProps) {
  const is24x7 = Boolean(value.isOpen24x7);
  const summary = generateWorkingHoursSummary(value);

  const accentText = accent === 'teal' ? 'text-teal-600' : 'text-blue-600';
  const accentBgSoft = accent === 'teal' ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-blue-50 text-blue-800 border-blue-200';
  const accentBtn = accent === 'teal' ? 'bg-teal-50 hover:bg-teal-100 text-teal-700 border-teal-200' : 'bg-blue-50 hover:bg-blue-100 text-blue-700 border-blue-200';
  const accentRing = accent === 'teal' ? 'focus:ring-teal-500 focus:border-teal-500' : 'focus:ring-blue-500 focus:border-blue-500';
  const accentToggleOn = accent === 'teal' ? 'bg-teal-600' : 'bg-blue-600';

  const emit = (next: OperatingHoursSchedule) => {
    onChange(next, generateWorkingHoursSummary(next));
  };

  const handleToggle24x7 = () => {
    emit({ ...value, isOpen24x7: !is24x7 });
  };

  const handleApplyMondayToAll = () => {
    const mon = value.monday || { closed: false, open: '09:00 AM', close: '09:00 PM' };
    emit({
      ...value,
      tuesday: { ...mon },
      wednesday: { ...mon },
      thursday: { ...mon },
      friday: { ...mon },
      saturday: { ...mon },
      sunday: { ...mon },
    });
  };

  const updateDay = (day: DayKey, field: keyof DaySchedule, val: string | boolean) => {
    const current = value[day] || { closed: false, open: '09:00 AM', close: '09:00 PM' };
    emit({
      ...value,
      [day]: {
        ...current,
        [field]: val,
      },
    });
  };

  return (
    <div className="space-y-4">
      {/* Header & Live Summary */}
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
            <Clock className={`w-4 h-4 ${accentText} shrink-0`} />
            <span>{title}</span>
          </h3>
          {subtitle && <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>}
        </div>
        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-bold border ${accentBgSoft}`}>
          {summary}
        </span>
      </div>

      {/* Quick Bar: Open 24/7 + Apply Monday to All */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200">
        <button
          type="button"
          onClick={handleToggle24x7}
          className="flex items-center gap-3 cursor-pointer select-none"
        >
          <span
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
              is24x7 ? accentToggleOn : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-sm transition-transform ${
                is24x7 ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </span>
          <span className="text-xs font-extrabold text-slate-800">
            Open 24/7 (Always Open)
          </span>
        </button>

        {!is24x7 && (
          <button
            type="button"
            onClick={handleApplyMondayToAll}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition cursor-pointer ${accentBtn}`}
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Apply Mon to All Days</span>
          </button>
        )}
      </div>

      {/* Mon–Sun Rows */}
      {!is24x7 && (
        <div className="space-y-2">
          {DAYS_LIST.map(({ key, label }) => {
            const daySched = value[key] || { closed: false, open: '09:00 AM', close: '09:00 PM' };
            const isClosed = Boolean(daySched.closed);
            const openVal = normalizeTimeTo12h(daySched.open, '09:00 AM');
            const closeVal = normalizeTimeTo12h(daySched.close, '09:00 PM');

            const openOptions = STANDARD_TIMES.includes(openVal)
              ? STANDARD_TIMES
              : [openVal, ...STANDARD_TIMES];
            const closeOptions = STANDARD_TIMES.includes(closeVal)
              ? STANDARD_TIMES
              : [closeVal, ...STANDARD_TIMES];

            return (
              <div
                key={key}
                className={`p-3 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                  isClosed
                    ? 'bg-slate-50 border-slate-200/70'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between sm:justify-start gap-3 sm:w-44">
                  <span className={`font-extrabold text-xs sm:text-sm w-24 ${isClosed ? 'text-slate-400 line-through' : 'text-slate-900'}`}>
                    {label}
                  </span>

                  <button
                    type="button"
                    onClick={() => updateDay(key, 'closed', !isClosed)}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border transition cursor-pointer ${
                      isClosed
                        ? 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                    }`}
                  >
                    {isClosed ? (
                      <>
                        <XCircle className="w-3.5 h-3.5" />
                        <span>Closed</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Open</span>
                      </>
                    )}
                  </button>
                </div>

                {!isClosed ? (
                  <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap w-full sm:w-auto">
                    <select
                      aria-label={`${label} opening time`}
                      value={openVal}
                      onChange={(e) => updateDay(key, 'open', e.target.value)}
                      className={`flex-1 sm:flex-none min-w-0 sm:min-w-[105px] px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:ring-2 ${accentRing} cursor-pointer`}
                    >
                      {openOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                    <span className="text-xs font-bold text-slate-400">to</span>
                    <select
                      aria-label={`${label} closing time`}
                      value={closeVal}
                      onChange={(e) => updateDay(key, 'close', e.target.value)}
                      className={`flex-1 sm:flex-none min-w-0 sm:min-w-[105px] px-2 sm:px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 outline-none focus:ring-2 ${accentRing} cursor-pointer`}
                    >
                      {closeOptions.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <span className="text-xs font-semibold text-rose-500">
                    Closed / Not Available
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
