import { cookies, headers } from "next/headers";
import { resolveTimeZone, TIME_ZONE_COOKIE } from "@/lib/time";

export async function getRequestTimeZone() {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);

  return resolveTimeZone(
    cookieStore.get(TIME_ZONE_COOKIE)?.value,
    // Vercel's estimate covers the first request, before the cookie exists.
    headerStore.get("x-vercel-ip-timezone")
  );
}
