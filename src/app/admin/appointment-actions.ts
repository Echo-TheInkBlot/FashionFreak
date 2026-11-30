"use server";
import { revalidatePath } from "next/cache";
import { getStaff } from "@/lib/inventory/server-repo";
import { getAppointmentRepo } from "@/lib/appointments/repo";
import { APPOINTMENT_STATUSES, type AppointmentStatus } from "@/lib/appointments/booking";

export async function setAppointmentStatusAction(fd: FormData) {
  if (!(await getStaff())) throw new Error("Please log in as staff");
  const id = String(fd.get("id") ?? "");
  const status = String(fd.get("status") ?? "") as AppointmentStatus;
  if (!APPOINTMENT_STATUSES.includes(status)) throw new Error("Unknown status");
  await (await getAppointmentRepo()).update(id, { status });
  revalidatePath("/admin/appointments");
}
