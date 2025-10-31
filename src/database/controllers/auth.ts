import User from "../models/User";
import { Context } from "grammy";

export const register = async (ctx: Context): Promise<boolean> => {
  try {
    if (!ctx.from?.id) {
      throw new Error("User ID not found in context");
    }
    
    const isUserExist = await User.findOne({ telegramId: ctx.from.id });
    
    if (!isUserExist) {
      const user = new User({
        telegramId: ctx.from.id,
        username: ctx.from.username || undefined,
        role: ["VOLONTER"],
        isBanned: false,
        rating: 0,
        lang: "ru",
      });
      await user.save();
      return false;
    }
    
    return true;
  } catch (err) {
    console.error("❌ Error in user registration:", err);
    throw err;
  }
};

export const getUser = async (telegramId: number) => {
  return await User.findOne({ telegramId });
};

export const getUserById = async (id: string) => {
  return await User.findById(id);
};

export const updateUserLanguage = async (telegramId: number, lang: string) => {
  return await User.findOneAndUpdate(
    { telegramId },
    { lang },
    { new: true }
  );
};

export const getAllAdmins = async () => {
  return await User.find({ role: "ADMIN" });
};

export const updateUserRating = async (userId: string, ratingDelta: number) => {
  const MAX_RATING = 5;
  const user = await User.findById(userId);
  if (!user) return null;

  const newRating = Math.min(user.rating + ratingDelta, MAX_RATING);
  return await User.findByIdAndUpdate(
    userId,
    { rating: newRating },
    { new: true }
  );
};
