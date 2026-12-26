import { cookies } from "next/headers";
import { COOKIE, checkPassword, clearFailures, configured, createToken, isAdmin, recordFailure, sameOrigin, throttled } from "@/lib/server/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  return Response.json({ email: (await isAdmin()) ? process.env.ADMIN_EMAIL : null });
}

export async function POST(request: Request) {
  if (!sameOrigin(request)) return Response.json({ error: "Forbidden" }, { status: 403 });
  if (!configured())
    return Response.json({ error: "Admin login is not configured. Run `npm run setup`, then restart the server." }, { status: 503 });
  const key = request.headers.get("x-forwarded-for")?.split(",")[0] ?? "local";
  if (throttled(key)) return Response.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  const { email, password } = await request.json().catch(() => ({}));
  if (typeof email !== "string" || typeof password !== "string" || !checkPassword(email, password)) {
    recordFailure(key);
    return Response.json({ error: "Wrong email or password." }, { status: 401 });
  }
  clearFailures(key);
  const token = createToken();
  const secure = request.headers.get("x-forwarded-proto") === "https" || new URL(request.url).protocol === "https:";
  (await cookies()).set(COOKIE, token.value, { httpOnly: true, sameSite: "strict", secure, path: "/", maxAge: token.maxAge });
  return Response.json({ ok: true });
}

export async function DELETE() {
  (await cookies()).delete(COOKIE);
  return Response.json({ ok: true });
}
