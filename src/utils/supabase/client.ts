import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/integrations/supabase/types';
import { supabaseFetch } from '@/lib/supabaseFetch';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  '';

function resolveBrowserSupabaseConfig(): { url: string; key: string } {
  let url = SUPABASE_URL;
  let key = SUPABASE_KEY;
  if ((!url || !key) && typeof window !== 'undefined') {
    const rt = window.__FEIA_PUBLIC_SUPABASE__;
    if (rt?.url && rt?.anonKey) {
      url = rt.url;
      key = rt.anonKey;
    }
  }
  if (!url || !key) {
    throw new Error(
      'Supabase env is missing. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY (or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY).',
    );
  }
  return { url, key };
}

function createInnerClient(): SupabaseClient<Database> {
  const { url, key } = resolveBrowserSupabaseConfig();
  return createBrowserClient<Database>(url, key, {
    global: {
      fetch: supabaseFetch,
    },
  });
}

let browserInstance: SupabaseClient<Database> | null = null;

function getBrowserClient(): SupabaseClient<Database> {
  if (typeof window === 'undefined') {
    throw new Error('Supabase browser client is only available in the browser.');
  }
  if (!browserInstance) {
    browserInstance = createInnerClient();
  }
  return browserInstance;
}

/** Явное создание (например, тесты); в приложении обычно используют `supabase`. */
export function createBrowserSupabaseClient(): SupabaseClient<Database> {
  return getBrowserClient();
}

/**
 * Ленивый singleton для совместимости с существующим кодом (`api`, AuthContext).
 * Доступ к свойствам проксируется на реальный createBrowserClient после гидрации.
 */
export const supabase = new Proxy({} as SupabaseClient<Database>, {
  get(_target, prop, receiver) {
    const client = getBrowserClient();
    const value = Reflect.get(client, prop, receiver) as unknown;
    if (typeof value === 'function') {
      return (value as (...args: unknown[]) => unknown).bind(client);
    }
    return value;
  },
});
