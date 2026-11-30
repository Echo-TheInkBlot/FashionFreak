import { describe, expect, it, vi } from "vitest";
import { addBusinessDays, dropoffProblem, dropoffSlots, pickupWindow, weekday } from "@/lib/appointments/schedule";
import { parseBooking, type Appointment } from "@/lib/appointments/booking";
import { emailConfig, ownerEmail, sendOwnerEmail } from "@/lib/appointments/email";

// Monday 2026-11-30, 9:00 AM in Wichita (shop opens 12:30 on Mondays).
const NOW = new Date("2026-11-30T15:00:00Z");

describe("schedule rules", () => {
  it("knows the weekday of a date", () => {
    expect(weekday("2026-11-30")).toBe(1);
    expect(weekday("2026-12-06")).toBe(0);
  });
  it("counts business days as the days the shop is open, skipping Sundays", () => {
    expect(addBusinessDays("2026-12-04", 2)).toBe("2026-12-07"); // Fri + 2 = Mon (Sat, skip Sun, Mon)
    expect(addBusinessDays("2026-12-04", 3)).toBe("2026-12-08");
    expect(pickupWindow("2026-11-30")).toEqual({ earliest: "2026-12-02", latest: "2026-12-03" });
  });
  it("offers 30-minute drop-offs while open, none on Sundays", () => {
    const mon = dropoffSlots("2026-11-30");
    expect(mon[0]).toBe("12:30");
    expect(mon.at(-1)).toBe("19:30");
    expect(dropoffSlots("2026-12-01")[0]).toBe("12:00");
    expect(dropoffSlots("2026-12-06")).toEqual([]);
  });
  it("rejects past dates, Sundays, made-up times and times too soon", () => {
    expect(dropoffProblem("2026-11-29", "13:00", NOW)).toMatch(/passed/);
    expect(dropoffProblem("2026-12-06", "13:00", NOW)).toMatch(/closed on Sunday/);
    expect(dropoffProblem("2026-12-01", "08:00", NOW)).toMatch(/listed/);
    expect(dropoffProblem("2027-06-01", "13:00", NOW)).toMatch(/within/);
    expect(dropoffProblem("2026-11-30", "13:00", NOW)).toBeNull();
    expect(dropoffProblem("2026-11-30", "13:00", new Date("2026-11-30T18:45:00Z"))).toMatch(/too soon/); // 12:45 PM
  });
});

function form(over: Record<string, string | string[]> = {}) {
  const base: Record<string, string | string[]> = {
    name: "Raven", email: "Raven@Example.com", phone: "316-555-0100", services: ["repair", "pressing"],
    details: "Fix the strap on my corset and press my prom dress", dropoff_date: "2026-12-01", dropoff_time: "14:30",
  };
  const fd = new FormData();
  for (const [k, v] of Object.entries({ ...base, ...over })) for (const x of [v].flat()) fd.append(k, x);
  return fd;
}

describe("parseBooking", () => {
  it("accepts a good booking and works out pick-up", () => {
    const r = parseBooking(form({ needs_try_on: "on" }), NOW);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.booking).toMatchObject({
      email: "raven@example.com", services: ["repair", "pressing"], needs_try_on: true,
      pickup_earliest: "2026-12-03", pickup_latest: "2026-12-04", pickup_requested: null,
    });
  });
  it("lists every problem at once", () => {
    const r = parseBooking(form({ name: "", email: "nope", services: [], details: "", dropoff_date: "2026-12-06" }), NOW);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.errors).sort()).toEqual(["details", "dropoff", "email", "name", "services"]);
  });
  it("ignores unknown services", () => {
    const r = parseBooking(form({ services: ["tattoo"] }), NOW);
    expect(r.ok).toBe(false);
  });
  it("lets customers ask for a later pick-up, but only later than the usual window", () => {
    const later = parseBooking(form({ more_time: "on", pickup_requested: "2026-12-15" }), NOW);
    expect(later.ok && later.booking.pickup_requested).toBe("2026-12-15");
    const tooSoon = parseBooking(form({ more_time: "on", pickup_requested: "2026-12-03" }), NOW);
    expect(tooSoon.ok).toBe(false);
  });
});

const appt: Appointment = {
  id: "a1", created_at: "2026-11-30T15:00:00Z", status: "requested", email_sent_at: null, email_error: null,
  name: "Raven <script>", email: "raven@example.com", phone: null, services: ["embroidery"], details: "Name on jacket\nin pink",
  needs_try_on: false, dropoff_date: "2026-12-01", dropoff_time: "14:30", pickup_earliest: "2026-12-03", pickup_latest: "2026-12-04", pickup_requested: null,
};

describe("owner email", () => {
  it("is off until both the owner address and the API key are set", () => {
    expect(emailConfig({})).toBeNull();
    expect(emailConfig({ OWNER_EMAIL: "owner@shop.test" })).toBeNull();
    expect(emailConfig({ OWNER_EMAIL: "owner@shop.test", RESEND_API_KEY: "k" })).toMatchObject({ to: "owner@shop.test" });
  });
  it("includes the details and escapes customer text in the HTML", () => {
    const m = ownerEmail(appt);
    expect(m.subject).toContain("Embroidery");
    expect(m.text).toContain("Drop-off: Tue, Dec 1 at 2:30 PM");
    expect(m.html).toContain("Raven &lt;script&gt;");
    expect(m.html).not.toContain("<script>");
  });
  it("sends to the owner with reply-to set to the customer", async () => {
    const fetchImpl = vi.fn(async () => new Response("{}", { status: 200 }));
    const r = await sendOwnerEmail(appt, { apiKey: "k", to: "owner@shop.test", from: "x@y.z" }, fetchImpl as unknown as typeof fetch);
    expect(r.sent).toBe(true);
    const body = JSON.parse((fetchImpl.mock.calls[0] as unknown as [string, RequestInit])[1].body as string);
    expect(body).toMatchObject({ to: ["owner@shop.test"], reply_to: "raven@example.com" });
  });
  it("reports failures instead of throwing, so the booking is still kept", async () => {
    const fetchImpl = vi.fn(async () => new Response("bad key", { status: 401 }));
    expect(await sendOwnerEmail(appt, { apiKey: "k", to: "o@s.t", from: "x@y.z" }, fetchImpl as unknown as typeof fetch)).toMatchObject({ sent: false });
    expect(await sendOwnerEmail(appt, null)).toMatchObject({ sent: false });
  });
});
