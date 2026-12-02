import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';
import { signAccessToken } from '../utils/jwt.js';

function sanitizeUser(userDoc) {
  const user = userDoc.toObject ? userDoc.toObject() : { ...userDoc };
  delete user.passwordHash;
  return user;
}

export async function register(req, res, next) {
  try {
    const { name, email, password, city, state, gender, age } = req.body;
    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return next(new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS'));
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const user = await User.create({
      name,
      email,
      passwordHash,
      city,
      state,
      gender,
      age,
      role: 'user',
    });

    const token = signAccessToken({ sub: user._id.toString(), role: user.role });
    return res.status(201).json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.isActive) {
      return next(new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    const matches = await bcrypt.compare(password, user.passwordHash);
    if (!matches) {
      return next(new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS'));
    }

    const token = signAccessToken({ sub: user._id.toString(), role: user.role });
    return res.status(200).json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    return next(err);
  }
}
