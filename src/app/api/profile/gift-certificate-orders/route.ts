import { NextRequest } from 'next/server';
import { createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';
import { getBearerToken, requireUserIdFromRequest } from '@/app/api/_lib/auth';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

export async function GET(request: NextRequest) {
  try {
    const token = getBearerToken(request);
    const userId = await requireUserIdFromRequest(request);
    if (!userId || !token) return apiError('Не авторизован', 401);

    const supabase = createServerSupabaseClientWithUserJwt(token);
    const { data, error } = await supabase
      .from('gift_certificate_orders')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return apiError(error.message, 500);

    return apiOk(data ?? []);
  } catch (error) {
    return apiServerError(error);
  }
}
