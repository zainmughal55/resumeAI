import { Response } from 'express';
import { z } from 'zod';
import { AuthRequest } from '../middleware/authMiddleware';
import { User } from '../models/User';
import { asyncHandler } from '../utils/asyncHandler';

const updateProfileSchema = z.object({
  name: z.string().min(2).max(100).optional(),
});

export const getProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  res.json({ success: true, data: { user: req.user } });
});

export const updateProfile = asyncHandler(async (req: AuthRequest, res: Response) => {
  const updates = updateProfileSchema.parse(req.body);
  const user = await User.findByIdAndUpdate(req.user!._id, updates, { new: true, runValidators: true });
  res.json({ success: true, data: { user } });
});

export const deleteAccount = asyncHandler(async (req: AuthRequest, res: Response) => {
  await User.findByIdAndDelete(req.user!._id);
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');
  res.json({ success: true, message: 'Account deleted successfully.' });
});
