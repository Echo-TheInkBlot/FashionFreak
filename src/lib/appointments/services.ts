export const SERVICES = [
  { id: "repair", name: "Repairs", blurb: "Hems, straps, buttons, clasps, zippers, patches and other little heartbreaks." },
  { id: "alterations", name: "Alterations", blurb: "Take it in, let it out, shorten it, make it fit like it was made for you." },
  { id: "pressing", name: "Steam pressing & de-linting", blurb: "Special-occasion pieces steamed, pressed and de-linted so they show up looking their best." },
  { id: "lettering", name: "Heat-pressed lettering", blurb: "Names, numbers, slogans, bad ideas. Pressed on to last." },
  { id: "embroidery", name: "Embroidery", blurb: "Stitched names, patches and custom designs." },
  { id: "dropoff", name: "Drop-off", blurb: "Leave your pieces with your contact info and what you want done, and we'll take it from there." },
] as const;

export type ServiceId = (typeof SERVICES)[number]["id"];
export const SERVICE_IDS = SERVICES.map((s) => s.id) as readonly ServiceId[];
export const serviceName = (id: ServiceId) => SERVICES.find((s) => s.id === id)!.name;
