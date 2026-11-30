// Emails the owner about each new booking, through Resend (resend.com).
// Settings: OWNER_EMAIL (where bookings go), RESEND_API_KEY, and optionally APPOINTMENTS_FROM_EMAIL.
import type { Appointment } from "./booking";
import { serviceName } from "./services";
import { formatDate } from "./schedule";
import { formatTime } from "../store-info";

export interface EmailConfig { apiKey: string; to: string; from: string }

export function emailConfig(env: Record<string, string | undefined> = process.env): EmailConfig | null {
  const apiKey = env.RESEND_API_KEY?.trim();
  const to = env.OWNER_EMAIL?.trim();
  if (!apiKey || !to) return null;
  return { apiKey, to, from: env.APPOINTMENTS_FROM_EMAIL?.trim() || "Fashion Freak bookings <onboarding@resend.dev>" };
}

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function ownerEmail(a: Appointment): { subject: string; text: string; html: string } {
  const services = a.services.map(serviceName).join(", ");
  const pickup = a.pickup_requested
    ? `${formatDate(a.pickup_requested)} (customer asked for more time)`
    : `${formatDate(a.pickup_earliest)} to ${formatDate(a.pickup_latest)}`;
  const rows: [string, string][] = [
    ["Name", a.name],
    ["Email", a.email],
    ["Phone", a.phone ?? "not given"],
    ["Services", services],
    ["Drop-off", `${formatDate(a.dropoff_date)} at ${formatTime(a.dropoff_time)}`],
    ["Needs a try-on", a.needs_try_on ? "Yes, allow time for fitting" : "No"],
    ["Pick-up", pickup],
    ["What they want", a.details],
  ];
  const subject = `New booking: ${services} · ${a.name} · drop-off ${formatDate(a.dropoff_date)} ${formatTime(a.dropoff_time)}`;
  const text = rows.map(([k, v]) => `${k}: ${v}`).join("\n") + "\n\nReply to this email to reach the customer.";
  const html = `<h2>New service booking</h2><table cellpadding="6">${rows
    .map(([k, v]) => `<tr><td><b>${esc(k)}</b></td><td>${esc(v).replace(/\n/g, "<br>")}</td></tr>`).join("")}</table>
    <p>Reply to this email to reach the customer.</p>`;
  return { subject, text, html };
}

/** Sends the owner email. Never throws: returns what happened so the booking is kept either way. */
export async function sendOwnerEmail(a: Appointment, cfg: EmailConfig | null = emailConfig(), fetchImpl: typeof fetch = fetch):
  Promise<{ sent: true } | { sent: false; error: string }> {
  if (!cfg) return { sent: false, error: "Email not set up yet (OWNER_EMAIL / RESEND_API_KEY)" };
  const { subject, text, html } = ownerEmail(a);
  try {
    const res = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${cfg.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: cfg.from, to: [cfg.to], reply_to: a.email, subject, text, html }),
    });
    if (!res.ok) return { sent: false, error: `Email service said ${res.status}: ${(await res.text()).slice(0, 200)}` };
    return { sent: true };
  } catch (e) {
    return { sent: false, error: e instanceof Error ? e.message : "Email failed" };
  }
}
