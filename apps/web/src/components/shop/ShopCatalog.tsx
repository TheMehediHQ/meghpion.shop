import React, { useEffect, useState } from 'react';
import { BRAND, PRODUCT_CATEGORIES } from '@meghpiyon/shared';
import { fetchProducts } from '../../lib/api';

export interface CatalogProduct {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  price: number;
  discountPrice?: number;
  category: string;
  categoryNameBn: string;
  image: string;
  tags: string[];
  rating: number;
  reviewCount: number;
  stock?: number;
}

interface ShopCatalogProps {
  initialProducts: CatalogProduct[];
  initialCategory?: string;
}

function mapApiProduct(p: any): CatalogProduct {
  return {
    id: p._id || p.id,
    name: p.name,
    nameBn: p.nameBn || '',
    slug: p.slug,
    price: Number(p.price) || 0,
    discountPrice: p.discountPrice ? Number(p.discountPrice) : undefined,
    category: p.category || 'custom-gifts',
    categoryNameBn:
      PRODUCT_CATEGORIES.find((c) => c.id === p.category)?.nameBn || p.category,
    image:
      p.images?.[0] ||
      p.image ||
      'https://images.unsplash.com/photo-1543257580-7269da773bf5?w=600&auto=format&fit=crop&q=80',
    tags: Array.isArray(p.tags) ? p.tags : [],
    rating: Number(p.rating || 4.9),
    reviewCount: Number(p.reviewCount || 50),
    stock: p.stock !== undefined ? Number(p.stock) : undefined,
  };
}

