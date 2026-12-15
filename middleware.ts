import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from './lib/adminAuth';
import { getSupabaseClientConfig } from './lib/supabase';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Admin authentication gate
  if (pathname === '/admin/login') {
    const sessionToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    if (sessionToken && (await verifyAdminSessionToken(sessionToken))) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/admin')) {
    const sessionToken = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const isValid = await verifyAdminSessionToken(sessionToken);

    if (!isValid) {
      const loginUrl = new URL('/admin/login', request.url);
      if (pathname !== '/admin') {
        loginUrl.searchParams.set('from', pathname);
      }
      return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
  }

  // 2. Refresh Supabase customer session cookies on customer/account routes when auth cookies exist
  let response = NextResponse.next({ request });
  const hasSupabaseAuthCookie = request.cookies.getAll().some((c) => c.name.startsWith('sb-'));
  if (!hasSupabaseAuthCookie) {
    return response;
  }

  const { url, anonKey, configured } = getSupabaseClientConfig();
  if (!configured) {
    return response;
  }

  try {
    const supabase = createServerClient(url, anonKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    });
    await supabase.auth.getUser();
  } catch {
    // Never block guest/storefront navigation if auth refresh fails
  }

  return response;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/account/:path*',
    '/checkout',
    '/api/account/:path*',
    '/api/orders/:path*',
  ],
};
