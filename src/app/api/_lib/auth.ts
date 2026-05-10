import { NextRequest } from 'next/server';
import { createServerSupabaseClient, createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';

export function getBearerToken(request: NextRequest): string | null {
  const authorization = request.headers.get('authorization');
  if (!authorization || !authorization.startsWith('Bearer ')) return null;
  const token = authorization.slice('Bearer '.length).trim();
  return token || null;
}

export async function getUserIdFromToken(token: string): Promise<string | null> {
  const supabase = createServerSupabaseClient();
  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) return null;
  return data.user.id;
}

export async function requireUserIdFromRequest(request: NextRequest): Promise<string | null> {
  const token = getBearerToken(request);
  if (!token) return null;
  return getUserIdFromToken(token);
}

export async function isAdminByToken(token: string): Promise<boolean> {
  const userId = await getUserIdFromToken(token);
  if (!userId) return false;

  const supabase = createServerSupabaseClientWithUserJwt(token);
  const { data: roleRows, error: rolesError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId);

  if (rolesError) return false;
  return (roleRows ?? []).some((row) => row.role === 'admin');
}
