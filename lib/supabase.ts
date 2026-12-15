import { createClient } from '@supabase/supabase-js';
import { createBrowserClient } from '@supabase/ssr';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || process.env.SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_ANON_KEY || '';
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY || '';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
  supabaseUrl.startsWith('https://') &&
  !supabaseUrl.includes('your-project') &&
  (supabaseAnonKey || supabaseServiceKey) &&
  !supabaseAnonKey.includes('your-anon-key')
);

export function getSupabaseClientConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || supabaseUrl;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || supabaseAnonKey;
  return {
    url,
    anonKey,
    configured: Boolean(
      url &&
      url.startsWith('https://') &&
      !url.includes('your-project') &&
      anonKey &&
      !anonKey.includes('your-anon-key')
    ),
  };
}

// Client-side cookie-backed auth client (@supabase/ssr)
export function getSupabaseAuthBrowserClient() {
  const { url, anonKey, configured } = getSupabaseClientConfig();
  if (!configured) return null;
  return createBrowserClient(url, anonKey);
}

// Client-side browser client (uses public anon key)
export function getSupabaseBrowserClient() {
  if (!isSupabaseConfigured) return null;
  return createClient(supabaseUrl, supabaseAnonKey);
}

// Server-side admin client (uses service role key to bypass RLS for administrative operations)
export function getSupabaseAdminClient() {
  if (!isSupabaseConfigured) return null;
  const key = supabaseServiceKey || supabaseAnonKey;
  return createClient(supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    }
  });
}
