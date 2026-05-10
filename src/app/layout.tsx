import type { Metadata } from 'next';
import '@/index.css';
import { readSupabasePublicEnvRuntime } from '@/lib/supabasePublicEnv';
import { Providers } from './providers';

export const metadata: Metadata = {
  title: 'Feia - Ручная керамика с душой',
  description:
    'Уникальная керамика ручной работы от мастерской Feia. Посуда, декор, мастер-классы. Каждое изделие создано с любовью из натуральной глины.',
  openGraph: {
    title: 'Feia - Ручная керамика с душой',
    description:
      'Уникальная керамика ручной работы от мастерской Feia. Посуда, декор, мастер-классы.',
    type: 'website',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const supabasePublic = readSupabasePublicEnvRuntime('anon-first');

  return (
    <html lang="ru">
      <body className="font-sans antialiased">
        {supabasePublic ? (
          <script
            dangerouslySetInnerHTML={{
              __html: `window.__FEIA_PUBLIC_SUPABASE__=${JSON.stringify({
                url: supabasePublic.url,
                anonKey: supabasePublic.key,
              })};`,
            }}
          />
        ) : null}
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
