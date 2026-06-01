// middleware.ts
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const accessToken = request.cookies.get('accessToken')?.value;
  const userRole = request.cookies.get('userRole')?.value;
  const { pathname } = request.nextUrl;

  // Public routes
  if (['/login', '/register', '/'].includes(pathname) || pathname.startsWith('/register/')) {
    return NextResponse.next();
  }

  // Protected routes
  if (!accessToken) {
    return NextResponse.redirect(new URL('/login', request.url));
  }

  // Role enforcement
  if (pathname.startsWith('/candidate') && userRole !== 'candidate') {
    return NextResponse.redirect(new URL('/hr/dashboard', request.url));
  }
  if (pathname.startsWith('/hr') && userRole !== 'hr') {
    return NextResponse.redirect(new URL('/candidate/jobs', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/candidate/:path*', '/hr/:path*', '/login', '/register/:path*'],
};