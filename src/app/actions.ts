"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { db } from "../lib/db";
import { admin, equal, token } from "../lib/auth";
import {
  valid,
  parse,
  locked,
  reserve,
  weekday,
  schedule,
  slots,
  today,
} from "../lib/agenda.mjs";
const val = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
export async function login(f: FormData) {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw || pw.length < 12 || !equal(pw, val(f, "password"))) {
    await new Promise((r) => setTimeout(r, 900));
    redirect("/admin?erro=senha");
  }
  (await cookies()).set("oficina", token(String(Date.now() + 28800000)), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 28800,
    secure: process.env.COOKIE_SECURE === "true",
  });
  redirect("/admin");
}
export async function logout() {
  (await cookies()).delete("oficina");
  redirect("/admin");
}
export async function availableTimes(id: number, day: string) {
  if (
    typeof day !== "string" ||
    !valid(day) ||
    day < today() ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 2147483647
  )
    return null;
  const service = await db.service.findFirst({ where: { id, active: true } });
  if (!service) return null;
  const { hours, jobs } = await schedule(db, day);
  return { service, times: slots(day, service.duration, hours, jobs) };
}

export async function book(f: FormData) {
  const result = await confirmBooking(f);
  if (result.error === "dados") redirect("/agendar?erro=dados");
  if (result.error === "ocupado")
    redirect(
      "/agendar?id=" + result.id + "&day=" + result.day + "&erro=ocupado",
    );
  redirect("/agendar?ok=" + result.id);
}

export async function confirmBooking(f: FormData) {
  const get = (k: string) => val(f, k);
  const data = {
    day: get("day"),
    start: Number(get("start")),
    customer: get("customer"),
    phone: get("phone").replace(/\D/g, ""),
    car: get("car"),
    year: Number(get("year")),
    plate: get("plate"),
    notes: get("notes"),
  };
  const id = Number(get("id"));
  if (
    !valid(data.day) ||
    !Number.isSafeInteger(id) ||
    id < 1 ||
    id > 2147483647 ||
    !data.customer ||
    !data.car ||
    !/^\d{10,11}$/.test(data.phone) ||
    !Number.isInteger(data.year) ||
    data.year < 1900 ||
    data.year > 2100 ||
    Object.values(data).some((v) => String(v).length > 500)
  )
    return { error: "dados" } as const;
  const result = await reserve(
    db,
    id,
    { cents: Number(get("cents")), duration: Number(get("duration")) },
    data,
  );
  if (!result) return { error: "ocupado", id, day: data.day } as const;
  return { error: null, id: result.id } as const;
}
export async function update(f: FormData) {
  if (!(await admin())) redirect("/admin");
  const get = (k: string) => val(f, k),
    day = get("day"),
    action = get("action");
  if (!valid(day)) redirect("/admin");
  const url = "/admin?day=" + day;
  const ranges = get("ranges").replace(/\s/g, "");
  if (action === "hours") {
    try {
      parse(ranges);
    } catch {
      redirect(url + "&erro=intervalo");
    }
  }
  const duration = Number(get("duration")),
    cents = Math.round(Number(get("price")) * 100),
    name = get("name");
  if (
    action === "service" &&
    (!name ||
      name.length > 90 ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 720 ||
      !Number.isSafeInteger(cents) ||
      cents < 0 ||
      cents > 100000000)
  )
    redirect(url + "&erro=servico");
  try {
    await locked(db, async (tx: Prisma.TransactionClient) => {
      if (action === "cancel")
        await tx.booking.deleteMany({ where: { id: get("id"), day } });
      if (action === "reset")
        await tx.hours.deleteMany({ where: { key: day } });
      if (action === "hours") {
        const key = get("scope") === "week" ? weekday(day) : day;
        await tx.hours.upsert({
          where: { key },
          create: { key, ranges },
          update: { ranges },
        });
      }
      if (action === "service") {
        const data = { name, cents, duration, active: f.has("active") };
        if (get("id"))
          await tx.service.update({ where: { id: Number(get("id")) }, data });
        else {
          const row = await tx.service.aggregate({ _max: { id: true } });
          await tx.service.create({
            data: { ...data, id: (row._max.id ?? 0) + 1 },
          });
        }
      }
    });
  } catch {
    redirect(url + "&erro=salvar");
  }
  redirect(url + "&saved=1");
}
