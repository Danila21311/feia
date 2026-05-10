export {};

declare global {
  interface Window {
    /** Подставляется из root layout при деплое без build-time NEXT_PUBLIC (Docker/Railway). */
    __FEIA_PUBLIC_SUPABASE__?: {
      url: string;
      anonKey: string;
    };
  }
}