export function ShopCatalog({ initialProducts, initialCategory = 'all' }: ShopCatalogProps) {
  const [products, setProducts] = useState<CatalogProduct[]>(initialProducts);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const urlCat = params.get('category');
    if (urlCat) {
      setSelectedCategory(urlCat);
    }

    let cancelled = false;
    (async () => {
      const apiProds = await fetchProducts();
      if (!cancelled && Array.isArray(apiProds) && apiProds.length > 0) {
        setProducts(apiProds.map(mapApiProduct));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleSelectCategory = (catId: string) => {
    setSelectedCategory(catId);
    const url = new URL(window.location.href);
    if (catId === 'all') {
      url.searchParams.delete('category');
    } else {
      url.searchParams.set('category', catId);
    }
    window.history.replaceState({}, '', url.toString());
  };

  const filteredProducts =
    selectedCategory === 'all'
      ? products
      : products.filter((p) => p.category === selectedCategory);

  const currentCatObj = PRODUCT_CATEGORIES.find((c) => c.id === selectedCategory);
  const activeCategoryNameBn = currentCatObj ? currentCatObj.nameBn : 'সকল উপহার সামগ্রী';

  return (
    <>
      {/* Filter Bar & Section Header */}
      <div className="mb-8 flex flex-col justify-between gap-4 border-b border-parchment-line pb-6 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-2 font-bengali text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-700">
            <span className="h-px w-5 bg-gold-500/50" />
            <span>ক্যাটেগরি অনুযায়ী খুঁজুন</span>
          </span>
          <h3 className="mt-1 font-tiro text-2xl sm:text-3xl text-espresso">
            {activeCategoryNameBn}
          </h3>
        </div>

        <p className="font-bengali text-xs sm:text-sm text-clay">
          মোট <strong className="font-sans font-bold text-espresso">{filteredProducts.length}</strong> টি উপহার প্রদর্শিত হচ্ছে
        </p>
      </div>

      {/* Category Filter Pills (Bangla) */}
      <div className="mb-10 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => handleSelectCategory('all')}
          className={`rounded-full border px-4 py-2 font-bengali text-xs font-medium transition-all ${
            selectedCategory === 'all'
              ? 'border-ink bg-ink text-parchment shadow-sm'
              : 'border-parchment-line bg-parchment text-clay hover:border-gold-500 hover:text-espresso'
          }`}
        >
          সব উপহার
        </button>
        {PRODUCT_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleSelectCategory(cat.id)}
              className={`rounded-full border px-4 py-2 font-bengali text-xs font-medium transition-all ${
                isSelected
                  ? 'border-ink bg-ink text-parchment shadow-sm'
                  : 'border-parchment-line bg-parchment text-clay hover:border-gold-500 hover:text-espresso'
              }`}
            >
              {cat.nameBn}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {filteredProducts.length > 0 ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filteredProducts.map((product) => {
            const save = product.discountPrice
              ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
              : 0;
            const cardImage = product.image.includes('images.unsplash.com')
              ? product.image.replace(/([?&])w=\d+/, '$1w=520').replace(/([?&])q=\d+/, '$1q=75')
              : product.image;
            const detailHref = `/product?slug=${encodeURIComponent(product.slug)}`;
            const isOutOfStock = product.stock !== undefined && product.stock <= 0;

            return (
              <article
                key={product.id || product.slug}
                className="group flex flex-col overflow-hidden rounded-[4px] border border-parchment-line bg-parchment-light shadow-[inset_0_1px_0_rgba(255,255,255,0.85),0_22px_44px_-32px_rgba(43,27,23,0.45)] transition-all duration-300 hover:-translate-y-1 hover:border-gold-500/60 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_28px_50px_-28px_rgba(43,27,23,0.5)]"
              >
                <a
                  href={detailHref}
                  className="relative block aspect-[4/5] overflow-hidden bg-parchment-deep"
                >
                  <img
                    src={cardImage}
                    alt={product.name}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
                    {isOutOfStock && (
                      <span className="rounded-full bg-crimson-700/90 px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-parchment backdrop-blur-sm">
                        Out of Stock
                      </span>
                    )}
                    {product.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="rounded-full bg-ink/[0.85] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[0.14em] text-parchment backdrop-blur-sm"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                  {save > 0 && (
                    <span className="absolute bottom-3 left-3 rounded-[2px] bg-gold-400 px-2 py-1 text-[9px] font-bold uppercase tracking-[0.14em] text-ink-deep">
                      Save {save}%
                    </span>
                  )}
                </a>

                <div className="flex flex-1 flex-col p-5">
                  <span className="text-[9.5px] font-semibold uppercase tracking-[0.2em] text-gold-700">
                    {product.category.replace('-', ' ')}
                  </span>
                  <h3 className="mt-2 font-display text-[19px] leading-snug text-espresso">
                    <a href={detailHref} className="transition-colors hover:text-ink">
                      {product.name}
                    </a>
                  </h3>
                  <p className="mt-1 font-bengali text-[13px] font-medium text-clay">
                    {product.nameBn}
                  </p>

                  <div className="mt-auto flex items-baseline justify-between border-t border-parchment-line/60 pt-4">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-[21px] font-semibold text-espresso">
                        {BRAND.currencySymbol}
                        {product.discountPrice ?? product.price}
                      </span>
                      {product.discountPrice && (
                        <span className="text-[12px] text-clay/60 line-through">
                          {BRAND.currencySymbol}
                          {product.price}
                        </span>
                      )}
                    </div>
                    {save > 0 && (
                      <span className="font-sans text-[11px] font-medium text-gold-700">
                        Save {save}%
                      </span>
                    )}
                  </div>

                  <div className="mt-3.5">
                    <a
                      href={detailHref}
                      className="group/btn relative flex w-full items-center justify-center gap-2 rounded-[3px] border border-ink/20 bg-ink px-4 py-2.5 text-center font-bengali text-[13.5px] font-medium text-parchment shadow-sm transition-all duration-200 hover:border-gold-500/70 hover:bg-burgundy hover:text-gold-200 hover:shadow"
                    >
                      <span className="pt-0.5">
                        {isOutOfStock ? 'বিস্তারিত দেখুন' : 'ব্যাগে যোগ করুন'}
                      </span>
                    </a>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mx-auto max-w-md rounded-[6px] border border-parchment-line bg-parchment px-8 py-16 text-center shadow-sm">
          <span className="text-3xl">✉️</span>
          <h4 className="mt-3 font-tiro text-2xl text-espresso">এই ক্যাটাগরিতে এখনো কোনো পণ্য নেই</h4>
          <p className="mt-2 font-bengali text-sm leading-relaxed text-clay">
            আমরা খুব শীঘ্রই এই সংগ্রহে নতুন উপহার যুক্ত করছি। ততক্ষণ আমাদের অন্যান্য সংগ্রহ দেখুন।
          </p>
          <button
            type="button"
            onClick={() => handleSelectCategory('all')}
            className="btn-outline-dark mt-6 font-bengali text-sm inline-block"
          >
            সব উপহার দেখুন
          </button>
        </div>
      )}
    </>
  );
}
