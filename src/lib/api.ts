import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/integrations/supabase/client';
import { describeNetworkishFailure, mapSupabaseAuthMessage } from '@/lib/authMessages';

// ==================== Error class ====================

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

// ==================== Types (kept camelCase for frontend) ====================

export interface User {
  id: string;
  email: string;
  name: string | null;
  roles: string[];
}

export interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  images: string[];
  description: string | null;
  dimensions: string | null;
  care: string | null;
  inStock: boolean;
  isNew: boolean;
  collection: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface Workshop {
  id: string;
  title: string;
  date: string;
  time: string;
  duration: string;
  format: string;
  price: number;
  maxParticipants: number;
  currentParticipants: number;
  description: string | null;
  includes: string[];
  level: string | null;
  whatYouCreate: string | null;
  takeHome: string | null;
  resultImage: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export type WorkshopBookingStatus = 'pending_manager' | 'paid' | 'cancelled';

export interface WorkshopBooking {
  id: string;
  userId: string;
  workshopId: string;
  workshopTitle: string;
  workshopDate: string;
  workshopTime: string;
  selectedFormat: string;
  level: string | null;
  price: number;
  paymentStatus: WorkshopBookingStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  comment: string | null;
  createdAt: string;
}

export interface CreateWorkshopBookingPayload {
  workshopId: string;
  selectedFormat: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  comment?: string;
}

export type GiftCertificatePaymentStatus = 'pending_manager' | 'paid' | 'cancelled';

export interface GiftCertificateOrder {
  id: string;
  userId: string;
  amount: number;
  recipientName: string;
  message: string | null;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  contactMethod: 'telegram' | 'max' | 'phone';
  paymentStatus: GiftCertificatePaymentStatus;
  comment: string | null;
  createdAt: string;
}

export interface CreateGiftCertificateOrderPayload {
  amount: number;
  recipientName: string;
  message?: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  contactMethod: 'telegram' | 'max' | 'phone';
  comment?: string;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  userId: string | null;
  status: OrderStatus;
  total: number;
  items: unknown[];
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerType: 'individual' | 'legal';
  deliveryMethod: string;
  deliveryType: string;
  city: string;
  fullAddress: string | null;
  recipientType: 'self' | 'other';
  recipientName: string | null;
  recipientPhone: string | null;
  legalCompanyName: string | null;
  legalInn: string | null;
  contactMethod: 'telegram' | 'max' | 'phone';
  paymentMethod: 'manager_confirmation';
  comment: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateOrderPayload {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerType: 'individual' | 'legal';
  deliveryMethod: string;
  deliveryType: string;
  city: string;
  fullAddress?: string;
  recipientType: 'self' | 'other';
  recipientName?: string;
  recipientPhone?: string;
  legalCompanyName?: string;
  legalInn?: string;
  contactMethod: 'telegram' | 'max' | 'phone';
  paymentMethod: 'manager_confirmation';
  comment?: string;
  items: unknown[];
  total: number;
}

export interface FeedbackRequest {
  id: string;
  userId: string | null;
  name: string;
  email: string;
  message: string;
  source: string;
  createdAt: string;
}

export interface CreateFeedbackPayload {
  name: string;
  email: string;
  message: string;
  source?: string;
}

// ==================== DB row ↔ frontend type mappers ====================

function dbProductToProduct(row: Record<string, unknown>): Product {
  return {
    id: row.id as string,
    name: row.name as string,
    price: row.price as number,
    category: row.category as string,
    images: (row.images ?? []) as string[],
    description: (row.description ?? null) as string | null,
    dimensions: (row.dimensions ?? null) as string | null,
    care: (row.care ?? null) as string | null,
    inStock: row.in_stock as boolean,
    isNew: row.is_new as boolean,
    collection: (row.collection ?? null) as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function productToDb(p: Partial<Product>): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  if (p.id !== undefined) obj.id = p.id;
  if (p.name !== undefined) obj.name = p.name;
  if (p.price !== undefined) obj.price = p.price;
  if (p.category !== undefined) obj.category = p.category;
  if (p.images !== undefined) obj.images = p.images;
  if (p.description !== undefined) obj.description = p.description;
  if (p.dimensions !== undefined) obj.dimensions = p.dimensions;
  if (p.care !== undefined) obj.care = p.care;
  if (p.inStock !== undefined) obj.in_stock = p.inStock;
  if (p.isNew !== undefined) obj.is_new = p.isNew;
  if (p.collection !== undefined) obj.collection = p.collection;
  return obj;
}

function dbWorkshopToWorkshop(row: Record<string, unknown>): Workshop {
  return {
    id: row.id as string,
    title: row.title as string,
    date: row.date as string,
    time: row.time as string,
    duration: row.duration as string,
    format: row.format as string,
    price: row.price as number,
    maxParticipants: row.max_participants as number,
    currentParticipants: row.current_participants as number,
    description: (row.description ?? null) as string | null,
    includes: (row.includes ?? []) as string[],
    level: (row.level ?? null) as string | null,
    whatYouCreate: (row.what_you_create ?? null) as string | null,
    takeHome: (row.take_home ?? null) as string | null,
    resultImage: (row.result_image ?? null) as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function workshopToDb(w: Partial<Workshop>): Record<string, unknown> {
  const obj: Record<string, unknown> = {};
  if (w.id !== undefined) obj.id = w.id;
  if (w.title !== undefined) obj.title = w.title;
  if (w.date !== undefined) obj.date = w.date;
  if (w.time !== undefined) obj.time = w.time;
  if (w.duration !== undefined) obj.duration = w.duration;
  if (w.format !== undefined) obj.format = w.format;
  if (w.price !== undefined) obj.price = w.price;
  if (w.maxParticipants !== undefined) obj.max_participants = w.maxParticipants;
  if (w.currentParticipants !== undefined) obj.current_participants = w.currentParticipants;
  if (w.description !== undefined) obj.description = w.description;
  if (w.includes !== undefined) obj.includes = w.includes;
  if (w.level !== undefined) obj.level = w.level;
  if (w.whatYouCreate !== undefined) obj.what_you_create = w.whatYouCreate;
  if (w.takeHome !== undefined) obj.take_home = w.takeHome;
  if (w.resultImage !== undefined) obj.result_image = w.resultImage;
  return obj;
}

function dbWorkshopBookingToWorkshopBooking(row: Record<string, unknown>): WorkshopBooking {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    workshopId: row.workshop_id as string,
    workshopTitle: row.workshop_title as string,
    workshopDate: row.workshop_date as string,
    workshopTime: row.workshop_time as string,
    selectedFormat: row.selected_format as string,
    level: (row.level ?? null) as string | null,
    price: row.price as number,
    paymentStatus: row.payment_status as WorkshopBookingStatus,
    customerName: row.customer_name as string,
    customerPhone: row.customer_phone as string,
    customerEmail: row.customer_email as string,
    comment: (row.comment ?? null) as string | null,
    createdAt: row.created_at as string,
  };
}

function dbGiftCertificateOrderToGiftCertificateOrder(row: Record<string, unknown>): GiftCertificateOrder {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    amount: row.amount as number,
    recipientName: row.recipient_name as string,
    message: (row.message ?? null) as string | null,
    customerName: row.customer_name as string,
    customerPhone: row.customer_phone as string,
    customerEmail: row.customer_email as string,
    contactMethod: row.contact_method as 'telegram' | 'max' | 'phone',
    paymentStatus: row.payment_status as GiftCertificatePaymentStatus,
    comment: (row.comment ?? null) as string | null,
    createdAt: row.created_at as string,
  };
}

function dbOrderToOrder(row: Record<string, unknown>): Order {
  return {
    id: row.id as string,
    userId: (row.user_id ?? null) as string | null,
    status: row.status as OrderStatus,
    total: row.total as number,
    items: (row.items ?? []) as unknown[],
    customerName: row.customer_name as string,
    customerPhone: row.customer_phone as string,
    customerEmail: row.customer_email as string,
    customerType: row.customer_type as 'individual' | 'legal',
    deliveryMethod: row.delivery_method as string,
    deliveryType: row.delivery_type as string,
    city: row.city as string,
    fullAddress: (row.full_address ?? null) as string | null,
    recipientType: row.recipient_type as 'self' | 'other',
    recipientName: (row.recipient_name ?? null) as string | null,
    recipientPhone: (row.recipient_phone ?? null) as string | null,
    legalCompanyName: (row.legal_company_name ?? null) as string | null,
    legalInn: (row.legal_inn ?? null) as string | null,
    contactMethod: row.contact_method as 'telegram' | 'max' | 'phone',
    paymentMethod: row.payment_method as 'manager_confirmation',
    comment: (row.comment ?? null) as string | null,
    createdAt: row.created_at as string,
    updatedAt: row.updated_at as string,
  };
}

function dbFeedbackToFeedback(row: Record<string, unknown>): FeedbackRequest {
  return {
    id: row.id as string,
    userId: (row.user_id ?? null) as string | null,
    name: row.name as string,
    email: row.email as string,
    message: row.message as string,
    source: (row.source ?? 'website') as string,
    createdAt: row.created_at as string,
  };
}

// ==================== Supabase-backed API client ====================

class ApiClient {
  /** Одна цепочка getUser+getSession на параллельные вызовы (иначе несколько запросов к /auth/v1/ → таймауты). */
  private accessTokenInFlight: Promise<string> | null = null;

  /** Абсолютный URL к своему API: относительный fetch иногда падает в dev (Turbopack / localhost). */
  private resolveInternalApiUrl(path: string): string {
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const normalized = path.startsWith('/') ? path : `/${path}`;
    if (typeof window !== 'undefined') {
      return `${window.location.origin}${normalized}`;
    }
    const rw = process.env.RAILWAY_PUBLIC_DOMAIN?.trim();
    const railwayPublic = rw
      ? rw.startsWith('http://') || rw.startsWith('https://')
        ? rw.replace(/\/$/, '')
        : `https://${rw.replace(/\/$/, '')}`
      : '';
    const base =
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, '') ||
      process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, '') ||
      railwayPublic ||
      (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : '') ||
      `http://127.0.0.1:${process.env.PORT ?? '3000'}`;
    return `${base}${normalized}`;
  }

  private isAbortOrTimeoutError(err: unknown): boolean {
    if (err instanceof DOMException && err.name === 'AbortError') return true;
    if (err instanceof Error && err.name === 'AbortError') return true;
    return false;
  }

  /**
   * Сначала getUser() — валидация/обновление сессии на сервере Auth.
   * Иначе getSession() может вернуть старый access_token → Next API / getUser(jwt) отклоняют запрос,
   * а клиент уже считает пользователя админом (ложный 403 «Недостаточно прав»).
   */
  private async getFreshAccessToken(): Promise<string> {
    if (this.accessTokenInFlight) {
      return this.accessTokenInFlight;
    }

    this.accessTokenInFlight = (async () => {
      const { error: userError } = await supabase.auth.getUser();
      if (userError) {
        throw new ApiError('Сессия истекла или недействительна. Войдите снова.', 401);
      }
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const token = session?.access_token;
      if (!token) throw new ApiError('Не авторизован', 401);
      return token;
    })();

    try {
      return await this.accessTokenInFlight;
    } finally {
      this.accessTokenInFlight = null;
    }
  }

  /** Один запрос с таймаутом, чтобы зависший /api не оставлял UI в «Отправка…» навсегда. */
  private mergeTimeoutSignal(userSignal: AbortSignal | null | undefined, timeoutMs: number): AbortSignal {
    const timeoutSignal =
      typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal && typeof AbortSignal.timeout === 'function'
        ? AbortSignal.timeout(timeoutMs)
        : undefined;
    if (!timeoutSignal) {
      const c = new AbortController();
      setTimeout(
        () => c.abort(new DOMException('API request timeout', 'AbortError')),
        timeoutMs,
      );
      if (!userSignal) return c.signal;
      if (userSignal.aborted) {
        c.abort(new DOMException('Request already aborted', 'AbortError'));
        return c.signal;
      }
      userSignal.addEventListener(
        'abort',
        () => c.abort(new DOMException('Request cancelled', 'AbortError')),
        { once: true },
      );
      return c.signal;
    }
    if (!userSignal) return timeoutSignal;
    if (typeof AbortSignal !== 'undefined' && 'any' in AbortSignal && typeof AbortSignal.any === 'function') {
      return AbortSignal.any([userSignal, timeoutSignal]);
    }
    const merged = new AbortController();
    const abort = () => merged.abort(new DOMException('Request aborted (timeout or cancel)', 'AbortError'));
    if (userSignal.aborted || timeoutSignal.aborted) {
      abort();
      return merged.signal;
    }
    userSignal.addEventListener('abort', abort, { once: true });
    timeoutSignal.addEventListener('abort', abort, { once: true });
    return merged.signal;
  }

  private async requestJson<T>(path: string, init?: RequestInit): Promise<T> {
    const url = this.resolveInternalApiUrl(path);
    const maxAttempts = 3;
    const requestTimeoutMs = 40_000;
    let lastNetworkError: unknown;

    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      try {
        const response = await fetch(url, {
          ...init,
          signal: this.mergeTimeoutSignal(init?.signal, requestTimeoutMs),
          headers: {
            'Content-Type': 'application/json',
            ...(init?.headers ?? {}),
          },
          cache: 'no-store',
        });

        let body: any = null;
        try {
          body = await response.json();
        } catch {
          body = null;
        }

        if (!response.ok) {
          throw new ApiError(body?.error ?? 'Ошибка запроса', response.status, body);
        }

        return (body?.data ?? body) as T;
      } catch (err) {
        if (err instanceof ApiError) throw err;
        if (this.isAbortOrTimeoutError(err)) {
          if (init?.signal?.aborted) {
            throw new ApiError('Запрос отменён', 499);
          }
          throw new ApiError(
            'Сервер не ответил вовремя. Проверьте соединение и попробуйте снова.',
            408,
            err,
          );
        }
        lastNetworkError = err;
        if (attempt < maxAttempts - 1) {
          await new Promise((r) => setTimeout(r, 350 * (attempt + 1)));
          continue;
        }
      }
    }

    const raw = lastNetworkError instanceof Error ? lastNetworkError.message : String(lastNetworkError);
    const isTransientNetwork =
      /fetch failed|failed to fetch|network|ECONNRESET|ETIMEDOUT|ECONNREFUSED|terminated|aborted|abort/i.test(
        raw
      );
    const hint = isTransientNetwork
      ? 'Не удалось связаться с сервером приложения. Обновите страницу; в dev убедитесь, что `npm run dev` запущен и вы открываете тот же хост (например, не смешивайте localhost и 127.0.0.1).'
      : raw || 'Сеть недоступна';

    throw new ApiError(hint, 503, lastNetworkError);
  }

  /** Если Next dev / loopback рвёт fetch к /api — читаем публичные таблицы напрямую (RLS разрешает). */
  private shouldFallbackPublicReadToSupabase(err: unknown): boolean {
    if (err instanceof ApiError) {
      if ([500, 502, 503, 504].includes(err.status)) return true;
      return /сервером приложения|Сеть недоступна|Превышено время|timeout|terminated|aborted/i.test(
        err.message
      );
    }
    if (
      err instanceof Error &&
      /fetch failed|failed to fetch|network|ECONNRESET|ECONNREFUSED|terminated|aborted|AbortError/i.test(
        err.message
      )
    ) {
      return true;
    }
    return false;
  }

  // ---------- Auth ----------

  async login(email: string, password: string) {
    const trimmedEmail = email.trim();
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: trimmedEmail,
        password,
      });
      if (error) throw new ApiError(mapSupabaseAuthMessage(error.message), 401);
      if (!data.session?.access_token || !data.user?.email) {
        throw new ApiError(
          mapSupabaseAuthMessage('Email not confirmed'),
          401,
        );
      }
      const user = await this._buildUser(data.user.id, data.user.email);
      return { token: data.session.access_token, user };
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError(describeNetworkishFailure(e), 503, e);
    }
  }

  async register(email: string, password: string, name: string) {
    const normalizedEmail = email.trim();
    try {
      const { data: emailTaken, error: takenErr } = await supabase.rpc('auth_email_is_taken', {
        p_email: normalizedEmail,
      });
      if (takenErr) throw new ApiError(mapSupabaseAuthMessage(takenErr.message), 400);
      if (emailTaken === true) {
        throw new ApiError(
          'Пользователь с таким email уже зарегистрирован. Войдите в аккаунт или восстановите пароль.',
          409,
        );
      }

      const { data, error } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: { data: { name: name.trim() || undefined } },
      });
      if (error) throw new ApiError(mapSupabaseAuthMessage(error.message), 400);
      if (!data.session) {
        throw new ApiError(
          'Подтвердите email по ссылке из письма — после этого можно войти в аккаунт.',
          400,
        );
      }
      const user = await this._buildUser(data.user!.id, data.user!.email!);
      return { token: data.session.access_token, user };
    } catch (e) {
      if (e instanceof ApiError) throw e;
      throw new ApiError(describeNetworkishFailure(e), 503, e);
    }
  }

  async getMe(): Promise<{ user: User }> {
    const { data: { user: authUser }, error } = await supabase.auth.getUser();
    if (error || !authUser) throw new ApiError('Не авторизован', 401);
    const user = await this._buildUser(authUser.id, authUser.email!);
    return { user };
  }

  /**
   * Профиль без лишнего getUser() к Auth — по уже восстановленной сессии (getSession / TOKEN_REFRESHED).
   * При сбое вызывайте getMe() как fallback.
   */
  async hydrateUserFromSession(session: Session): Promise<User> {
    const u = session.user;
    if (!u?.id || !u.email) throw new ApiError('Не авторизован', 401);
    return this._buildUser(u.id, u.email);
  }

  async updateProfile(name: string): Promise<{ user: User }> {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (!authUser) throw new ApiError('Не авторизован', 401);

    const { error } = await supabase
      .from('profiles')
      .update({ name })
      .eq('id', authUser.id);
    if (error) throw new ApiError(error.message, 400);

    return this.getMe();
  }

  async logout() {
    await supabase.auth.signOut();
    return { message: 'ok' };
  }

  // ---------- Products ----------

  async getProducts(): Promise<Product[]> {
    try {
      const data = await this.requestJson<Record<string, unknown>[]>('/api/products');
      return (data ?? []).map(dbProductToProduct);
    } catch (e) {
      if (!this.shouldFallbackPublicReadToSupabase(e)) throw e;
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new ApiError(error.message, 500);
      return (data ?? []).map((row) => dbProductToProduct(row as Record<string, unknown>));
    }
  }

  async getProduct(id: string): Promise<Product> {
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw new ApiError(error.message, 404);
    return dbProductToProduct(data);
  }

  async createProduct(product: Omit<Product, 'createdAt' | 'updatedAt'>): Promise<Product> {
    const { error } = await supabase
      .from('products')
      .insert(productToDb(product) as any);
    if (error) {
      if (error.code === '23505') throw new ApiError('Товар с таким ID уже существует', 409);
      throw new ApiError(error.message, 400);
    }
    return { ...product, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Product;
  }

  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    const { error } = await supabase
      .from('products')
      .update(productToDb(updates) as any)
      .eq('id', id);
    if (error) throw new ApiError(error.message, 400);
    return { id, ...updates, updatedAt: new Date().toISOString() } as Product;
  }

  async deleteProduct(id: string): Promise<{ message: string }> {
    const { error } = await supabase.from('products').delete().eq('id', id);
    if (error) throw new ApiError(error.message, 400);
    return { message: 'Deleted' };
  }

  // ---------- Workshops ----------

  async getWorkshops(): Promise<Workshop[]> {
    try {
      const data = await this.requestJson<Record<string, unknown>[]>('/api/workshops');
      return (data ?? []).map(dbWorkshopToWorkshop);
    } catch (e) {
      if (!this.shouldFallbackPublicReadToSupabase(e)) throw e;
      const { data, error } = await supabase
        .from('workshops')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new ApiError(error.message, 500);
      return (data ?? []).map((row) => dbWorkshopToWorkshop(row as Record<string, unknown>));
    }
  }

  async getWorkshop(id: string): Promise<Workshop> {
    const { data, error } = await supabase
      .from('workshops')
      .select('*')
      .eq('id', id)
      .single();
    if (error) throw new ApiError(error.message, 404);
    return dbWorkshopToWorkshop(data);
  }

  async createWorkshop(workshop: Omit<Workshop, 'createdAt' | 'updatedAt'>): Promise<Workshop> {
    const { error } = await supabase
      .from('workshops')
      .insert(workshopToDb(workshop) as any);
    if (error) throw new ApiError(error.message, 400);
    return { ...workshop, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } as Workshop;
  }

  async updateWorkshop(id: string, updates: Partial<Workshop>): Promise<Workshop> {
    const { error } = await supabase
      .from('workshops')
      .update(workshopToDb(updates) as any)
      .eq('id', id);
    if (error) throw new ApiError(error.message, 400);
    return { id, ...updates, updatedAt: new Date().toISOString() } as Workshop;
  }

  async deleteWorkshop(id: string): Promise<{ message: string }> {
    const { error } = await supabase.from('workshops').delete().eq('id', id);
    if (error) throw new ApiError(error.message, 400);
    return { message: 'Deleted' };
  }

  async createWorkshopBooking(payload: CreateWorkshopBookingPayload): Promise<{ booking: WorkshopBooking }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new ApiError('Необходимо войти в аккаунт для записи', 401);
    }

    const data = await this.requestJson<Record<string, unknown>>('/api/workshop-bookings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(payload),
    });

    return { booking: dbWorkshopBookingToWorkshopBooking(data) };
  }

  async getMyWorkshopBookings(): Promise<{ bookings: WorkshopBooking[] }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) throw new ApiError('Не авторизован', 401);

    const data = await this.requestJson<Record<string, unknown>[]>('/api/profile/workshop-bookings', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    return { bookings: (data ?? []).map(dbWorkshopBookingToWorkshopBooking) };
  }

  async getAllWorkshopBookings(): Promise<{ bookings: WorkshopBooking[] }> {
    const access_token = await this.getFreshAccessToken();

    const data = await this.requestJson<Record<string, unknown>[]>('/api/admin/workshop-bookings', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    return { bookings: (data ?? []).map(dbWorkshopBookingToWorkshopBooking) };
  }

  async createGiftCertificateOrder(
    payload: CreateGiftCertificateOrderPayload,
  ): Promise<{ order: GiftCertificateOrder }> {
    const access_token = await this.getFreshAccessToken();

    const data = await this.requestJson<Record<string, unknown>>('/api/gift-certificate-orders', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
      body: JSON.stringify(payload),
    });

    return { order: dbGiftCertificateOrderToGiftCertificateOrder(data) };
  }

  async getMyGiftCertificateOrders(): Promise<{ orders: GiftCertificateOrder[] }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) throw new ApiError('Не авторизован', 401);

    const data = await this.requestJson<Record<string, unknown>[]>('/api/profile/gift-certificate-orders', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    return { orders: (data ?? []).map(dbGiftCertificateOrderToGiftCertificateOrder) };
  }

  /**
   * ЛК: один getSession и три параллельных запроса к /api/profile/* — без тройного обращения к Auth.
   */
  async getMyProfileApplications(): Promise<{
    orders: Order[];
    workshopBookings: WorkshopBooking[];
    giftCertificateOrders: GiftCertificateOrder[];
  }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) throw new ApiError('Не авторизован', 401);

    const headers: Record<string, string> = {
      Authorization: `Bearer ${session.access_token}`,
    };

    const [ordersData, bookingsData, giftsData] = await Promise.all([
      this.requestJson<Record<string, unknown>[]>('/api/profile/orders', {
        method: 'GET',
        headers,
      }),
      this.requestJson<Record<string, unknown>[]>('/api/profile/workshop-bookings', {
        method: 'GET',
        headers,
      }),
      this.requestJson<Record<string, unknown>[]>('/api/profile/gift-certificate-orders', {
        method: 'GET',
        headers,
      }),
    ]);

    return {
      orders: (ordersData ?? []).map(dbOrderToOrder),
      workshopBookings: (bookingsData ?? []).map(dbWorkshopBookingToWorkshopBooking),
      giftCertificateOrders: (giftsData ?? []).map(dbGiftCertificateOrderToGiftCertificateOrder),
    };
  }

  async getAllGiftCertificateOrders(): Promise<{ orders: GiftCertificateOrder[] }> {
    const access_token = await this.getFreshAccessToken();

    const data = await this.requestJson<Record<string, unknown>[]>('/api/admin/gift-certificate-orders', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    return { orders: (data ?? []).map(dbGiftCertificateOrderToGiftCertificateOrder) };
  }

  /**
   * Админка: один HTTP-запрос и одна проверка isAdmin на сервере, три параллельных select к БД.
   */
  async getAdminApplicationsBundle(): Promise<{
    orders: Order[];
    workshopBookings: WorkshopBooking[];
    giftCertificateOrders: GiftCertificateOrder[];
  }> {
    const access_token = await this.getFreshAccessToken();

    const data = await this.requestJson<{
      orders: Record<string, unknown>[];
      workshopBookings: Record<string, unknown>[];
      giftCertificateOrders: Record<string, unknown>[];
    }>('/api/admin/applications', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    return {
      orders: (data.orders ?? []).map(dbOrderToOrder),
      workshopBookings: (data.workshopBookings ?? []).map(dbWorkshopBookingToWorkshopBooking),
      giftCertificateOrders: (data.giftCertificateOrders ?? []).map(dbGiftCertificateOrderToGiftCertificateOrder),
    };
  }

  // ---------- Upload ----------

  async uploadImage(file: File): Promise<{ url: string }> {
    const ext = file.name.split('.').pop() ?? 'jpg';
    const fileName = `${crypto.randomUUID()}.${ext}`;
    const filePath = `products/${fileName}`;

    const { error } = await supabase.storage
      .from('images')
      .upload(filePath, file, { contentType: file.type, upsert: false });
    if (error) throw new ApiError(error.message, 400);

    const { data } = supabase.storage.from('images').getPublicUrl(filePath);
    return { url: data.publicUrl };
  }

  // ---------- Orders ----------

  async createOrder(payload: CreateOrderPayload): Promise<{ order: Order }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();

    const headers: Record<string, string> = {};
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }

    const data = await this.requestJson<Record<string, unknown>>('/api/orders', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });

    return { order: dbOrderToOrder(data) };
  }

  async getMyOrders(): Promise<{ orders: Order[] }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) throw new ApiError('Не авторизован', 401);

    const data = await this.requestJson<Record<string, unknown>[]>('/api/profile/orders', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${session.access_token}`,
      },
    });

    return { orders: (data ?? []).map(dbOrderToOrder) };
  }

  async getAllOrders(): Promise<{ orders: Order[] }> {
    const access_token = await this.getFreshAccessToken();

    const data = await this.requestJson<Record<string, unknown>[]>('/api/admin/orders', {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${access_token}`,
      },
    });

    return { orders: (data ?? []).map(dbOrderToOrder) };
  }

  async updateOrderStatus(id: string, status: Order['status']): Promise<{ order: Order }> {
    const { data, error } = await supabase
      .from('orders')
      .update({ status })
      .eq('id', id)
      .select()
      .single();
    if (error) throw new ApiError(error.message, 400);
    return { order: dbOrderToOrder(data) };
  }

  // ---------- Feedback ----------

  async createFeedback(payload: CreateFeedbackPayload): Promise<{ feedback: FeedbackRequest }> {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const headers: Record<string, string> = {};
    if (session?.access_token) {
      headers.Authorization = `Bearer ${session.access_token}`;
    }

    const row = await this.requestJson<Record<string, unknown>>('/api/feedback', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        name: payload.name,
        email: payload.email,
        message: payload.message,
        source: payload.source ?? 'contacts_form',
      }),
    });

    return { feedback: dbFeedbackToFeedback(row) };
  }

  async getAllFeedback(): Promise<{ feedback: FeedbackRequest[] }> {
    const { data, error } = await supabase
      .from('feedback_requests')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new ApiError(error.message, 500);

    return { feedback: (data ?? []).map(dbFeedbackToFeedback) };
  }

  // ---------- Private helpers ----------

  /** Один round-trip к PostgREST (имя + роли); при сбое embed — два запроса параллельно. */
  private async _buildUser(id: string, email: string): Promise<User> {
    type EmbedRow = { name: string | null; user_roles: { role: string }[] | null };

    const { data: embedded, error: embedError } = await supabase
      .from('profiles')
      .select('name, user_roles(role)')
      .eq('id', id)
      .maybeSingle();

    if (!embedError && embedded) {
      const row = embedded as EmbedRow;
      return {
        id,
        email,
        name: row.name ?? null,
        roles: (row.user_roles ?? []).map((r) => r.role),
      };
    }

    const [{ data: profile }, { data: roles }] = await Promise.all([
      supabase.from('profiles').select('name').eq('id', id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', id),
    ]);

    return {
      id,
      email,
      name: profile?.name ?? null,
      roles: (roles ?? []).map((r) => r.role),
    };
  }
}

export const api = new ApiClient();
