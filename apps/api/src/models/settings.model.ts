import mongoose, { Document, Schema } from 'mongoose';
import { BRAND, DELIVERY_DEFAULTS } from '@meghpiyon/shared';

export interface IStoreSettingsDocument extends Document {
  key: string;
  storeName: string;
  supportPhone: string;
  supportEmail: string;
  deliveryFeeDhaka: number;
  deliveryFeeOutside: number;
  freeDeliveryThreshold: number;
  giftWrapFee: number;
  updatedAt: Date;
}

export interface StoreSettingsValues {
  storeName: string;
  supportPhone: string;
  supportEmail: string;
  deliveryFeeDhaka: number;
  deliveryFeeOutside: number;
  freeDeliveryThreshold: number;
  giftWrapFee: number;
}

const StoreSettingsSchema = new Schema<IStoreSettingsDocument>(
  {
    key: { type: String, required: true, unique: true, default: 'store' },
    storeName: { type: String, required: true, default: BRAND.name },
    supportPhone: { type: String, required: true, default: BRAND.supportPhone },
    supportEmail: { type: String, required: true, default: BRAND.supportEmail },
    deliveryFeeDhaka: { type: Number, required: true, min: 0, default: DELIVERY_DEFAULTS.insideDhakaFee },
    deliveryFeeOutside: { type: Number, required: true, min: 0, default: DELIVERY_DEFAULTS.outsideDhakaFee },
    freeDeliveryThreshold: {
      type: Number,
      required: true,
      min: 0,
      default: DELIVERY_DEFAULTS.freeDeliveryThreshold,
    },
    giftWrapFee: { type: Number, required: true, min: 0, default: DELIVERY_DEFAULTS.giftWrapFee },
  },
  { timestamps: true }
);

export const StoreSettingsModel = mongoose.model<IStoreSettingsDocument>('StoreSettings', StoreSettingsSchema);

export async function getOrCreateStoreSettings(): Promise<StoreSettingsValues> {
  const existing = await StoreSettingsModel.findOne({ key: 'store' }).lean();
  const doc = existing ?? (await StoreSettingsModel.create({ key: 'store' })).toObject();

  return {
    storeName: doc.storeName || BRAND.name,
    supportPhone: doc.supportPhone || BRAND.supportPhone,
    supportEmail: doc.supportEmail || BRAND.supportEmail,
    deliveryFeeDhaka: Number(doc.deliveryFeeDhaka ?? DELIVERY_DEFAULTS.insideDhakaFee),
    deliveryFeeOutside: Number(doc.deliveryFeeOutside ?? DELIVERY_DEFAULTS.outsideDhakaFee),
    freeDeliveryThreshold: Number(doc.freeDeliveryThreshold ?? DELIVERY_DEFAULTS.freeDeliveryThreshold),
    giftWrapFee: Number(doc.giftWrapFee ?? DELIVERY_DEFAULTS.giftWrapFee),
  };
}
