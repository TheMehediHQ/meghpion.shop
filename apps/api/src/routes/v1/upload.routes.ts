import { Router } from 'express';
import { UploadController } from '../../controllers/upload.controller.js';
import { requireAuth, requireRole } from '../../middleware/auth.middleware.js';

export const uploadRouter = Router();

uploadRouter.post(
  '/image',
  requireAuth,
  requireRole('admin', 'employee', 'moderator'),
  UploadController.uploadImage
);
