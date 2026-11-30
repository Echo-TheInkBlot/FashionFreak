"use server";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { parseBooking } from "@/lib/appointments/booking";
import { getAppointmentRepo } from "@/lib/appointments/repo";
import { sendOwnerEmail, emailConfig } from "@/lib/appointments/email";

export interface BookState {
  ok: boolean;
  message: string;
  errors?: Record<string, string>;
  summary?: { dropoff: string; pickup: string; emailed: boolean; emailSetUp: boolean };
}

// Light spam protection: a hidden field bots fill in, and a cap per visitor per hour.
const hits = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3_600_000);
  recent.push(now);
  hits.set(ip, recent);
  return recent.length > 5;
}

export async function bookAppointmentAction(_prev: BookState | null, fd: FormData): Promise<BookState> {
  if (String(fd.get("website") ?? "")) return { ok: true, message: "Thanks!" };
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (tooMany(ip)) return { ok: false, message: "That's a lot of bookings. Give us a call or DM us instead." };

  const parsed = parseBooking(fd);
  if (!parsed.ok) return { ok: false, message: "A few things need fixing.", errors: parsed.errors };

  try {
    const repo = await getAppointmentRepo();
    const appt = await repo.create(parsed.booking);
    const mail = await sendOwnerEmail(appt);
    await repo.update(appt.id, mail.sent
      ? { email_sent_at: new Date().toISOString(), email_error: null }
      : { email_error: mail.error });
    revalidatePath("/admin/appointments");
    const { formatDate } = await import("@/lib/appointments/schedule");
    const { formatTime } = await import("@/lib/store-info");
    return {
      ok: true,
      message: "You're booked in.",
      summary: {
        dropoff: `${formatDate(appt.dropoff_date)} at ${formatTime(appt.dropoff_time)}`,
        pickup: appt.pickup_requested ? formatDate(appt.pickup_requested)
          : `${formatDate(appt.pickup_earliest)} to ${formatDate(appt.pickup_latest)}`,
        emailed: mail.sent,
        emailSetUp: emailConfig() !== null,
      },
    };
  } catch (e) {
    console.error("booking failed", e);
    return { ok: false, message: "Something went wrong saving your booking. Please try again, or call or DM the shop." };
  }
}
