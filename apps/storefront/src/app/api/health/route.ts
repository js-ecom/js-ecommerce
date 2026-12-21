import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    platform: "vercel",
    storeId: process.env.NEXT_PUBLIC_DEFAULT_STORE_ID ?? "js-hardware-store",
    piSandbox: process.env.NEXT_PUBLIC_PI_SANDBOX_MODE === "true",
  });
}
