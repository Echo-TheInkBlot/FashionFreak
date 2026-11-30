import type { Metadata } from "next";
import Link from "next/link";
import { STORE, formatTime, fullAddress, mapsUrl, openStatus } from "@/lib/store-info";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "About & visit" };

export default function About() {
  const status = openStatus();
  const todayIdx = new Date(new Date().toLocaleString("en-US", { timeZone: STORE.timezone })).getDay();

  return (
    <div className="mx-auto max-w-5xl px-4 pt-12">
      <h1 className="drip-title text-[clamp(48px,8vw,104px)]">Our story</h1>
      <div className="mt-10 grid gap-10 md:grid-cols-[1.3fr_1fr] items-start">
        <div className="space-y-5 text-lg">
          {/* Placeholder copy: replace with the owner's own words. */}
          <p className="rounded-[28px_28px_28px_8px] bg-ink px-6 py-5 font-semibold text-blush">
            Fashion Freak opened on Oliver in {STORE.opened} with one idea: Wichita deserved a thrift store where the weird
            stuff isn&apos;t buried in the back. It is the whole point.
          </p>
          <p>
            We&apos;re an all-alternative thrift and consignment shop. Gothic, hippie, rave, festival and costume clothing,
            all under one roof, in sizes {STORE.sizes}. Everything is secondhand, handmade, or consigned by people in the
            community, so the racks change all the time.
          </p>
          <p>
            Come as you are, take your time, try on the loud thing. Nobody here will tell you it&apos;s too much.
          </p>
          <p className="text-sm font-bold uppercase tracking-wider">This page uses placeholder copy until the owner shares her story.</p>
        </div>
        <div className="grid gap-5">
          {[
            ["Thrift", "Hand-picked secondhand pieces, new every week."],
            ["Consign", "Bring us your best freak gear and earn when it sells."],
            ["Donate", "Clean out your closet, keep it out of the landfill."],
          ].map(([t, d], i) => (
            <div key={t} className={`rounded-3xl border-[3px] border-ink p-5 shadow-[5px_5px_0_var(--color-ink)] ${["bg-sun", "bg-blush", "bg-orange"][i]}`}>
              <h2 className="font-display text-3xl">{t}</h2>
              <p className="mt-1 font-semibold">{d}</p>
            </div>
          ))}
          <Link href="/contact" className="font-bold underline underline-offset-4">Ask about consigning</Link>
        </div>
      </div>
      <section id="visit" aria-labelledby="visit-title" className="mt-16 scroll-mt-40">
        <h2 id="visit-title" className="font-display text-[clamp(40px,6vw,72px)] leading-none">Come visit</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-2">
          <div className="grid gap-6 content-start">
            <div className="rounded-[28px] border-[3px] border-ink bg-sun p-6 shadow-[5px_5px_0_var(--color-ink)]">
              <h3 className="text-sm font-bold uppercase tracking-wider">Address</h3>
              <p className="mt-1 font-display text-3xl leading-tight">{STORE.address.street}</p>
              <p className="font-bold">{STORE.address.city}, {STORE.address.state} {STORE.address.zip}</p>
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="mt-4 inline-block rounded-full border-[3px] border-ink bg-ink px-4 py-2 font-bold text-sun">
                Get directions
              </a>
            </div>
            <div className="rounded-[28px] border-[3px] border-ink bg-blush p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-bold uppercase tracking-wider">Hours</h3>
                <span className={`rounded-full border-2 border-ink px-3 py-1 text-sm font-bold ${status.open ? "bg-violet text-cream" : "bg-cream"}`}>{status.label}</span>
              </div>
              <table className="mt-3 w-full tabular-nums">
                <tbody>
                  {[1, 2, 3, 4, 5, 6, 0].map((i) => {
                    const h = STORE.hours[i];
                    const today = i === todayIdx;
                    return (
                      <tr key={h.day} className={today ? "font-bold" : ""} aria-current={today ? "date" : undefined}>
                        <th scope="row" className="py-1 text-left font-semibold">{h.day}{today && " (today)"}</th>
                        <td className="py-1 text-right">{h.open && h.close ? `${formatTime(h.open)} – ${formatTime(h.close)}` : "Closed"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          <div className="relative isolate min-h-80 overflow-hidden rounded-[28px] border-[3px] border-ink bg-violet">
            <div className="lava" aria-hidden><i /><i /><i /></div>
            <div className="relative z-10 flex h-full flex-col items-center justify-center gap-3 p-8 text-center">
              <p className="font-display text-4xl text-sun [-webkit-text-stroke:1.5px_var(--color-ink)] [paint-order:stroke_fill]">Map goes here</p>
              <p className="font-semibold text-ink bg-blush rounded-2xl px-4 py-2">Placeholder. We&apos;ll embed a real map for launch.</p>
              <a href={mapsUrl} target="_blank" rel="noreferrer" className="font-bold underline underline-offset-4">Open {fullAddress} in Google Maps</a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
