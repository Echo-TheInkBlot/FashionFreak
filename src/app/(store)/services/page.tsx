import type { Metadata } from "next";
import { BookingForm } from "@/components/BookingForm";
import { SERVICES } from "@/lib/appointments/services";

export const metadata: Metadata = {
  title: "Repairs & services",
  description: "Repairs, alterations, steam pressing, heat-pressed lettering and embroidery at Fashion Freak in Wichita. Book a drop-off online.",
};

const STEPS = [
  { title: "Book a drop-off", text: "Pick a day and time below and tell us what you want done." },
  { title: "Bring it in", text: "Drop it at the shop on Oliver. Need something sized? Try it on and we'll pin it." },
  { title: "Pick it up", text: "Ready in 2 to 3 business days, or later if you ask for more time." },
];

export default async function Services({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  return (
    <div className="mx-auto max-w-6xl px-4 pt-12">
      <h1 className="drip-title text-[clamp(44px,8vw,104px)]">Fix me, fit me, press me</h1>
      <p className="mt-6 max-w-2xl rounded-[28px_28px_28px_8px] bg-ink px-5 py-4 text-lg font-semibold text-blush">
        Busted strap? Hem dragging? Big night coming up? We patch, stitch, alter, press and personalize, so your
        favorite pieces keep showing off.
      </p>

      <section aria-labelledby="svc-h" className="mt-12">
        <h2 id="svc-h" className="sr-only">Services</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => (
            <li key={s.id} className="rounded-3xl border-[3px] border-ink bg-cream p-5 shadow-[4px_4px_0_var(--color-ink)]">
              <h3 className="font-display text-2xl">{s.name}</h3>
              <p className="mt-1 font-semibold">{s.blurb}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="how-h" className="mt-14">
        <h2 id="how-h" className="drip-title text-[clamp(36px,5vw,60px)]">How it works</h2>
        <ol className="mt-6 grid gap-4 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-4 rounded-3xl border-[3px] border-ink bg-sun p-5">
              <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-ink font-display text-xl text-sun">{i + 1}</span>
              <div><h3 className="font-bold">{s.title}</h3><p>{s.text}</p></div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="book-h" className="mt-14 max-w-3xl">
        <h2 id="book-h" className="drip-title text-[clamp(36px,5vw,60px)]">Book a drop-off</h2>
        <div className="mt-6"><BookingForm preselect={service} /></div>
      </section>
    </div>
  );
}
