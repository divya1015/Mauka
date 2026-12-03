import { Notification } from '../models/Notification.js';
import { SavedOpportunity } from '../models/SavedOpportunity.js';
import { User } from '../models/User.js';
import { UserPreference } from '../models/UserPreference.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getMe(req, res, next) {
  try {
    const preferences = await UserPreference.findOne({ user: req.user._id }).lean();
    return res.status(200).json({
      success: true,
      data: {
        user: req.user,
        preferences: preferences || null,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMe(req, res, next) {
  try {
    const updatedUser = await User.findByIdAndUpdate(
      req.user._id,
      { $set: req.body },
      { new: true, runValidators: true }
    ).lean();

    if (!updatedUser) {
      return next(new AppError('User not found', 404, 'NOT_FOUND'));
    }

    return res.status(200).json({
      success: true,
      data: { user: updatedUser },
    });
  } catch (err) {
    return next(err);
  }
}

export async function saveOnboarding(req, res, next) {
  try {
    const {
      city,
      gender,
      age,
      educationLevel,
      qualification,
      primaryGoal,
      interests,
      skills,
      preferredOpportunityTypes,
      preferredCities,
      talentProfile,
      jobProfile,
      studentProfile,
    } = req.body;

    const userUpdate = { onboardingCompleted: true };
    if (city !== undefined) userUpdate.city = city;
    if (gender !== undefined) userUpdate.gender = gender;
    if (age !== undefined) userUpdate.age = age;
    if (educationLevel !== undefined) userUpdate.educationLevel = educationLevel;
    if (qualification !== undefined) userUpdate.qualification = qualification;

    const [user, preferences] = await Promise.all([
      User.findByIdAndUpdate(req.user._id, { $set: userUpdate }, { new: true }).lean(),
      UserPreference.findOneAndUpdate(
        { user: req.user._id },
        {
          $set: {
            user: req.user._id,
            primaryGoal,
            interests,
            skills,
            preferredOpportunityTypes,
            preferredCities,
            ...(talentProfile ? { talentProfile } : {}),
            ...(jobProfile ? { jobProfile } : {}),
            ...(studentProfile ? { studentProfile } : {}),
          },
        },
        { upsert: true, new: true, runValidators: true }
      ).lean(),
    ]);

    return res.status(200).json({
      success: true,
      data: { user, preferences },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listSavedOpportunities(req, res, next) {
  try {
    const saved = await SavedOpportunity.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate('opportunity')
      .lean();

    return res.status(200).json({
      success: true,
      data: saved.filter((item) => item.opportunity),
    });
  } catch (err) {
    return next(err);
  }
}

export async function listNotifications(req, res, next) {
  try {
    const items = await Notification.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return res.status(200).json({
      success: true,
      data: items,
    });
  } catch (err) {
    return next(err);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    await Notification.updateOne(
      { _id: req.params.id, user: req.user._id },
      { $set: { isRead: true } }
    );
    return res.status(200).json({ success: true, data: { read: true } });
  } catch (err) {
    return next(err);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      { user: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );
    return res.status(200).json({ success: true, data: { readAll: true } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteMe(req, res, next) {
  try {
    const userId = req.user._id;
    await Promise.all([
      UserPreference.deleteMany({ user: userId }),
      SavedOpportunity.deleteMany({ user: userId }),
      Notification.deleteMany({ user: userId }),
      User.deleteOne({ _id: userId }),
    ]);
    return res.status(200).json({ success: true, data: { deleted: true } });
  } catch (err) {
    return next(err);
  }
}
