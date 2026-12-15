import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";
export function sign(value: string) {
  const secret = process.env.SESSION_KEY;
  if (!secret || secret.length < 32) throw Error("Configure SESSION_KEY");
  return createHmac("sha256", secret).update(value).digest("hex");
}
export function equal(a: string, b: string) {
  return timingSafeEqual(Buffer.from(sign(a)), Buffer.from(sign(b)));
}
export const token = (expiry: string) =>
  expiry + "." + sign("oficina:" + expiry + ":" + process.env.ADMIN_PASSWORD);
export async function admin() {
  const raw = (await cookies()).get("oficina")?.value || "";
  const expiry = raw.split(".")[0];
  return Number(expiry) > Date.now() && equal(raw, token(expiry));
}
