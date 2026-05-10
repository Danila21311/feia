import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { Database } from '@/integrations/supabase/types';
import { readSupabasePublicEnvRuntime } from '@/lib/supabasePublicEnv';

function getSupabaseEnv() {
  const env = readSupabasePublicEnvRuntime('publishable-first');
  if (!env) {
    throw new Error(
      'Supabase env is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY).',
    );
  }
  return { url: env.url, key: env.key };
}

/**
 * Клиент для Server Components / route handlers с cookie-сессией (после middleware).
 * Пример: `const supabase = await createClient(); await supabase.from('x').select()`
 */
export async function createClient() {
  const { url, key } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Вызов из Server Component без возможности set cookie — обновление делает middleware.
        }
      },
    },
  });
}
