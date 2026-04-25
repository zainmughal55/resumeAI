import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { User, IUser } from '../models/User';
import { ApiError } from '../utils/ApiError';
import { asyncHandler } from '../utils/asyncHandler';

export interface AuthRequest extends Request {
  user?: IUser;
}

export const protect = asyncHandler(async (req: AuthRequest, _res: Response, next: NextFunction) => {
  const token =
    req.cookies?.accessToken ||
    (req.headers.authorization?.startsWith('Bearer ') ? req.headers.authorization.split(' ')[1] : undefined);

  if (!token) throw new ApiError(401, 'Not authenticated. Please log in.');

  let decoded: { id: string };
  try {
    decoded = jwt.verify(token, env.JWT_ACCESS_SECRET) as { id: string };
  } catch {
    throw new ApiError(401, 'Token is invalid or has expired. Please log in again.');
  }

  const user = await User.findById(decoded.id).select('+password');
  if (!user) throw new ApiError(401, 'The user belonging to this token no longer exists.');

  // Reset monthly usage if the calendar month has changed
  const now = new Date();
  const resetDate = new Date(user.usageResetAt);
  if (
    now.getMonth() !== resetDate.getMonth() ||
    now.getFullYear() !== resetDate.getFullYear()
  ) {
    user.usageThisMonth = 0;
    user.usageResetAt = now;
    await user.save();
  }

  req.user = user;
  next();
});
