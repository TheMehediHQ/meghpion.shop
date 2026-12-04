import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { calculateDeliveryFee, CUSTOM_HAMPER_BOX_PRICES } from '@meghpiyon/shared';
import { OrderModel } from '../models/order.model.js';
import { ProductModel } from '../models/product.model.js';
import { UserModel } from '../models/user.model.js';
import { getOrCreateStoreSettings } from '../models/settings.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';
import type { AuthenticatedRequest } from '../middleware/auth.middleware.js';

export class OrderController {
  public static async createOrder(req: AuthenticatedRequest, res: Response): Promise<void> {
    const decremented: Array<{ productId: mongoose.Types.ObjectId; qty: number }> = [];
    try {
      const { items, shippingAddress, paymentMethod, giftWrap } = req.body;

      // Load live catalog products matching submitted items (_id or slug)
      const objectIds: mongoose.Types.ObjectId[] = [];
      const slugs: string[] = [];
      for (const item of items) {
        const pid = String(item.productId || '').trim();
        if (mongoose.Types.ObjectId.isValid(pid)) {
          objectIds.push(new mongoose.Types.ObjectId(pid));
        } else if (pid) {
          slugs.push(pid);
        }
      }

      const dbProducts =
        objectIds.length > 0 || slugs.length > 0
          ? await ProductModel.find({
              $or: [
                ...(objectIds.length > 0 ? [{ _id: { $in: objectIds } }] : []),
                ...(slugs.length > 0 ? [{ slug: { $in: slugs } }] : []),
              ],
            }).lean()
          : [];

      const byId = new Map(dbProducts.map((p) => [String(p._id), p]));
      const bySlug = new Map(dbProducts.map((p) => [p.slug, p]));

      // Aggregate requested quantity per DB product for stock verification
      const qtyByDbProduct = new Map<string, { product: (typeof dbProducts)[number]; qty: number }>();
      const verifiedItems = [];

      for (const item of items) {
        const pid = String(item.productId || '').trim();
        const qty = Math.max(1, Math.floor(Number(item.quantity) || 1));
        const matched = byId.get(pid) || bySlug.get(pid);

        if (matched) {
          if (matched.isAvailable === false) {
            throw new AppError(`'${matched.name}' এই মুহূর্তে উপলব্ধ নয়।`, 400);
          }

          const key = String(matched._id);
          const entry = qtyByDbProduct.get(key) || { product: matched, qty: 0 };
          entry.qty += qty;
          qtyByDbProduct.set(key, entry);

          const authoritativePrice = Number(matched.discountPrice ?? matched.price);
          verifiedItems.push({
            ...item,
            productId: String(matched._id),
            name: item.name || matched.nameBn || matched.name,
            price: authoritativePrice,
            quantity: qty,
            image: item.image || matched.images?.[0],
          });
        } else if (CUSTOM_HAMPER_BOX_PRICES[pid] !== undefined) {
          verifiedItems.push({
            ...item,
            price: CUSTOM_HAMPER_BOX_PRICES[pid],
            quantity: qty,
          });
        } else {
          verifiedItems.push({
            ...item,
            price: Number(item.price),
            quantity: qty,
          });
        }
      }

      // Check & atomically decrement stock for all matched MongoDB products
      for (const { product, qty } of qtyByDbProduct.values()) {
        if ((product.stock ?? 0) < qty) {
          throw new AppError(
            `'${product.nameBn || product.name}' পর্যাপ্ত স্টকে নেই (মজুত আছে: ${product.stock ?? 0}টি)।`,
            400
          );
        }
      }

      for (const { product, qty } of qtyByDbProduct.values()) {
        const updated = await ProductModel.findOneAndUpdate(
          { _id: product._id, stock: { $gte: qty } },
          { $inc: { stock: -qty } },
          { new: true }
        );
        if (!updated) {
          throw new AppError(
            `'${product.nameBn || product.name}'-এর স্টক শেষ হয়ে গেছে।`,
            409
          );
        }
        decremented.push({ productId: updated._id as mongoose.Types.ObjectId, qty });
      }

      const settings = await getOrCreateStoreSettings();
      const subtotal = verifiedItems.reduce((sum: number, item: any) => sum + item.price * item.quantity, 0);
      const deliveryFee = calculateDeliveryFee(shippingAddress.division, subtotal, {
        deliveryFeeDhaka: settings.deliveryFeeDhaka,
        deliveryFeeOutside: settings.deliveryFeeOutside,
        freeDeliveryThreshold: settings.freeDeliveryThreshold,
      });
      const giftWrapFee = giftWrap ? settings.giftWrapFee : 0;
      const total = subtotal + deliveryFee + giftWrapFee;

      let orderNumber = `MP-${Math.floor(10000 + Math.random() * 90000)}`;
      const existingOrder = await OrderModel.findOne({ orderNumber }).select('_id').lean();
      if (existingOrder) {
        orderNumber = `MP-${Date.now().toString().slice(-6)}`;
      }

      const timeline = [
        {
          status: 'pending' as const,
          timestamp: new Date(),
          description: 'অর্ডার সফলভাবে গ্রহণ করা হয়েছে ও ভেরিফিকেশনের অপেক্ষায় আছে',
          location: 'Dhaka Central Hub',
        },
      ];

      const userId =
        req.user?.userId && mongoose.Types.ObjectId.isValid(req.user.userId)
          ? new mongoose.Types.ObjectId(req.user.userId)
          : undefined;

      const order = await OrderModel.create({
        orderNumber,
        ...(userId ? { userId } : {}),
        items: verifiedItems,
        shippingAddress,
        paymentMethod,
        paymentStatus: 'pending',
        orderStatus: 'pending',
        subtotal,
        deliveryFee,
        giftWrapFee,
        discount: 0,
        total,
        timeline,
      });

      sendSuccess({
        res,
        statusCode: 201,
        message: 'Order placed successfully',
        data: order,
      });
    } catch (error) {
      // Rollback any decremented stock if order creation failed partway
      if (decremented.length > 0) {
        await Promise.all(
          decremented.map((entry) =>
            ProductModel.updateOne({ _id: entry.productId }, { $inc: { stock: entry.qty } }).catch(() => {})
          )
        );
      }
      if (error instanceof AppError) throw error;
      console.error('Error creating order:', error);
      throw new AppError('Could not process order', 500);
    }
  }

