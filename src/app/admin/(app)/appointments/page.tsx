import { getAppointmentRepo } from "@/lib/appointments/repo";
import { emailConfig } from "@/lib/appointments/email";
import { serviceName } from "@/lib/appointments/services";
import { formatDate, shopNow } from "@/lib/appointments/schedule";
import { formatTime } from "@/lib/store-info";
import { APPOINTMENT_STATUSES } from "@/lib/appointments/booking";
import { setAppointmentStatusAction } from "@/app/admin/appointment-actions";

export const metadata = { title: "Appointments" };

const LABEL: Record<string, string> = { requested: "Requested", confirmed: "Confirmed", ready: "Ready for pick-up", picked_up: "Picked up", cancelled: "Cancelled" };

export default async function Appointments({ searchParams }: { searchParams: Promise<{ show?: string }> }) {
  const { show } = await searchParams;
  const all = await (await getAppointmentRepo()).list();
  const open = all.filter((a) => a.status !== "picked_up" && a.status !== "cancelled");
  const rows = (show === "all" ? all : open).sort((a, b) => (a.dropoff_date + a.dropoff_time).localeCompare(b.dropoff_date + b.dropoff_time));
  const today = shopNow().date;
  const email = emailConfig();

  return (
    <div className="grid gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-5xl">Appointments</h1>
        <a href={show === "all" ? "/admin/appointments" : "/admin/appointments?show=all"} className="font-bold underline">
          {show === "all" ? "Show open only" : "Show all, including picked up"}
        </a>
      </div>
      <p className={`rounded-2xl border-2 border-ink px-4 py-3 font-semibold ${email ? "bg-cream" : "bg-sun"}`}>
        {email ? `New bookings are emailed to ${email.to}.` : "Owner email isn't set up yet: set OWNER_EMAIL and RESEND_API_KEY. Bookings still show here."}
      </p>
      {rows.length === 0 ? <p className="font-semibold">No {show === "all" ? "" : "open "}appointments.</p> : (
        <ul className="grid gap-4">
          {rows.map((a) => (
            <li key={a.id} className={`grid gap-3 rounded-3xl border-[3px] border-ink p-5 md:grid-cols-[1fr_auto] ${a.dropoff_date === today ? "bg-sun" : "bg-cream"}`}>
              <div className="min-w-0">
                <p className="font-display text-2xl">{a.name} · {a.services.map(serviceName).join(", ")}</p>
                <p className="mt-1 font-bold">
                  Drop-off {formatDate(a.dropoff_date)} at {formatTime(a.dropoff_time)}{a.dropoff_date === today && " (today)"}
                  {" · "}Pick-up {a.pickup_requested ? `${formatDate(a.pickup_requested)} (asked for more time)` : `${formatDate(a.pickup_earliest)} to ${formatDate(a.pickup_latest)}`}
                </p>
                {a.needs_try_on && <p className="mt-1 font-bold text-lip">Needs a try-on at drop-off</p>}
                <p className="mt-2 whitespace-pre-wrap break-words">{a.details}</p>
                <p className="mt-2 text-sm font-semibold">
                  <a className="underline" href={`mailto:${a.email}`}>{a.email}</a>{a.phone && <> · <a className="underline" href={`tel:${a.phone}`}>{a.phone}</a></>}
                  {" · "}{a.email_sent_at ? "Emailed to owner" : `Not emailed${a.email_error ? `: ${a.email_error}` : ""}`}
                </p>
              </div>
              <form action={setAppointmentStatusAction} className="flex flex-wrap items-center gap-2 self-start">
                <input type="hidden" name="id" value={a.id} />
                <label className="sr-only" htmlFor={`st-${a.id}`}>Status</label>
                <select key={a.status} id={`st-${a.id}`} name="status" defaultValue={a.status} className="rounded-2xl border-[3px] border-ink bg-cream px-3 py-2 font-bold">
                  {APPOINTMENT_STATUSES.map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}
                </select>
                <button className="rounded-2xl border-[3px] border-ink bg-sun px-4 py-2 font-bold shadow-[3px_3px_0_var(--color-ink)]">Update</button>
              </form>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
