import { NextRequest } from 'next/server';
import { createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';
import { getBearerToken, isAdminByToken } from '@/app/api/_lib/auth';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

export async function GET(request: NextRequest) {
  try {
    const token = getBearerToken(request);
    if (!token) return apiError('Не авторизован', 401);

    const admin = await isAdminByToken(token);
    if (!admin) return apiError('Недостаточно прав', 403);

    const supabase = createServerSupabaseClientWithUserJwt(token);
    const { data, error } = await supabase
      .from('gift_certificate_orders')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return apiError(error.message, 500);
    return apiOk(data ?? []);
  } catch (error) {
    return apiServerError(error);
  }
}
