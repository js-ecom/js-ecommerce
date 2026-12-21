import { NextRequest, NextResponse } from 'next/server';

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)'],
};

export async function middleware(req: NextRequest) {
  const url = req.nextUrl;
  const host = req.headers.get('host')?.split(':')[0] || 'localhost';

  // Forward host as tenant identifier to /[domain]/[[...slug]]
  url.pathname = `/${host}${url.pathname}`;
  return NextResponse.rewrite(url);
}
