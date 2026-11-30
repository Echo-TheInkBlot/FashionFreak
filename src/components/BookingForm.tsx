"use client";
import { startTransition, useActionState, useMemo, useState } from "react";
import { bookAppointmentAction, type BookState } from "@/app/(store)/services/actions";
import { SERVICES } from "@/lib/appointments/services";
import { addDays, dropoffSlots, formatDate, isOpenDay, MAX_DAYS_AHEAD, pickupWindow, shopNow, SLOT_MINUTES } from "@/lib/appointments/schedule";
import { formatTime } from "@/lib/store-info";

const field = "w-full min-w-0 rounded-2xl border-[3px] border-ink bg-cream px-4 py-3 font-semibold";
const label = "mb-1.5 block text-sm font-bold uppercase tracking-wider";

function Err({ msg, id }: { msg?: string; id: string }) {
  return msg ? <p id={id} className="mt-1.5 text-sm font-bold text-lip">{msg}</p> : null;
}

export function BookingForm({ preselect }: { preselect?: string }) {
  const [state, action, pending] = useActionState<BookState | null, FormData>(bookAppointmentAction, null);
  const today = shopNow().date;
  const [date, setDate] = useState("");
  const [moreTime, setMoreTime] = useState(false);
  const slots = useMemo(() => {
    if (!date) return [];
    const now = shopNow();
    return dropoffSlots(date).filter((t) => date !== now.date || t > now.time);
  }, [date]);
  const window = date && isOpenDay(date) ? pickupWindow(date) : null;
  const e = state?.errors ?? {};

  if (state?.ok && state.summary) {
    const s = state.summary;
    return (
      <div role="status" className="rounded-[28px] border-[3px] border-ink bg-violet p-8 text-cream shadow-[6px_6px_0_var(--color-ink)]">
        <p className="font-display text-4xl">You&apos;re booked in, gorgeous.</p>
        <p className="mt-3 text-lg font-semibold">Drop-off: {s.dropoff}<br />Ready to pick up: {s.pickup}</p>
        <p className="mt-3 font-semibold text-blush">
          {s.emailed ? "The shop has your request and will reach out if anything needs a chat."
            : s.emailSetUp ? "We saved your request but couldn't email the shop just now. Give us a call or DM to be sure."
            : "Demo site: the shop's email isn't connected yet, so this request wasn't sent anywhere."}
        </p>
      </div>
    );
  }

  return (
    <form noValidate
      // Submit by hand so the form keeps what was typed when something needs fixing.
      onSubmit={(ev) => { ev.preventDefault(); const fd = new FormData(ev.currentTarget); startTransition(() => action(fd)); }}
      className="relative grid gap-5 rounded-[28px] border-[3px] border-ink bg-blush p-6 shadow-[6px_6px_0_var(--color-ink)]">
      {state && !state.ok && <p role="alert" className="rounded-2xl bg-lip px-4 py-3 font-bold text-cream">{state.message}</p>}
      {/* Bots fill this in; people never see it. */}
      <div aria-hidden className="absolute -left-[9999px]"><label>Website<input name="website" tabIndex={-1} autoComplete="off" /></label></div>

      <fieldset className="min-w-0" aria-describedby="err-services">
        <legend className={label}>What do you need?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {SERVICES.map((s) => (
            <label key={s.id} className="flex items-start gap-3 rounded-2xl border-2 border-ink bg-cream p-3 font-semibold">
              <input type="checkbox" name="services" value={s.id} defaultChecked={preselect === s.id} className="mt-1 size-5 shrink-0 accent-ink" />
              <span>{s.name}</span>
            </label>
          ))}
        </div>
        <Err id="err-services" msg={e.services} />
      </fieldset>

      <div>
        <label htmlFor="b-details" className={label}>Tell us about the item(s) and what you want done</label>
        <textarea id="b-details" name="details" rows={4} required aria-describedby="err-details" className={field}
          placeholder="Black velvet dress: take up the hem 2 inches and fix the broken strap. Name on the back of a jacket in pink letters." />
        <Err id="err-details" msg={e.details} />
      </div>

      <label className="flex items-start gap-3 font-semibold">
        <input type="checkbox" name="needs_try_on" className="mt-1 size-5 shrink-0 accent-ink" />
        <span>Something needs sizing, so I&apos;ll try it on at drop-off. <span className="font-normal">(Plan on a few extra minutes so we can pin and fit you.)</span></span>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="b-date" className={label}>Drop-off day</label>
          <input id="b-date" name="dropoff_date" type="date" required min={today} max={addDays(today, MAX_DAYS_AHEAD)}
            value={date} onChange={(ev) => setDate(ev.target.value)} aria-describedby="err-dropoff b-hours" className={field} />
          <p id="b-hours" className="mt-1.5 text-sm">Monday to Saturday. Closed Sundays.</p>
        </div>
        <div>
          <label htmlFor="b-time" className={label}>Drop-off time</label>
          <select id="b-time" name="dropoff_time" required defaultValue="" disabled={!date} aria-describedby="err-dropoff" className={field}>
            <option value="" disabled>{!date ? "Pick a day first" : slots.length ? "Pick a time" : "Closed that day"}</option>
            {slots.map((t) => <option key={t} value={t}>{formatTime(t)}</option>)}
          </select>
        </div>
      </div>
      <Err id="err-dropoff" msg={e.dropoff} />
      <p className="text-sm">Drop-off slots are {SLOT_MINUTES} minutes.</p>

      <div className="rounded-2xl border-2 border-ink bg-cream p-4">
        <p className="font-bold">
          Pick-up: {window ? `${formatDate(window.earliest)} to ${formatDate(window.latest)}` : "2 to 3 business days after drop-off"}
        </p>
        <label className="mt-3 flex items-center gap-3 font-semibold">
          <input type="checkbox" name="more_time" checked={moreTime} onChange={(ev) => setMoreTime(ev.target.checked)} className="size-5 accent-ink" />
          I need more time before I pick up
        </label>
        {moreTime && (
          <div className="mt-3">
            <label htmlFor="b-pickup" className={label}>Pick-up date</label>
            <input id="b-pickup" name="pickup_requested" type="date" min={window ? addDays(window.latest, 1) : today}
              aria-describedby="err-pickup" className={field} />
          </div>
        )}
        <Err id="err-pickup" msg={e.pickup} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div><label htmlFor="b-name" className={label}>Your name</label>
          <input id="b-name" name="name" required autoComplete="name" aria-describedby="err-name" className={field} /><Err id="err-name" msg={e.name} /></div>
        <div><label htmlFor="b-email" className={label}>Email</label>
          <input id="b-email" name="email" type="email" required autoComplete="email" aria-describedby="err-email" className={field} /><Err id="err-email" msg={e.email} /></div>
        <div><label htmlFor="b-phone" className={label}>Phone (optional)</label>
          <input id="b-phone" name="phone" type="tel" autoComplete="tel" aria-describedby="err-phone" className={field} /><Err id="err-phone" msg={e.phone} /></div>
      </div>

      <button disabled={pending} className="wobble justify-self-start rounded-[40px_40px_40px_8px] border-[3px] border-ink bg-sun px-6 py-3 text-lg font-bold shadow-[4px_4px_0_var(--color-ink)] disabled:opacity-60">
        {pending ? "Booking…" : "Book it"}
      </button>
    </form>
  );
}
