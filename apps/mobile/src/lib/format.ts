import { currentLocale } from '@/i18n';

export const firstNameOf = (name: string) => name.trim().split(/\s+/)[0] ?? '';

/** "3 de outubro" (adds the year when it is not this year). */
export const formatDate = (isoDate: string, now = new Date()) => {
  const date = new Date(isoDate.length === 10 ? `${isoDate}T12:00:00` : isoDate);
  return date.toLocaleDateString(currentLocale(), {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() !== now.getFullYear() ? { year: 'numeric' } : {}),
  });
};

/** "qui., 27 nov." */
export const formatShortDate = (iso: string) =>
  new Date(iso).toLocaleDateString(currentLocale(), { weekday: 'short', day: 'numeric', month: 'short' });

/** Live clock: "12:07" or "1:02:07". */
export const formatClock = (totalSeconds: number) => {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`;
};

/** "42 min" or "1 h 05". */
export const formatDuration = (totalSeconds: number) => {
  const minutes = Math.round(totalSeconds / 60);
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
};

/** "12,4" — one decimal under 100 km. */
export const formatKm = (km: number) =>
  km.toLocaleString(currentLocale(), { minimumFractionDigits: km < 100 ? 1 : 0, maximumFractionDigits: km < 100 ? 1 : 0 });

export const formatHours = (hours: number) =>
  hours.toLocaleString(currentLocale(), { minimumFractionDigits: hours < 10 ? 1 : 0, maximumFractionDigits: hours < 10 ? 1 : 0 });

export type DayPart = 'morning' | 'afternoon' | 'evening';

export const dayPart = (date = new Date()): DayPart => {
  const hour = date.getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 20) return 'afternoon';
  return 'evening';
};
