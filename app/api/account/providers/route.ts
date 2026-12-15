import { NextResponse } from 'next/server';
import { getSupabaseClientConfig } from '@/lib/supabase';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const { url, anonKey, configured } = getSupabaseClientConfig();
    if (!configured) {
      return NextResponse.json({ google: false, email: false });
    }

    const res = await fetch(`${url}/auth/v1/settings`, {
      headers: { apikey: anonKey },
      cache: 'no-store',
    });
    if (!res.ok) {
      return NextResponse.json({ google: false, email: true });
    }

    const data = await res.json();
    return NextResponse.json({
      google: Boolean(data?.external?.google),
      email: Boolean(data?.external?.email),
    });
  } catch {
    return NextResponse.json({ google: false, email: true });
  }
}
