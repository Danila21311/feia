'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, Order, WorkshopBooking, GiftCertificateOrder } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';
import { getAdminOrdersErrorMessage } from '@/views/Admin/adminOrdersShared';

type AdminOrdersDataContextValue = {
  orders: Order[];
  workshopBookings: WorkshopBooking[];
  giftCertificateOrders: GiftCertificateOrder[];
  isLoading: boolean;
  refetch: () => void;
};

const AdminOrdersDataContext = createContext<AdminOrdersDataContextValue | null>(null);

export function AdminOrdersDataProvider({ children }: { children: React.ReactNode }) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [workshopBookings, setWorkshopBookings] = useState<WorkshopBooking[]>([]);
  const [giftCertificateOrders, setGiftCertificateOrders] = useState<GiftCertificateOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadKey, setLoadKey] = useState(0);
  const { toast } = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    api
      .getAdminApplicationsBundle()
      .then(({ orders, workshopBookings: bookings, giftCertificateOrders: gifts }) => {
        if (cancelled) return;
        setOrders(orders);
        setWorkshopBookings(bookings);
        setGiftCertificateOrders(gifts);
      })
      .catch((error) => {
        if (cancelled) return;
        const msg = getAdminOrdersErrorMessage(error);
        toastRef.current({ title: 'Ошибка', description: msg, variant: 'destructive' });
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [loadKey]);

  const refetch = useCallback(() => setLoadKey((k) => k + 1), []);

  const value = useMemo(
    () => ({
      orders,
      workshopBookings,
      giftCertificateOrders,
      isLoading,
      refetch,
    }),
    [orders, workshopBookings, giftCertificateOrders, isLoading, refetch],
  );

  return <AdminOrdersDataContext.Provider value={value}>{children}</AdminOrdersDataContext.Provider>;
}

export function useAdminOrdersData() {
  const ctx = useContext(AdminOrdersDataContext);
  if (!ctx) throw new Error('useAdminOrdersData must be used within AdminOrdersDataProvider');
  return ctx;
}
