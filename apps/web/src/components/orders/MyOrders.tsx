import React, { useEffect, useState } from 'react';
import { BRAND } from '@meghpiyon/shared';
import { fetchMyOrdersApi } from '../../lib/api';

interface CustomerOrder {
  _id?: string;
  id?: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  subtotal: number;
  deliveryFee: number;
  giftWrapFee: number;
  total: number;
  createdAt: string;
  items: Array<{
    name: string;
    price: number;
    quantity: number;
  }>;
  shippingAddress?: {
    division?: string;
    district?: string;
    addressLine?: string;
  };
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'পেন্ডিং (অপেক্ষমাণ)',
  confirmed: 'কনফার্মড',
  processing: 'প্যাকিং চলছে',
  shipped: 'কুরিয়ারে পাঠানো হয়েছে',
  out_for_delivery: 'ডেলিভারির পথে',
  delivered: 'ডেলিভারি সম্পন্ন',
  cancelled: 'বাতিল',
};

export function MyOrders() {
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [needsLogin, setNeedsLogin] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token =
      typeof window !== 'undefined' ? localStorage.getItem('meghpiyon_auth_token') : null;
    if (!token) {
      setNeedsLogin(true);
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const data = await fetchMyOrdersApi();
        if (!cancelled) {
          setOrders(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'অর্ডার লোড করতে সমস্যা হয়েছে।');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-5 py-16 text-center">
        <p className="font-bengali text-sm text-clay">আপনার অর্ডারগুলো লোড হচ্ছে...</p>
      </div>
    );
  }

  if (needsLogin) {
    return (
      <div className="mx-auto max-w-lg px-5 py-16">
        <div className="rounded-[6px] border border-parchment-line bg-parchment-light p-8 text-center shadow-sm space-y-4">
          <span className="text-3xl">📦</span>
          <h1 className="font-tiro text-2xl text-espresso">আপনার অর্ডার ইতিহাস দেখতে সাইন ইন করুন</h1>
          <p className="font-bengali text-xs sm:text-sm text-clay leading-relaxed">
            আপনি ইমেইল/ফোন নম্বর দিয়ে সাইন ইন করলে আপনার সব অর্ডার এখানে দেখতে পাবেন। অথবা অর্ডার নম্বর দিয়ে সরাসরি ট্র্যাক করুন।
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <a href="/login" className="btn-gold font-bengali text-xs sm:text-sm">
              সাইন ইন করুন (Sign In)
            </a>
            <a href="/track-order" className="btn-outline-dark font-bengali text-xs sm:text-sm">
              অর্ডার নম্বর দিয়ে ট্র্যাক করুন
            </a>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl px-5 py-12 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-parchment-line pb-5">
        <div>
          <span className="font-bengali text-xs font-semibold uppercase tracking-wider text-gold-700">
            আমার অ্যাকাউন্ট
          </span>
          <h1 className="mt-1 font-tiro text-3xl text-espresso">আমার অর্ডারসমূহ (My Orders)</h1>
        </div>
        <a href="/shop" className="btn-outline-dark font-bengali text-xs px-4 py-2">
          নতুন উপহার কিনুন →
        </a>
      </div>

      {error && (
        <div className="rounded-[4px] border border-crimson-300 bg-crimson-50 p-4 font-bengali text-xs text-crimson-700">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-[6px] border border-parchment-line bg-parchment-light p-10 text-center space-y-3">
          <p className="font-bengali text-base text-espresso font-semibold">
            আপনার অ্যাকাউন্টে এখনো কোনো অর্ডার পাওয়া যায়নি।
          </p>
          <p className="font-bengali text-xs text-clay">
            গেস্ট হিসেবে অর্ডার করে থাকলে আপনার অর্ডার নম্বর দিয়ে ট্র্যাক করতে পারেন।
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <a href="/shop" className="btn-gold font-bengali text-xs">
              কলেকশন দেখুন
            </a>
            <a href="/track-order" className="btn-outline-dark font-bengali text-xs">
              Track Order
            </a>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((ord) => {
            const dateStr = ord.createdAt
              ? new Date(ord.createdAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            return (
              <div
                key={ord._id || ord.id || ord.orderNumber}
                className="rounded-[6px] border border-parchment-line bg-parchment-light p-5 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-parchment-line/70 pb-3">
                  <div>
                    <span className="font-sans text-sm font-bold text-ink">
                      {ord.orderNumber}
                    </span>
                    <span className="ml-3 text-xs text-clay">{dateStr}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="rounded-full border border-gold-500/40 bg-gold-50 px-3 py-1 font-bengali font-semibold text-espresso">
                      {STATUS_LABELS[ord.orderStatus] || ord.orderStatus}
                    </span>
                    <span className="rounded-full border border-parchment-border bg-white px-2.5 py-1 text-[11px] uppercase font-medium text-clay">
                      {ord.paymentMethod} · {ord.paymentStatus}
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5 text-xs">
                  {(ord.items || []).map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between text-espresso">
                      <span className="font-bengali">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="font-sans font-medium">
                        {BRAND.currencySymbol}
                        {(item.price * item.quantity).toLocaleString()}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-parchment-line/70 pt-3 text-xs">
                  <div className="text-clay font-bengali">
                    মোট মূল্য:{' '}
                    <strong className="font-sans text-sm text-espresso">
                      {BRAND.currencySymbol}
                      {ord.total.toLocaleString()}
                    </strong>
                    {ord.shippingAddress?.district && (
                      <span className="ml-2">
                        ({ord.shippingAddress.district}, {ord.shippingAddress.division})
                      </span>
                    )}
                  </div>
                  <a
                    href={`/track-order?order=${encodeURIComponent(ord.orderNumber)}`}
                    className="font-bengali font-semibold text-ink hover:text-burgundy underline"
                  >
                    লাইভ ট্র্যাক করুন →
                  </a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
