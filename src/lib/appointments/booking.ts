// Validates a booking request from the services page. Pure: no network, no storage.
import { SERVICE_IDS, type ServiceId } from "./services";
import { dropoffProblem, pickupWindow } from "./schedule";

export type AppointmentStatus = "requested" | "confirmed" | "ready" | "picked_up" | "cancelled";
export const APPOINTMENT_STATUSES: AppointmentStatus[] = ["requested", "confirmed", "ready", "picked_up", "cancelled"];

export interface BookingInput {
  name: string;
  email: string;
  phone: string | null;
  services: ServiceId[];
  details: string;
  needs_try_on: boolean;
  dropoff_date: string;
  dropoff_time: string;
  pickup_earliest: string;
  pickup_latest: string;
  /** Set when the customer asks for more than the usual 2 to 3 business days. */
  pickup_requested: string | null;
}

export interface Appointment extends BookingInput {
  id: string;
  created_at: string;
  status: AppointmentStatus;
  email_sent_at: string | null;
  email_error: string | null;
}

export type BookingResult = { ok: true; booking: BookingInput } | { ok: false; errors: Record<string, string> };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const str = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? "").trim().slice(0, max);

export function parseBooking(fd: FormData, now: Date = new Date()): BookingResult {
  const errors: Record<string, string> = {};
  const name = str(fd, "name", 120);
  const email = str(fd, "email", 200).toLowerCase();
  const phone = str(fd, "phone", 40) || null;
  const services = fd.getAll("services").map(String).filter((s): s is ServiceId => (SERVICE_IDS as readonly string[]).includes(s));
  const details = str(fd, "details", 2000);
  const dropoff_date = str(fd, "dropoff_date", 10);
  const dropoff_time = str(fd, "dropoff_time", 5);
  const wantsMoreTime = fd.get("more_time") === "on";
  const pickup_requested = wantsMoreTime ? str(fd, "pickup_requested", 10) : null;

  if (!name) errors.name = "Tell us your name.";
  if (!EMAIL.test(email)) errors.email = "Enter an email we can reach you at.";
  if (phone && phone.replace(/\D/g, "").length < 7) errors.phone = "That phone number looks too short.";
  if (services.length === 0) errors.services = "Pick at least one service.";
  if (details.length < 5) errors.details = "Tell us what you'd like done.";
  const dropProblem = dropoffProblem(dropoff_date, dropoff_time, now);
  if (dropProblem) errors.dropoff = dropProblem;

  const window = dropProblem ? null : pickupWindow(dropoff_date);
  if (wantsMoreTime) {
    if (!pickup_requested || !/^\d{4}-\d{2}-\d{2}$/.test(pickup_requested)) errors.pickup = "Pick the date you'd like to pick up.";
    else if (window && pickup_requested <= window.latest) errors.pickup = "That's within our usual time. Untick \"I need more time\" or pick a later date.";
  }

  if (Object.keys(errors).length || !window) return { ok: false, errors };
  return {
    ok: true,
    booking: {
      name, email, phone, services, details,
      needs_try_on: fd.get("needs_try_on") === "on",
      dropoff_date, dropoff_time,
      pickup_earliest: window.earliest, pickup_latest: window.latest,
      pickup_requested,
    },
  };
}
