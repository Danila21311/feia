/**
 * Чтение NEXT_PUBLIC_* в рантайме без статической подстановки Next.js.
 * Нужно для Docker/Railway: переменные есть в контейнере при старте, но отсутствуют на этапе `next build`.
 */

export type SupabasePublicKeyOrder = 'anon-first' | 'publishable-first';

export function readSupabasePublicEnvRuntime(
  keyOrder: SupabasePublicKeyOrder = 'anon-first',
): { url: string; key: string } | null {
  const url = process.env['NEXT_PUBLIC_' + 'SUPABASE_URL'] ?? '';
  const anon = process.env['NEXT_PUBLIC_' + 'SUPABASE_ANON_KEY'];
  const pub = process.env['NEXT_PUBLIC_' + 'SUPABASE_PUBLISHABLE_KEY'];
  const key =
    keyOrder === 'anon-first'
      ? (anon ?? pub ?? '')
      : (pub ?? anon ?? '');
  if (!url || !key) {
    return null;
  }
  return { url, key };
}
