import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { ProductModel } from '../models/product.model.js';
import { env } from '../config/env.config.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class ProductController {
  public static async listProducts(req: Request, res: Response): Promise<void> {
    try {
      const page = Math.max(1, Number(req.query.page) || 1);
      const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
      const skip = (page - 1) * limit;

      const filter: Record<string, any> = {};

      // If requested by admin or explicit showAll=true, don't filter by isAvailable
      if (req.query.showAll !== 'true') {
        filter.isAvailable = true;
      }

      if (req.query.category && req.query.category !== 'all') {
        filter.category = req.query.category;
      }

      if (req.query.isFeatured !== undefined) {
        filter.isFeatured = String(req.query.isFeatured) === 'true';
      }

      if (req.query.search) {
        const searchRegex = new RegExp(String(req.query.search), 'i');
        filter.$or = [
          { name: searchRegex },
          { nameBn: searchRegex },
          { tags: searchRegex },
          { description: searchRegex },
        ];
      }

      const [items, total] = await Promise.all([
        ProductModel.find(filter)
          .sort({ isFeatured: -1, createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean(),
        ProductModel.countDocuments(filter),
      ]);

      const totalPages = Math.ceil(total / limit);

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Products retrieved successfully',
        data: {
          items,
          pagination: {
            total,
            page,
            limit,
            totalPages,
            hasNextPage: page < totalPages,
            hasPrevPage: page > 1,
          },
          filters: {
            category: req.query.category || 'all',
          },
        },
      });
    } catch (error) {
      console.error('Error fetching products:', error);
      throw new AppError('Could not retrieve product catalog', 500);
    }
  }

  public static async getProductBySlug(req: Request, res: Response): Promise<void> {
    try {
      const { slug } = req.params;
      const product = await ProductModel.findOne({ slug, isAvailable: true }).lean();

      if (!product) {
        throw new AppError(`Product with slug '${slug}' not found`, 404);
      }

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Product retrieved successfully',
        data: product,
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error fetching product by slug:', error);
      throw new AppError('Could not retrieve product details', 500);
    }
  }

  /**
   * Server-rendered OpenGraph HTML page for Facebook/Messenger/WhatsApp link previews.
   * Crawlers read og:image/og:title from <head>, while human visitors redirect to /product?slug=...
   */
  public static async shareProductPage(req: Request, res: Response): Promise<void> {
    try {
      const slug = String(req.params.slug || '').trim();
      const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
      const forwardedHost = String(req.headers['x-forwarded-host'] || '').split(',')[0].trim();
      const dynamicOrigin =
        forwardedHost && !forwardedHost.includes('localhost')
          ? `${forwardedProto || 'https'}://${forwardedHost}`
          : '';
      const webOrigin = (
        env.FRONTEND_URL ||
        dynamicOrigin ||
        (env.NODE_ENV === 'production' ? 'https://meghpeon.shop' : 'http://localhost:3000')
      ).replace(/\/+$/, '');

      const targetUrl = slug
        ? `${webOrigin}/product?slug=${encodeURIComponent(slug)}`
        : `${webOrigin}/shop`;

      const product = slug
        ? await ProductModel.findOne({ slug, isAvailable: true }).lean()
        : null;

      if (!product) {
        res.redirect(302, `${webOrigin}/shop`);
        return;
      }

      const activePrice = product.discountPrice ?? product.price;
      const title = `${product.name}${product.nameBn ? ` (${product.nameBn})` : ''} — ৳${activePrice} | Meghpeon`;
      const description =
        product.shortDescription ||
        product.description ||
        'মেঘপিয়নের কিউরেটেড উপহার—হাতে লেখা চিরকুট ও ওয়াক্স সিলমোহরে মোড়ানো।';
      const rawImage = product.images?.[0] || '';
      const ogImage =
        rawImage.startsWith('https://') || rawImage.startsWith('http://') ? rawImage : '';
      const shareUrl = `${webOrigin}/p/${encodeURIComponent(product.slug)}`;

      const html = `<!doctype html>
<html lang="bn-BD">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(title)}</title>
  <meta name="description" content="${escapeHtml(description)}" />
  <meta property="og:type" content="product" />
  <meta property="og:site_name" content="Meghpeon — মেঘপিয়ন" />
  <meta property="og:title" content="${escapeHtml(title)}" />
  <meta property="og:description" content="${escapeHtml(description)}" />
  <meta property="og:url" content="${escapeHtml(shareUrl)}" />
  ${ogImage ? `<meta property="og:image" content="${escapeHtml(ogImage)}" />` : ''}
  ${ogImage ? `<meta property="og:image:secure_url" content="${escapeHtml(ogImage)}" />` : ''}
  <meta property="product:price:amount" content="${activePrice}" />
  <meta property="product:price:currency" content="BDT" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(title)}" />
  <meta name="twitter:description" content="${escapeHtml(description)}" />
  ${ogImage ? `<meta name="twitter:image" content="${escapeHtml(ogImage)}" />` : ''}
  <meta http-equiv="refresh" content="0;url=${escapeHtml(targetUrl)}" />
</head>
<body style="font-family:sans-serif;background:#F6F1E4;color:#2B1B17;padding:2rem;text-align:center;">
  <p>Redirecting to <a href="${escapeHtml(targetUrl)}" style="color:#3D0C11;font-weight:bold;">${escapeHtml(product.name)}</a>...</p>
</body>
</html>`;

      res.status(200).type('html').send(html);
    } catch (error) {
      console.error('Share preview error:', error);
      res.status(500).send('Unable to load product preview');
    }
  }

  public static async createProduct(req: Request, res: Response): Promise<void> {
    try {
      const {
        name,
        nameBn,
        slug,
        price,
        discountPrice,
        stock,
        category,
        description,
        shortDescription,
        images,
        image,
        tags,
        isFeatured,
        isAvailable,
        giftWrapAvailable,
      } = req.body;

      if (!name || price === undefined) {
        throw new AppError('Name and price are required', 400);
      }

      // Generate or clean slug
      let finalSlug = slug
        ? String(slug).toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')
        : name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');

      if (!finalSlug) finalSlug = `gift-${Date.now()}`;

      // Check slug collision
      const existing = await ProductModel.findOne({ slug: finalSlug });
      if (existing) {
        finalSlug = `${finalSlug}-${Date.now().toString().slice(-4)}`;
      }

      // Normalize images
      const normalizedImages = Array.isArray(images) && images.length > 0
        ? images
        : [image || 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?w=600&auto=format&fit=crop&q=80'];

      const normalizedTags = Array.isArray(tags)
        ? tags
        : typeof tags === 'string'
        ? tags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : ['Curated'];

      const product = await ProductModel.create({
        name,
        nameBn: nameBn || '',
        slug: finalSlug,
        price: Number(price),
        discountPrice: discountPrice ? Number(discountPrice) : undefined,
        stock: Number(stock ?? 10),
        category: category || 'gift-boxes',
        description: description || shortDescription || `${name} - Handcrafted curated gift from Meghpeon`,
        shortDescription: shortDescription || description?.slice(0, 100),
        images: normalizedImages,
        tags: normalizedTags,
        isFeatured: Boolean(isFeatured),
        isAvailable: isAvailable !== false,
        giftWrapAvailable: giftWrapAvailable !== false,
        rating: 5,
        reviewCount: 0,
      });

      sendSuccess({
        res,
        statusCode: 201,
        message: 'Product created successfully',
        data: product,
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error creating product:', error);
      throw new AppError('Could not create product', 500);
    }
  }

  public static async updateProduct(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const updates = { ...req.body };

      if (updates.image && (!updates.images || updates.images.length === 0)) {
        updates.images = [updates.image];
      }

      if (typeof updates.tags === 'string') {
        updates.tags = updates.tags.split(',').map((t: string) => t.trim()).filter(Boolean);
      }

      const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };
      const product = await ProductModel.findOneAndUpdate(query, { $set: updates }, { new: true });

      if (!product) {
        throw new AppError('Product not found', 404);
      }

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Product updated successfully',
        data: product,
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error updating product:', error);
      throw new AppError('Could not update product', 500);
    }
  }

  public static async deleteProduct(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { slug: id };

      const product = await ProductModel.findOneAndDelete(query);
      if (!product) {
        throw new AppError('Product not found', 404);
      }

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Product deleted successfully',
        data: { id: product._id, slug: product.slug },
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error deleting product:', error);
      throw new AppError('Could not delete product', 500);
    }
  }
}
