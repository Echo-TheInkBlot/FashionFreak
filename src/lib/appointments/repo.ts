import "server-only";
import { randomUUID } from "node:crypto";
import type { Appointment, AppointmentStatus, BookingInput } from "./booking";

export interface AppointmentRepo {
  create(b: BookingInput): Promise<Appointment>;
  list(): Promise<Appointment[]>;
  update(id: string, patch: Partial<Pick<Appointment, "status" | "email_sent_at" | "email_error">>): Promise<Appointment>;
}

/** Demo mode: kept in server memory, like the demo inventory. */
function memoryAppointments(): AppointmentRepo {
  const g = globalThis as unknown as { __ffAppointments?: Appointment[] };
  const rows = (g.__ffAppointments ??= []);
  return {
    async create(b) {
      const a: Appointment = { ...b, id: randomUUID(), created_at: new Date().toISOString(), status: "requested", email_sent_at: null, email_error: null };
      rows.unshift(a);
      return a;
    },
    list: async () => [...rows],
    async update(id, patch) {
      const a = rows.find((r) => r.id === id);
      if (!a) throw new Error("Appointment not found");
      Object.assign(a, patch);
      return a;
    },
  };
}

/** Customers aren't logged in, so bookings are written with the service-role key on the server. Staff read them under RLS. */
async function supabaseAppointments(): Promise<AppointmentRepo> {
  const { supabaseAdmin } = await import("../supabase/server");
  const db = supabaseAdmin();
  const one = async <T,>(q: PromiseLike<{ data: T | null; error: { message: string } | null }>) => {
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data as T;
  };
  return {
    create: (b) => one(db.from("appointments").insert(b).select("*").single()),
    list: () => one(db.from("appointments").select("*").order("dropoff_date", { ascending: true }).order("dropoff_time").limit(500)),
    update: (id, patch) => one(db.from("appointments").update(patch).eq("id", id).select("*").single()),
  };
}

export async function getAppointmentRepo(): Promise<AppointmentRepo> {
  const ready = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
  return ready ? supabaseAppointments() : memoryAppointments();
}

export type { AppointmentStatus };
