import { createServerSupabaseClient } from '@/lib/supabaseServer';
import { apiError, apiOk, apiServerError } from '@/app/api/_lib/response';

export async function GET() {
  try {
    const supabase = createServerSupabaseClient();
    const { data, error } = await supabase
      .from('workshops')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) return apiError(error.message, 500);

    return apiOk(data ?? []);
  } catch (error) {
    return apiServerError(error);
  }
}
