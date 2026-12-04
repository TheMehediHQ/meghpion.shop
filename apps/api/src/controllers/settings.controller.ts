import { Request, Response } from 'express';
import { getOrCreateStoreSettings, StoreSettingsModel } from '../models/settings.model.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

export class SettingsController {
  public static async getSettings(_req: Request, res: Response): Promise<void> {
    try {
      const settings = await getOrCreateStoreSettings();
      sendSuccess({
        res,
        statusCode: 200,
        message: 'Store settings retrieved',
        data: {
          storeName: settings.storeName,
          supportPhone: settings.supportPhone,
          supportEmail: settings.supportEmail,
          deliveryFeeDhaka: settings.deliveryFeeDhaka,
          deliveryFeeOutside: settings.deliveryFeeOutside,
          freeDeliveryThreshold: settings.freeDeliveryThreshold,
          giftWrapFee: settings.giftWrapFee,
        },
      });
    } catch (error) {
      console.error('Error fetching store settings:', error);
      throw new AppError('Could not load store settings', 500);
    }
  }

  public static async updateSettings(req: Request, res: Response): Promise<void> {
    try {
      const {
        storeName,
        supportPhone,
        supportEmail,
        deliveryFeeDhaka,
        deliveryFeeOutside,
        freeDeliveryThreshold,
        giftWrapFee,
      } = req.body;

      const updates: Record<string, unknown> = {};
      if (typeof storeName === 'string' && storeName.trim()) updates.storeName = storeName.trim();
      if (typeof supportPhone === 'string' && supportPhone.trim()) updates.supportPhone = supportPhone.trim();
      if (typeof supportEmail === 'string' && supportEmail.trim()) updates.supportEmail = supportEmail.trim();
      if (deliveryFeeDhaka !== undefined) updates.deliveryFeeDhaka = Math.max(0, Number(deliveryFeeDhaka) || 0);
      if (deliveryFeeOutside !== undefined) updates.deliveryFeeOutside = Math.max(0, Number(deliveryFeeOutside) || 0);
      if (freeDeliveryThreshold !== undefined) updates.freeDeliveryThreshold = Math.max(0, Number(freeDeliveryThreshold) || 0);
      if (giftWrapFee !== undefined) updates.giftWrapFee = Math.max(0, Number(giftWrapFee) || 0);

      const updated = await StoreSettingsModel.findOneAndUpdate(
        { key: 'store' },
        { $set: updates },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      ).lean();

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Store settings updated',
        data: updated,
      });
    } catch (error) {
      console.error('Error updating store settings:', error);
      throw new AppError('Could not update store settings', 500);
    }
  }
}