  public static async getMyOrders(req: AuthenticatedRequest, res: Response): Promise<void> {
    try {
      if (!req.user) {
        throw new AppError('Authentication required', 401);
      }

      const user = await UserModel.findById(req.user.userId).select('phone').lean();
      const orFilters: Record<string, unknown>[] = [];

      if (mongoose.Types.ObjectId.isValid(req.user.userId)) {
        orFilters.push({ userId: new mongoose.Types.ObjectId(req.user.userId) });
      }
      if (user?.phone) {
        orFilters.push({ 'shippingAddress.phone': user.phone });
      }

      const orders =
        orFilters.length > 0
          ? await OrderModel.find({ $or: orFilters }).sort({ createdAt: -1 }).limit(50).lean()
          : [];

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Customer orders retrieved successfully',
        data: orders,
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error loading customer orders:', error);
      throw new AppError('Could not retrieve your orders', 500);
    }
  }

  public static async trackOrder(req: Request, res: Response): Promise<void> {
    try {
      const { orderNumber } = req.params;
      const order = await OrderModel.findOne({ orderNumber }).lean();

      if (!order) {
        throw new AppError(`Order '${orderNumber}' not found`, 404);
      }

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Order tracking details retrieved',
        data: order,
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error tracking order:', error);
      throw new AppError('Could not track order', 500);
    }
  }

  public static async listOrders(_req: Request, res: Response): Promise<void> {
    try {
      const orders = await OrderModel.find().sort({ createdAt: -1 }).limit(100).lean();
      sendSuccess({
        res,
        statusCode: 200,
        message: 'Orders retrieved successfully',
        data: orders,
      });
    } catch (error) {
      console.error('Error listing orders:', error);
      throw new AppError('Could not retrieve orders', 500);
    }
  }

  public static async updateOrderStatus(req: Request, res: Response): Promise<void> {
    try {
      const id = String(req.params.id);
      const { orderStatus, paymentStatus, note } = req.body;

      const query = mongoose.Types.ObjectId.isValid(id) ? { _id: id } : { orderNumber: id };
      const order = await OrderModel.findOne(query);

      if (!order) {
        throw new AppError('Order not found', 404);
      }

      const previousStatus = order.orderStatus;

      if (orderStatus && order.orderStatus !== orderStatus) {
        order.orderStatus = orderStatus;
        order.timeline.push({
          status: orderStatus,
          timestamp: new Date(),
          description: note || `অর্ডারের বর্তমান অবস্থা: ${orderStatus}`,
          location: 'Dhaka Hub',
        });

        // Restore product stock when an active order is cancelled
        if (orderStatus === 'cancelled' && previousStatus !== 'cancelled') {
          await Promise.all(
            order.items.map(async (item) => {
              const pid = String(item.productId || '');
              const qty = Math.max(1, Number(item.quantity) || 1);
              const filter = mongoose.Types.ObjectId.isValid(pid) ? { _id: pid } : { slug: pid };
              await ProductModel.updateOne(filter, { $inc: { stock: qty } }).catch(() => {});
            })
          );
        }
      }

      if (paymentStatus) {
        order.paymentStatus = paymentStatus;
      }

      await order.save();

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Order updated successfully',
        data: order,
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Error updating order:', error);
      throw new AppError('Could not update order', 500);
    }
  }
}
