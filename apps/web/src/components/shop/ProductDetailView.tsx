import React, { useEffect, useState } from 'react';
import { BRAND, PRODUCT_CATEGORIES } from '@meghpiyon/shared';
import { fetchProductBySlug, getProductShareUrl } from '../../lib/api';
import { addToCart } from '../../lib/cart';

interface ProductData {
  id?: string;
  slug: string;
  name: string;
  nameBn?: string;
  price: number;
  discountPrice?: number;
  category: string;
  description: string;
  image: string;
  stock: number;
  rating?: number;
  reviewCount?: number;
  features: string[];
}

const DEFAULT_FEATURES = [
  'খাঁটি পাইনউড অথবা ক্রাফট প্রেজেন্টেশন বক্স',
  'বাংলা বা ইংরেজিতে নিজস্ব ক্যালিগ্রাফি চিরকুট',
  'প্রিমিয়াম সাটিন ফিতা ও মোড়ক',
  'নিরাপদ ট্রানজিট প্যাকেজিং',
];

export function ProductDetailView() {
  const [product, setProduct] = useState<ProductData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [giftMessage, setGiftMessage] = useState('');
  const [copiedShare, setCopiedShare] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const slug = params.get('slug')?.trim();

    if (!slug) {
      setError('প্রোডাক্ট খুঁজে পাওয়া যায়নি।');
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        const p = await fetchProductBySlug(slug);
        if (cancelled) return;
        if (!p) {
          setError('দুঃখিত, এই উপহারটি আর পাওয়া যাচ্ছে না অথবা সরানো হয়েছে।');
          setLoading(false);
          return;
        }
        const mapped: ProductData = {
          id: p._id || p.id,
          slug: p.slug,
          name: p.name,
          nameBn: p.nameBn || '',
          price: Number(p.price) || 0,
          discountPrice: p.discountPrice ? Number(p.discountPrice) : undefined,
          category: p.category || 'custom-gifts',
          description: p.description || p.shortDescription || '',
          image:
            p.images?.[0] ||
            p.image ||
            'https://images.unsplash.com/photo-1543257580-7269da773bf5?w=800&auto=format&fit=crop&q=80',
          stock: Number(p.stock ?? 0),
          rating: Number(p.rating || 4.9),
          reviewCount: Number(p.reviewCount || 86),
          features:
            Array.isArray(p.features) && p.features.length > 0 ? p.features : DEFAULT_FEATURES,
        };
        setProduct(mapped);
        document.title = `${mapped.name} | ${BRAND.name}`;

        if (typeof (window as any).fbq === 'function') {
          (window as any).fbq('track', 'ViewContent', {
            content_name: mapped.name,
            content_category: mapped.category,
            content_ids: [mapped.slug],
            value: mapped.discountPrice ?? mapped.price,
            currency: 'BDT',
          });
        }
      } catch {
        if (!cancelled) setError('প্রোডাক্ট লোড করতে সমস্যা হয়েছে।');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleAction = (redirectUrl: string) => {
    if (!product || product.stock <= 0) return;
    const unitPrice = product.discountPrice ?? product.price;

    addToCart({
      productId: product.id || product.slug,
      slug: product.slug,
      name: product.name,
      nameBn: product.nameBn || product.name,
      price: Number(unitPrice),
      quantity: 1,
      image: product.image,
      giftWrap: true,
      giftMessage: giftMessage.trim() || undefined,
    });

    if (typeof (window as any).fbq === 'function') {
      (window as any).fbq('track', 'AddToCart', {
        content_name: product.name,
        content_category: product.category,
        content_ids: [product.slug],
        value: unitPrice,
        currency: 'BDT',
      });
    }

    window.location.href = redirectUrl;
  };

  if (loading) {
    return (
      <div className="bg-parchment py-20">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-2 animate-pulse">
            <div className="aspect-[4/5] w-full rounded-[4px] bg-parchment-deep" />
            <div className="space-y-4 py-4">
              <div className="h-4 w-32 rounded bg-parchment-deep" />
              <div className="h-10 w-3/4 rounded bg-parchment-deep" />
              <div className="h-6 w-1/2 rounded bg-parchment-deep" />
              <div className="h-24 w-full rounded bg-parchment-deep" />
              <div className="h-12 w-full rounded bg-parchment-deep" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="bg-parchment py-20">
        <div className="mx-auto max-w-lg px-5 text-center space-y-4">
          <div className="rounded-[6px] border border-parchment-line bg-parchment-light p-10 shadow-sm">
            <span className="text-3xl">✉️</span>
            <h1 className="mt-3 font-tiro text-2xl text-espresso">
              {error || 'প্রোডাক্ট পাওয়া যায়নি'}
            </h1>
            <p className="mt-2 font-bengali text-sm text-clay">
              অনুগ্রহ করে আমাদের কিউরেটেড সংগ্রহ থেকে পছন্দের উপহারটি খুঁজে নিন।
            </p>
            <a
              href="/shop"
              className="btn-gold mt-6 inline-flex font-bengali text-sm"
            >
              সব উপহার দেখুন →
            </a>
          </div>
        </div>
      </div>
    );
  }

  const categoryLabel =
    PRODUCT_CATEGORIES.find((c) => c.id === product.category)?.nameEn || product.category;
  const activePrice = product.discountPrice ?? product.price;
  const inStock = product.stock > 0;

  return (
    <div className="relative bg-parchment">
      <div className="absolute inset-0 paper-grain opacity-60 pointer-events-none" />
      <div className="relative mx-auto max-w-6xl px-5 py-12 sm:px-8">
        {/* Breadcrumb */}
        <nav
          className="flex flex-wrap items-center gap-2 text-[10.5px] font-medium uppercase tracking-[0.18em] text-clay/70"
          aria-label="Breadcrumb"
        >
          <a href="/" className="transition-colors hover:text-ink">
            Home
          </a>
          <span className="text-clay/40">/</span>
          <a href="/shop" className="transition-colors hover:text-ink">
            Collections
          </a>
          <span className="text-clay/40">/</span>
          <span className="text-espresso">{product.name}</span>
        </nav>

        <div className="mt-8 grid grid-cols-1 gap-12 lg:grid-cols-2">
          {/* Gallery */}
          <div>
            <div className="relative">
              <div className="absolute -inset-2.5 rotate-[-1.5deg] rounded-[4px] border border-parchment-line bg-parchment-deep/50" />
              <div className="relative overflow-hidden rounded-[4px] border border-parchment-line bg-parchment-light shadow-[0_30px_60px_-34px_rgba(43,27,23,0.55)]">
                <img
                  src={product.image}
                  alt={product.name}
                  className="aspect-[4/5] w-full object-cover"
                />
              </div>
              <span className="absolute -left-4 -top-4 grid h-14 w-14 -rotate-12 place-items-center rounded-full border border-gold-500/50 bg-gradient-to-br from-gold-200 via-gold-400 to-gold-700 shadow-[0_6px_16px_rgba(0,0,0,0.3)]">
                <span className="font-bengali text-base font-semibold text-ink-deep">ম</span>
              </span>
            </div>

            <div className="mt-6 grid grid-cols-3 gap-3">
              {[
                {
                  label: 'Hand-wrapped',
                  icon: 'M4 8h16v12H4zM4 12h16M12 8v12M12 8S9 3 6.5 4.5 9 8 12 8zm0 0s3-5 5.5-3.5S15 8 12 8z',
                },
                {
                  label: 'Wax-sealed',
                  icon: 'M12 3l7 4v5c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V7l7-4z',
                },
                {
                  label: 'Written note',
                  icon: 'M5 4h14v16H5zM8 8h8M8 12h8M8 16h5',
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-[3px] border border-parchment-line bg-parchment-light px-3 py-3 text-center"
                >
                  <svg
                    className="mx-auto h-4 w-4 text-gold-700"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={1.4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path d={item.icon} />
                  </svg>
                  <p className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] text-clay">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Details */}
          <div>
            <span className="eyebrow">
              <span className="h-px w-7 bg-gold-600/60" />
              {categoryLabel}
            </span>

            <h1 className="mt-4 font-display text-[30px] font-semibold leading-[1.15] text-espresso sm:text-[38px]">
              {product.name}
            </h1>
            {product.nameBn && (
              <p className="mt-2 font-bengali text-sm text-clay">{product.nameBn}</p>
            )}

            <div className="mt-6 flex flex-wrap items-end gap-3">
              <span className="font-display text-[34px] leading-none text-espresso">
                {BRAND.currencySymbol}
                {activePrice}
              </span>
              {product.discountPrice && (
                <span className="text-[15px] text-clay/60 line-through">
                  {BRAND.currencySymbol}
                  {product.price}
                </span>
              )}
              {inStock ? (
                <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-700/25 bg-emerald-600/[0.08] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-emerald-800">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" />
                  In stock · {product.stock}
                </span>
              ) : (
                <span className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-crimson-400/40 bg-crimson-50 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-crimson-700">
                  <span className="h-1.5 w-1.5 rounded-full bg-crimson-600" />
                  Out of stock
                </span>
              )}
            </div>

            <p className="mt-6 text-[14px] leading-relaxed text-clay">{product.description}</p>

            <div className="mt-7 border-t border-parchment-line pt-6">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-700">
                What's Inside
              </h2>
              <ul className="mt-3.5 space-y-2.5">
                {product.features.map((feature, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 text-[13px] leading-relaxed text-espresso/[0.85]"
                  >
                    <svg
                      className="mt-0.5 h-4 w-4 shrink-0 text-gold-600"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={1.6}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M5 12.5l4.5 4.5L19 7" />
                    </svg>
                    {feature}
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7">
              <label
                htmlFor="giftMessage"
                className="block text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-700"
              >
                Complimentary Handwritten Note
              </label>
              <textarea
                id="giftMessage"
                rows={3}
                value={giftMessage}
                onChange={(e) => setGiftMessage(e.target.value)}
                className="field mt-2.5 resize-none"
                placeholder="e.g. প্রিয়জনকে জন্মদিনের অনেক অনেক শুভকামনা!..."
              />
              <p className="mt-2 text-[11px] text-clay/70">
                Our calligrapher writes this by hand on a linen card, tucked inside the parcel.
              </p>
            </div>

            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={!inStock}
                onClick={() => handleAction('/cart')}
                className="btn-gold flex-1 font-bengali text-sm tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
              >
                {inStock ? 'ব্যাগে যোগ করুন' : 'স্টক শেষ'}
              </button>
              <button
                type="button"
                disabled={!inStock}
                onClick={() => handleAction('/checkout')}
                className="btn-outline-dark flex-1 font-bengali text-sm tracking-wide disabled:cursor-not-allowed disabled:opacity-50"
              >
                এখনই অর্ডার করুন
              </button>
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={async () => {
                  const shareUrl = getProductShareUrl(product.slug);
                  try {
                    if (navigator.share) {
                      await navigator.share({
                        title: product.name,
                        text: product.nameBn || product.name,
                        url: shareUrl,
                      });
                      return;
                    }
                    await navigator.clipboard.writeText(shareUrl);
                    setCopiedShare(true);
                    setTimeout(() => setCopiedShare(false), 2000);
                  } catch {
                    // ignore cancelled share sheet
                  }
                }}
                className="inline-flex items-center gap-2 rounded-[3px] border border-gold-500/50 bg-gold-50/70 px-3.5 py-2 font-bengali text-xs font-semibold text-espresso hover:bg-gold-100 transition-colors"
              >
                <span>
                  {copiedShare ? 'শেয়ার লিংক কপি হয়েছে ✓' : 'Facebook / WhatsApp-এ শেয়ার লিংক নিন'}
                </span>
              </button>
            </div>

            <div className="mt-7 rounded-[4px] border border-parchment-line bg-parchment-light p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-gold-700">
                Delivery
              </p>
              <ul className="mt-3 space-y-2 text-[12.5px] leading-relaxed text-clay">
                <li className="flex gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold-600" />
                  Inside Dhaka — delivered within 24–48 hours, same-day express on request.
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold-600" />
                  Outside Dhaka — tracked courier within 3–5 working days.
                </li>
                <li className="flex gap-2.5">
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-gold-600" />
                  Pay by bKash, Nagad, or cash on delivery.
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
