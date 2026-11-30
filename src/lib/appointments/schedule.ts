// Pure date rules for service appointments. Dates are "YYYY-MM-DD" and times "HH:MM", in the shop's time zone.
import { STORE } from "../store-info";

export const SLOT_MINUTES = 30;
export const PICKUP_BUSINESS_DAYS = { min: 2, max: 3 } as const;
export const MAX_DAYS_AHEAD = 60;

const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

/** 0 = Sunday. Works on the calendar date alone, so time zones can't shift it. */
export function weekday(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}

export const isOpenDay = (date: string) => STORE.hours[weekday(date)].open !== null;

/** Business days are the days the shop is open (Monday to Saturday). */
export function addBusinessDays(date: string, n: number): string {
  let d = date;
  let left = n;
  while (left > 0) {
    d = addDays(d, 1);
    if (isOpenDay(d)) left--;
  }
  return d;
}

/** Drop-off times every 30 minutes while the shop is open, ending 30 minutes before close. */
export function dropoffSlots(date: string): string[] {
  const h = STORE.hours[weekday(date)];
  if (!h.open || !h.close) return [];
  const out: string[] = [];
  for (let m = toMin(h.open); m + SLOT_MINUTES <= toMin(h.close); m += SLOT_MINUTES) out.push(fromMin(m));
  return out;
}

/** Today's date and time in Wichita. */
export function shopNow(now: Date = new Date()): { date: string; time: string } {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: STORE.timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour")}:${get("minute")}` };
}

/** Why a drop-off date and time can't be booked, or null if it can. */
export function dropoffProblem(date: string, time: string, now: Date = new Date()): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date))) return "Pick a drop-off date.";
  const today = shopNow(now);
  if (date < today.date) return "That date has already passed.";
  if (date > addDays(today.date, MAX_DAYS_AHEAD)) return `Book within the next ${MAX_DAYS_AHEAD} days.`;
  if (!isOpenDay(date)) return `We're closed on ${STORE.hours[weekday(date)].day}s. Pick another day.`;
  if (!dropoffSlots(date).includes(time)) return "Pick one of the listed drop-off times.";
  if (date === today.date && toMin(time) <= toMin(today.time) + SLOT_MINUTES) return "That time is too soon. Pick a later one.";
  return null;
}

/** When the work should be ready: 2 to 3 business days after drop-off. */
export function pickupWindow(dropoffDate: string): { earliest: string; latest: string } {
  return {
    earliest: addBusinessDays(dropoffDate, PICKUP_BUSINESS_DAYS.min),
    latest: addBusinessDays(dropoffDate, PICKUP_BUSINESS_DAYS.max),
  };
}

export function formatDate(date: string): string {
  const [y, m, d] = date.split("-").map(Number);
  return new Intl.DateTimeFormat("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" })
    .format(new Date(Date.UTC(y, m - 1, d)));
}
