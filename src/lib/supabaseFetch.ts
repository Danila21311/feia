/**
 * Обёртка над fetch для клиента Supabase: таймауты и ретраи для нестабильной сети.
 * Используется только с браузерным клиентом (@supabase/ssr createBrowserClient).
 */

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function abortWithReason(controller: AbortController, message: string) {
  controller.abort(new DOMException(message, 'AbortError'));
}

function isRetryableSupabaseFetchError(error: unknown): boolean {
  if (error instanceof TypeError) return true;
  const message = error instanceof Error ? error.message.toLowerCase() : '';
  const name = error instanceof Error ? error.name.toLowerCase() : '';
  return (
    name === 'aborterror' ||
    message.includes('failed to fetch') ||
    message.includes('fetch failed') ||
    message.includes('networkerror') ||
    message.includes('network request failed') ||
    message.includes('load failed') ||
    message.includes('aborted') ||
    message.includes('terminated') ||
    message.includes('reset') ||
    message.includes('econnreset') ||
    message.includes('connection') ||
    message.includes('socket') ||
    message.includes('ssl') ||
    message.includes('tls') ||
    message.includes('quic') ||
    message.includes('err_quic')
  );
}

function requestUrl(input: RequestInfo | URL): string {
  if (typeof input === 'string') return input;
  if (typeof Request !== 'undefined' && input instanceof Request) return input.url;
  return String(input);
}

/**
 * Auth (`/auth/v1/*`): один запрос, без ретраев.
 * PostgREST (`/rest/v1/*`): несколько попыток.
 */
export const supabaseFetch: typeof fetch = async (input, init) => {
  const url = requestUrl(input as RequestInfo | URL);
  const isAuthApi = url.includes('/auth/v1/');
  const maxAttempts = isAuthApi ? 1 : 5;
  const timeoutMs = isAuthApi ? 15_000 : 22_000;
  const backoffBaseMs = isAuthApi ? 80 : 400;
  let lastError: unknown;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(
      () => abortWithReason(controller, 'Supabase fetch exceeded time limit'),
      timeoutMs,
    );

    try {
      const response = await fetch(input, {
        ...init,
        signal: init?.signal ?? controller.signal,
      });
      clearTimeout(timeout);
      return response;
    } catch (error) {
      clearTimeout(timeout);
      lastError = error;

      if (!isRetryableSupabaseFetchError(error) || attempt === maxAttempts) {
        throw error;
      }

      const base = backoffBaseMs * 2 ** (attempt - 1);
      const jitter = Math.floor(Math.random() * (isAuthApi ? 80 : 200));
      await sleep(base + jitter);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('Unknown network error');
};
