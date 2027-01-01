import { NextRequest, NextResponse } from 'next/server';

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico|validation-key.txt).*)'],
};

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  const BYPASS_PREFIXES = [
    "/_next",
    "/api",
    "/pricing",
    "/privacy",
    "/terms",
    "/embed",
    "/favicon.ico",
    "/validation-key.txt",
  ];

  if (
    BYPASS_PREFIXES.some(
      (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
    )
  ) {
    return NextResponse.next();
  }

  const url = req.nextUrl.clone();
  const rawHost = req.headers.get("host")?.split(":")[0] || "localhost";
  const tenantDomain =
    rawHost === "jsecommerce.vercel.app" || rawHost.endsWith(".vercel.app")
      ? (process.env.NEXT_PUBLIC_DEFAULT_STORE_DOMAIN || "js-hardware-store")
      : rawHost;

  // Forward tenant identifier to /[domain]/[[...slug]]
  url.pathname = `/${tenantDomain}${pathname}`;
  return NextResponse.rewrite(url);
}