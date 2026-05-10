import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { readSupabasePublicEnvRuntime } from '@/lib/supabasePublicEnv';

function getSupabaseEnv() {
  const env = readSupabasePublicEnvRuntime('anon-first');
  if (!env) {
    throw new Error('Supabase env variables are not configured');
  }

  return { url: env.url, anonKey: env.key };
}

export function createServerSupabaseClient() {
  const { url, anonKey } = getSupabaseEnv();

  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'x-client-info': 'feia-next-server-routes',
      },
    },
  });
}

/** Клиент с JWT пользователя: в БД виден auth.uid(), RLS политики работают. */
export function createServerSupabaseClientWithUserJwt(accessToken: string) {
  const { url, anonKey } = getSupabaseEnv();

  return createClient<Database>(url, anonKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        'x-client-info': 'feia-next-server-routes',
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}
