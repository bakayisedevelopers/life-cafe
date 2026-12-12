import { useEffect, useState } from 'react';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from './firebase';

export type CafeOpenOverride = 'auto' | 'open' | 'closed';

function isWithinServiceWindow(hour: number, minute: number, startHour: number, startMinute: number) {
  const now = hour * 60 + minute;
  const start = startHour * 60 + startMinute;
  return now >= start && now < start + 90;
}

function getEasterSunday(year: number): Date {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(Date.UTC(year, month - 1, day));
}

function isSouthAfricanPublicHoliday(year: number, month: number, day: number): boolean {
  const easter = getEasterSunday(year);
  const observedDates = new Set<string>();
  const addDate = (date: Date) => {
    const key = date.toISOString().slice(0, 10);
    observedDates.add(key);
    if (date.getUTCDay() === 0) {
      const monday = new Date(date);
      monday.setUTCDate(monday.getUTCDate() + 1);
      observedDates.add(monday.toISOString().slice(0, 10));
    }
  };
  const addFixedDate = (holidayMonth: number, holidayDay: number) => {
    addDate(new Date(Date.UTC(year, holidayMonth - 1, holidayDay)));
  };
  [
    [1, 1], [3, 21], [4, 27], [5, 1], [6, 16], [8, 9],
    [9, 24], [12, 16], [12, 25], [12, 26],
  ].forEach(([holidayMonth, holidayDay]) => addFixedDate(holidayMonth, holidayDay));
  const goodFriday = new Date(easter);
  goodFriday.setUTCDate(goodFriday.getUTCDate() - 2);
  addDate(goodFriday);
  const familyDay = new Date(easter);
  familyDay.setUTCDate(familyDay.getUTCDate() + 1);
  addDate(familyDay);

  const dateKey = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return observedDates.has(dateKey);
}

export function isCafeNormallyOpen(date: Date): boolean {
  const parts = new Intl.DateTimeFormat('en-ZA', {
    timeZone: 'Africa/Johannesburg',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value || '';
  const weekday = value('weekday');
  const hour = Number(value('hour'));
  const minute = Number(value('minute'));
  const localDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Africa/Johannesburg',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const datePart = (type: string) => Number(localDate.find((part) => part.type === type)?.value);
  if (isSouthAfricanPublicHoliday(datePart('year'), datePart('month'), datePart('day'))) return false;

  if (weekday === 'Mon' || weekday === 'Tue' || weekday === 'Wed' || weekday === 'Thu' || weekday === 'Fri') {
    const time = hour * 60 + minute;
    return time >= 8 * 60 && time < 15 * 60 + 30;
  }
  if (weekday !== 'Sun') return false;

  return [
    [7, 45],
    [9, 30],
    [11, 15],
    [18, 0],
  ].some(([startHour, startMinute]) => isWithinServiceWindow(hour, minute, startHour, startMinute));
}

export function useCafeOpenStatus(): boolean {
  const [now, setNow] = useState(() => new Date());
  const [override, setOverride] = useState<CafeOpenOverride>('auto');

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!db) return;
    return onSnapshot(doc(db, 'siteSettings', 'cafeOpenStatus'), (snapshot) => {
      const mode = snapshot.data()?.mode;
      setOverride(mode === 'open' || mode === 'closed' ? mode : 'auto');
    }, () => setOverride('auto'));
  }, []);

  return override === 'open' || (override === 'auto' && isCafeNormallyOpen(now));
}
