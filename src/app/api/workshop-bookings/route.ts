import { NextRequest } from 'next/server';
import { createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';
import { getBearerToken } from '@/app/api/_lib/auth';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

interface BookingPayload {
  workshopId: string;
  selectedFormat: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  comment?: string;
}

export async function POST(request: NextRequest) {
  try {
    const token = getBearerToken(request);
    if (!token) return apiError('Необходимо войти в аккаунт для записи', 401);

    const body = (await request.json()) as BookingPayload;
    if (
      !body?.workshopId ||
      !body?.selectedFormat ||
      !body?.customerName ||
      !body?.customerPhone ||
      !body?.customerEmail
    ) {
      return apiError('Заполните обязательные поля', 400);
    }

    const supabase = createServerSupabaseClientWithUserJwt(token);

    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) {
      return apiError('Необходимо войти в аккаунт для записи', 401);
    }

    const { data: workshop, error: workshopError } = await supabase
      .from('workshops')
      .select('*')
      .eq('id', body.workshopId)
      .single();

    if (workshopError || !workshop) {
      return apiError('Мастер-класс не найден', 404);
    }

    const availableSpots = workshop.max_participants - workshop.current_participants;
    if (availableSpots <= 0) {
      return apiError('Свободных мест не осталось', 409);
    }

    const { data: booking, error: bookingError } = await supabase
      .from('workshop_bookings')
      .insert({
        user_id: userData.user.id,
        workshop_id: workshop.id,
        workshop_title: workshop.title,
        workshop_date: workshop.date,
        workshop_time: workshop.time,
        selected_format: body.selectedFormat,
        level: workshop.level,
        price: workshop.price,
        payment_status: 'pending_manager',
        customer_name: body.customerName,
        customer_phone: body.customerPhone,
        customer_email: body.customerEmail,
        comment: body.comment ?? null,
      })
      .select('*')
      .single();

    if (bookingError || !booking) {
      return apiError(bookingError?.message ?? 'Не удалось создать запись', 400);
    }

    const { error: rpcError } = await supabase.rpc('increment_workshop_participants', {
      p_workshop_id: workshop.id,
    });

    if (rpcError) {
      await supabase.from('workshop_bookings').delete().eq('id', booking.id);
      return apiError(
        rpcError.message ||
          'Не удалось зафиксировать место. Проверьте, что в базе применена миграция increment_workshop_participants.',
        400,
      );
    }

    return apiOk(booking);
  } catch (error) {
    return apiServerError(error);
  }
}
