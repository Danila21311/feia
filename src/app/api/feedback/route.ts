import { NextRequest } from 'next/server';
import { createServerSupabaseClient, createServerSupabaseClientWithUserJwt } from '@/lib/supabaseServer';
import { getBearerToken, getUserIdFromToken } from '@/app/api/_lib/auth';
import { fetchWithTimeoutRetry } from '@/app/api/_lib/http';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

const MAX_NAME = 200;
const MAX_EMAIL = 320;
const MAX_MESSAGE = 5000;
const DB_TIMEOUT_MS = 22_000;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim() : '';
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const source =
      typeof body.source === 'string' && body.source.trim() ? body.source.trim() : 'contacts_form';

    if (!name || !email || !message) {
      return apiError('Заполните имя, почту и сообщение', 400);
    }
    if (name.length > MAX_NAME || email.length > MAX_EMAIL || message.length > MAX_MESSAGE) {
      return apiError('Слишком длинные поля', 400);
    }

    const token = getBearerToken(request);
    const userId = token ? await getUserIdFromToken(token) : null;

    // Без JWT PostgREST видит роль anon и auth.uid() = null — вставка с user_id часто ломает RLS.
    const supabase =
      token && userId ? createServerSupabaseClientWithUserJwt(token) : createServerSupabaseClient();

    const { data, error } = await new Promise<{
      data: Record<string, unknown> | null;
      error: { message: string } | null;
    }>((resolve, reject) => {
      const t = setTimeout(
        () => resolve({ data: null, error: { message: 'Превышено время ожидания ответа от базы данных' } }),
        DB_TIMEOUT_MS
      );

      void (async () => {
        try {
          const res = await supabase
            .from('feedback_requests')
            .insert({
              user_id: userId,
              name,
              email,
              message,
              source,
            } as any)
            .select('*')
            .single();
          clearTimeout(t);
          resolve({ data: res.data as Record<string, unknown> | null, error: res.error });
        } catch (err) {
          clearTimeout(t);
          reject(err);
        }
      })();
    });

    if (error) {
      const status = error.message.includes('Превышено время') ? 504 : 400;
      return apiError(error.message, status);
    }
    if (!data) {
      return apiError('Не удалось сохранить обращение', 500);
    }

    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    const chatId = process.env.TELEGRAM_CHAT_ID;
    if (botToken && chatId) {
      try {
        const text = ['📩 Новое обращение с формы контактов', `Имя: ${name}`, `Email: ${email}`, `Сообщение: ${message}`].join(
          '\n'
        );
        await fetchWithTimeoutRetry(
          `https://api.telegram.org/bot${botToken}/sendMessage`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ chat_id: chatId, text }),
            cache: 'no-store',
          },
          { timeoutMs: 6000, retries: 1, retryDelayMs: 250 }
        );
      } catch {
        // Запись в БД уже сохранена — Telegram не должен блокировать успех формы
      }
    }

    return apiOk(data);
  } catch (error) {
    return apiServerError(error);
  }
}
