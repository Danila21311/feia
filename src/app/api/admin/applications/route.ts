import { NextRequest } from 'next/server';
import { createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';
import { getBearerToken, isAdminByToken } from '@/app/api/_lib/auth';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

/**
 * Одна точка для списков заявок админки: одна проверка прав, три параллельных запроса к PostgREST.
 */
export async function GET(request: NextRequest) {
  try {
    const token = getBearerToken(request);
    if (!token) return apiError('Не авторизован', 401);

    const isAdmin = await isAdminByToken(token);
    if (!isAdmin) return apiError('Недостаточно прав', 403);

    const supabase = createServerSupabaseClientWithUserJwt(token);

    const [ordersRes, bookingsRes, giftsRes] = await Promise.all([
      supabase.from('orders').select('*').order('created_at', { ascending: false }),
      supabase.from('workshop_bookings').select('*').order('created_at', { ascending: false }),
      supabase.from('gift_certificate_orders').select('*').order('created_at', { ascending: false }),
    ]);

    if (ordersRes.error) return apiError(ordersRes.error.message, 500);
    if (bookingsRes.error) return apiError(bookingsRes.error.message, 500);
    if (giftsRes.error) return apiError(giftsRes.error.message, 500);

    return apiOk({
      orders: ordersRes.data ?? [],
      workshopBookings: bookingsRes.data ?? [],
      giftCertificateOrders: giftsRes.data ?? [],
    });
  } catch (error) {
    return apiServerError(error);
  }
}
