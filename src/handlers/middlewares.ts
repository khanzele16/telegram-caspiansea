import { Context, NextFunction } from "grammy";
import { register, getUser } from "../database/controllers/auth";
import { IRole } from "../types/models";

// Middleware для автоматической регистрации пользователей
export const ensureUser = async (ctx: Context, next: NextFunction) => {
  try {
    if (!ctx.from?.id) {
      return;
    }

    const isExisting = await register(ctx);

    if (!isExisting) {
      console.log(
        `✅ New user registered: ${ctx.from.id} (@${ctx.from.username})`
      );
    }

    await next();
  } catch (error) {
    console.error("❌ Error in ensureUser middleware:", error);
    console.error("❌ Полная информация об ошибке:", error);
    await ctx.reply("An error occurred. Please try again later.");
  }
};

// Middleware для проверки ролей
export const requireRole = (allowedRoles: IRole[]) => {
  return async (ctx: Context, next: NextFunction) => {
    try {
      if (!ctx.from?.id) {
        return;
      }

      const user = await getUser(ctx.from.id);

      if (!user) {
        await ctx.reply("❌ Пользователь не найден. Используйте /start для регистрации.");
        return;
      }

      if (user.isBanned) {
        await ctx.reply("❌ You are banned.");
        return;
      }

      const hasRole = user.role.some((role) => allowedRoles.includes(role));

      if (!hasRole) {
        await ctx.reply("❌ You don't have permission to perform this action.");
        return;
      }

      await next();
    } catch (error) {
      console.error("❌ Error in requireRole middleware:", error);
      console.error("❌ Полная информация об ошибке:", error);
      await ctx.reply("An error occurred. Please try again later.");
    }
  };
};
