/**
 * Pure, client-safe helpers for formatting "HH:MM" 24-hour time strings
 * as localized 12-hour AM/PM labels. Used across all booking UIs
 * (secretary, doctor, patient online booking) so the displayed time
 * format is consistent everywhere.
 */

export function parseTimeString(time: string): { hour: number; minute: number } | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!m) return null;
  const hour = Number(m[1]);
  const minute = Number(m[2]);
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null;
  return { hour, minute };
}

/** Format a 24h "HH:MM" string as a localized 12-hour label, e.g. "10:00 AM" / "١٠:٠٠ ص". */
export function formatTime12h(time: string, ar: boolean): string {
  const parsed = parseTimeString(time);
  if (!parsed) return time;
  const { hour, minute } = parsed;
  const period = hour >= 12 ? (ar ? "م" : "PM") : (ar ? "ص" : "AM");
  const hour12 = hour % 12 === 0 ? 12 : hour % 12;
  const mm = String(minute).padStart(2, "0");
  return ar ? `${hour12}:${mm} ${period}` : `${hour12}:${mm} ${period}`;
}

/**
 * Appointment times are stored as a clinic wall clock in UTC fields
 * (08:00 booked → 08:00Z). Reading them with the browser timezone shifts
 * Iraq by several hours, so every clinic screen must use these helpers.
 */
export function clinicDateTime(dateStr: string, timeStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  const parsed = parseTimeString(timeStr);
  return new Date(Date.UTC(year, (month || 1) - 1, day || 1, parsed?.hour ?? 0, parsed?.minute ?? 0, 0));
}

export function clinicDayKey(date: Date | string): string {
  const d = new Date(date);
  const month = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${d.getUTCFullYear()}-${month}-${day}`;
}

export function clinicTimeValue(date: Date | string): string {
  const d = new Date(date);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function formatClinicTime(date: Date | string, ar: boolean): string {
  return formatTime12h(clinicTimeValue(date), ar);
}

/** Format a Date/time-like value's clock time as a localized 12-hour label. */
export function formatDateTime12h(date: Date | string, ar: boolean): string {
  return formatClinicTime(date, ar);
}

export function minutesToTimeString(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60) % 24;
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function timeStringToMinutes(time: string): number {
  const parsed = parseTimeString(time);
  if (!parsed) return 0;
  return parsed.hour * 60 + parsed.minute;
}
