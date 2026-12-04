import crypto from 'node:crypto';
import { Request, Response } from 'express';
import { env } from '../config/env.config.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { AppError } from '../utils/appError.js';

interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function getCloudinaryCredentials(): CloudinaryCredentials | null {
  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    return {
      cloudName: env.CLOUDINARY_CLOUD_NAME.trim(),
      apiKey: env.CLOUDINARY_API_KEY.trim(),
      apiSecret: env.CLOUDINARY_API_SECRET.trim(),
    };
  }

  if (env.CLOUDINARY_URL) {
    try {
      const parsed = new URL(env.CLOUDINARY_URL.trim());
      if (parsed.protocol === 'cloudinary:' && parsed.username && parsed.password && parsed.hostname) {
        return {
          cloudName: parsed.hostname,
          apiKey: decodeURIComponent(parsed.username),
          apiSecret: decodeURIComponent(parsed.password),
        };
      }
    } catch {
      // ignore malformed URL
    }
  }

  return null;
}

export class UploadController {
  /**
   * Accepts an optimized base64 image Data URL from the Admin Panel and
   * uploads it to Cloudinary CDN (when configured) so products get a public
   * HTTPS URL compatible with Facebook/WhatsApp link previews (og:image).
   */
  public static async uploadImage(req: Request, res: Response): Promise<void> {
    try {
      const imageDataUrl = String(req.body?.imageDataUrl || req.body?.file || '').trim();
      if (!imageDataUrl.startsWith('data:image/')) {
        throw new AppError('Valid image data URL is required', 400);
      }

      const creds = getCloudinaryCredentials();
      if (!creds) {
        sendSuccess({
          res,
          statusCode: 200,
          message: 'Cloudinary credentials not configured; using inline optimized image',
          data: {
            url: imageDataUrl,
            provider: 'inline-fallback',
          },
        });
        return;
      }

      const timestamp = Math.floor(Date.now() / 1000);
      const folder = 'meghpeon/products';
      const paramsToSign = `folder=${folder}&timestamp=${timestamp}${creds.apiSecret}`;
      const signature = crypto.createHash('sha1').update(paramsToSign).digest('hex');

      const form = new FormData();
      form.append('file', imageDataUrl);
      form.append('api_key', creds.apiKey);
      form.append('timestamp', String(timestamp));
      form.append('folder', folder);
      form.append('signature', signature);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(creds.cloudName)}/image/upload`,
        {
          method: 'POST',
          body: form,
        }
      );

      const result = (await uploadRes.json().catch(() => ({}))) as {
        secure_url?: string;
        public_id?: string;
        error?: { message?: string };
      };

      if (!uploadRes.ok || !result.secure_url) {
        throw new AppError(
          result.error?.message || `Cloudinary upload failed (${uploadRes.status})`,
          502
        );
      }

      sendSuccess({
        res,
        statusCode: 200,
        message: 'Image uploaded to Cloudinary successfully',
        data: {
          url: result.secure_url,
          publicId: result.public_id,
          provider: 'cloudinary',
        },
      });
    } catch (error) {
      if (error instanceof AppError) throw error;
      console.error('Upload error:', error);
      throw new AppError('Failed to upload image', 500);
    }
  }
}
