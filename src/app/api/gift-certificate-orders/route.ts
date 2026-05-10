import { NextRequest } from 'next/server';
import { createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';
import { getBearerToken } from '@/app/api/_lib/auth';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

interface CreateGiftCertificatePayload {
  amount: number;
  recipientName: string;
  message?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  contactMethod: 'telegram' | 'max' | 'phone';
  comment?: string;
}

export async function POST(request: NextRequest) {
  try {
    const token = getBearerToken(request);
    if (!token) return apiError('Необходимо войти в аккаунт', 401);

    const body = (await request.json()) as CreateGiftCertificatePayload;
    const amount = Number(body?.amount);
    if (!Number.isFinite(amount) || amount < 500) {
      return apiError('Минимальная сумма сертификата 500 ₽', 400);
    }

    const recipientName = body?.recipientName?.trim();
    const customerName = body?.customerName?.trim();
    const customerPhone = body?.customerPhone?.trim();
    const customerEmail = body?.customerEmail?.trim();
    if (!recipientName || !customerName || !customerPhone || !customerEmail) {
      return apiError('Заполните обязательные поля', 400);
    }

    if (!['telegram', 'max', 'phone'].includes(body?.contactMethod ?? '')) {
      return apiError('Укажите способ связи', 400);
    }

    const supabase = createServerSupabaseClientWithUserJwt(token);

    const { data: userData, error: userError } = await supabase.auth.getUser(token);
    if (userError || !userData.user) {
      return apiError('Необходимо войти в аккаунт', 401);
    }

    const { data, error } = await supabase
      .from('gift_certificate_orders')
      .insert({
        user_id: userData.user.id,
        amount: Math.floor(amount),
        recipient_name: recipientName,
        message: body.message?.trim() || null,
        customer_name: customerName,
        customer_phone: customerPhone,
        customer_email: customerEmail,
        contact_method: body.contactMethod,
        payment_status: 'pending_manager',
        comment: body.comment?.trim() || null,
      })
      .select('*')
      .single();

    if (error || !data) {
      return apiError(error?.message ?? 'Не удалось сохранить заявку', 400);
    }

    return apiOk(data);
  } catch (error) {
    return apiServerError(error);
  }
}
