import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";
export const revalidate = 0;

// Change or bump this version (or set NEXT_PUBLIC_APP_VERSION) whenever deploying new server/PWA changes
const APP_BUILD_VERSION =
  process.env.NEXT_PUBLIC_APP_VERSION ||
  process.env.VERCEL_GIT_COMMIT_SHA ||
  "2026.11.28-v3";

export async function GET() {
  return NextResponse.json(
    {
      version: APP_BUILD_VERSION,
      timestamp: Date.now(),
    },
    {
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, proxy-revalidate",
        Pragma: "no-cache",
        Expires: "0",
      },
    }
  );
}
