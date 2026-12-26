import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

export const COOKIE = "admin_session";
const HOURS = 8;

export function configured() {
  return Boolean(process.env.ADMIN_EMAIL && (process.env.ADMIN_PASSWORD?.length ?? 0) >= 8 && (process.env.SESSION_SECRET?.length ?? 0) >= 32);
}

/** The signature covers the password, so changing it ends every existing session. */
const sign = (value: string) =>
  createHmac("sha256", `${process.env.SESSION_SECRET}:${process.env.ADMIN_PASSWORD}`).update(value).digest("base64url");

const same = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function checkPassword(email: string, password: string) {
  const okEmail = same(email.trim().toLowerCase(), process.env.ADMIN_EMAIL!.toLowerCase());
  const okPassword = same(password, process.env.ADMIN_PASSWORD!);
  return okEmail && okPassword;
}

export function createToken() {
  const expires = String(Date.now() + HOURS * 3600_000);
  return { value: `${expires}.${sign(expires)}`, maxAge: HOURS * 3600 };
}

export async function isAdmin() {
  if (!configured()) return false;
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token) return false;
  const [expires, signature] = token.split(".");
  return Boolean(signature) && same(signature, sign(expires)) && Number(expires) > Date.now();
}

export function sameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin) return true;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

const failures = new Map<string, { count: number; until: number }>();

export function throttled(key: string) {
  const f = failures.get(key);
  return Boolean(f && f.count >= 5 && f.until > Date.now());
}

export function recordFailure(key: string) {
  const f = failures.get(key);
  const count = f && f.until > Date.now() ? f.count + 1 : 1;
  failures.set(key, { count, until: Date.now() + 15 * 60_000 });
}

export const clearFailures = (key: string) => failures.delete(key);
