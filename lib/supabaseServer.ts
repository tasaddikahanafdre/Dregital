import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { getSupabaseClientConfig } from './supabase';

export interface AuthenticatedCustomerUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  provider: string;
}

export async function createSupabaseServerClient() {
  const { url, anonKey, configured } = getSupabaseClientConfig();
  if (!configured) return null;

  const cookieStore = await cookies();
  return createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Server Component renders cannot mutate cookies; middleware handles session refresh
        }
      },
    },
  });
}

export async function getAuthenticatedCustomerUser(): Promise<AuthenticatedCustomerUser | null> {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) return null;
    const { data, error } = await supabase.auth.getUser();
    if (error || !data?.user) return null;

    const u = data.user;
    const meta = (u.user_metadata || {}) as Record<string, any>;
    const appMeta = (u.app_metadata || {}) as Record<string, any>;
    return {
      id: u.id,
      email: (u.email || meta.email || '').trim().toLowerCase(),
      fullName: (meta.full_name || meta.name || u.email?.split('@')[0] || 'Customer').trim(),
      avatarUrl: meta.avatar_url || meta.picture || null,
      provider: appMeta.provider || 'email',
    };
  } catch {
    return null;
  }
}
