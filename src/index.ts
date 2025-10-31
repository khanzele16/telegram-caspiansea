import dotenv from "dotenv";
import mongoose from "mongoose";
import { commands } from "./config";
import { I18n } from "@grammyjs/i18n";
import { hydrate } from "@grammyjs/hydrate";
import { initialSession } from "./shared/session";
import { freeStorage } from "@grammyjs/storage-free";
import { conversations, createConversation } from "@grammyjs/conversations";
import { Bot, GrammyError, HttpError, InlineKeyboard, NextFunction, session } from "grammy";
import { MyContext, MyConversationContext } from "./types/bot";
import { messageHandler } from "./handlers";
import { languageConversation } from "./handlers/conversations";
import { ensureUser, requireRole } from "./handlers/middlewares";
import { createTaskConversation } from "./handlers/taskConversation";
import { languageKeyboard } from "./shared/keyboards";
import { getAllTasks, getTasksByAuthor } from "./database/controllers/task";

// Функция для отображения задачи в виде слайдера
async function showTaskSlider(ctx: MyContext, tasks: any[], index: number, type: "my" | "all") {
  const task = tasks[index];
  const categories = task.categories?.map((cat: any) => cat.name).join(", ") || "Нет категорий";
  const author = task.author as any;
  const authorName = author?.username || author?.telegramId || "Неизвестен";

  const taskText = `
📋 <b>${task.title}</b>

📝 Описание: ${task.description || "Нет описания"}
🗂 Категории: ${categories}
👤 Автор: @${authorName}
📍 Координаты: ${task.location.latitude}, ${task.location.longtitude}
${task.isAccepted ? "✅ Принято" : "⏳ Ожидает"}
${task.isCompleted ? "✔️ Выполнено" : "📝 В процессе"}
📅 Создано: ${task.createdAt ? new Date(task.createdAt).toLocaleString("ru") : "Неизвестно"}

Задача ${index + 1} из ${tasks.length}
  `;

  const keyboard = new InlineKeyboard();

  // Навигация
  if (index > 0) {
    keyboard.text("⬅️ Назад", `task_nav:${type}:${index - 1}`);
  }
  if (index < tasks.length - 1) {
    keyboard.text("➡️ Вперёд", `task_nav:${type}:${index + 1}`);
  }

  keyboard.row();

  // Дополнительные кнопки для админов
  if (type === "all" && !task.isAccepted) {
    keyboard.text("✅ Принять", `accept_task:${task._id.toString()}`);
  }
  if (type === "all" && task.isAccepted && !task.isCompleted) {
    keyboard.text("✔️ Завершить", `complete_task:${task._id.toString()}`);
  }

  // Показываем фото если есть
  if (task.media && task.media.length > 0) {
    const firstPhoto = task.media.find((m: any) => m.type === "photo");
    if (firstPhoto) {
      // Используем URL с backend, если есть, иначе file_id из Telegram
      const photoSource = firstPhoto.url || firstPhoto.file_id;
      
      if (firstPhoto.url) {
        // Фото с backend - отправляем как URL
        await ctx.reply(taskText + `\n\n📸 <a href="${firstPhoto.url}">Просмотр фото</a>`, {
          parse_mode: "HTML",
          reply_markup: keyboard,
        });
      } else if (firstPhoto.file_id) {
        // Фото из Telegram
        await ctx.replyWithPhoto(firstPhoto.file_id, {
          caption: taskText,
          parse_mode: "HTML",
          reply_markup: keyboard,
        });
      }
      return;
    }
  }

  await ctx.reply(taskText, {
    parse_mode: "HTML",
    reply_markup: keyboard,
  });
}

dotenv.config({ path: "src/.env" });

const bot = new Bot<MyContext>(process.env.BOT_TOKEN as string);

bot.api.setMyCommands(
  commands.map((cmd) => ({
    command: cmd.command,
    description: cmd.description,
  }))
);

mongoose
  .connect(process.env.MONGO_URL as string, { dbName: "test" })
  .then(() => console.log("✅ База данных подключена успешно"))
  .catch((err) => {
    console.error("❌ Ошибка подключения к базе данных:", err);
    process.exit(1);
  });

bot.use(
  session({
    initial: initialSession,
    // @ts-ignore
    storage: freeStorage<ISessionData>(bot.token),
  })
);

export const i18n = new I18n<MyContext>({
  useSession: true,
  defaultLocale: "ru",
  directory: "C:\\Projects\\Telegram\\telegram-caspiansea\\src\\locales",
});

console.log("Loading locales from:", "src/locales");

bot.use(i18n);
bot.use(ensureUser);
bot.use(
  conversations<MyContext, MyConversationContext>({ plugins: [hydrate()] })
);

bot.use(createConversation(languageConversation));
bot.use(createConversation(createTaskConversation));

bot.command("start", async (ctx) => {
  await ctx.reply(ctx.t("startWelcome"), {
    reply_markup: languageKeyboard,
  });
});

bot.command("lang", async (ctx) => {
  await ctx.reply(ctx.t("langSelect"), {
    reply_markup: languageKeyboard,
  });
});

bot.command("newtask", async (ctx) => {
  await ctx.conversation.enter("createTaskConversation");
});

bot.command("mytasks", async (ctx) => {
  if (!ctx.from || typeof ctx.from.id !== "number") {
    await ctx.reply("❌ User not found. Please use /start first.");
    return;
  }

  const { getUser } = await import("./database/controllers/auth");
  const user = await getUser(ctx.from.id);

  if (!user) {
    await ctx.reply("❌ User not found. Please use /start first.");
    return;
  }

  const tasks = await getTasksByAuthor(user._id.toString());
  if (!tasks.length) {
    await ctx.reply(ctx.t("mytasksEmpty"));
    return;
  }

  // Показываем первую задачу в слайдере
  await showTaskSlider(ctx, tasks, 0, "my");
});

bot.command("profile", async (ctx) => {
  if (!ctx.from || typeof ctx.from.id !== "number") {
    await ctx.reply("❌ User not found. Please use /start first.");
    return;
  }

  const { getUser } = await import("./database/controllers/auth");
  const { getCreatedTasksCountByAuthor, getCompletedTasksCountByAuthor } = await import("./database/controllers/task");

  const user = await getUser(ctx.from.id);
  if (!user) {
    await ctx.reply("❌ User not found. Please use /start first.");
    return;
  }

  const createdCount = await getCreatedTasksCountByAuthor(user._id.toString());
  const completedCount = await getCompletedTasksCountByAuthor(user._id.toString());

  const profileInfo = `
👤 <b>Ваш профиль</b>

📋 Имя: ${user.username || user.telegramId}
⭐ Рейтинг: ${user.rating.toFixed(1)}/5.0
📊 Статистика:
   • Создано задач: ${createdCount}
   • Выполнено задач: ${completedCount}
   • Роль: ${user.role.join(", ")}
${user.isBanned ? "🚫 Статус: Забанен" : "✅ Статус: Активен"}
  `;

  await ctx.reply(profileInfo, { parse_mode: "HTML" });
});

bot.command("listtasks", requireRole(["ACTIVIST", "ADMIN"]), async (ctx) => {
  const tasks = await getAllTasks();
  if (!tasks.length) {
    await ctx.reply(ctx.t("listtasksEmpty"));
    return;
  }

  // Показываем первую задачу в слайдере
  await showTaskSlider(ctx, tasks, 0, "all");
});

bot.command("addcategory", requireRole(["ADMIN"]), async (ctx) => {
  const args = ctx.message?.text?.split(" ").slice(1);
  if (!args || args.length === 0) {
    await ctx.reply(ctx.t("categoryNameRequired"));
    return;
  }

  const name = args.join(" ");
  const { createCategory } = await import("./database/controllers/task");
  const category = await createCategory(name);

  if (!category) {
    await ctx.reply(ctx.t("categoryExists"));
    return;
  }

  await ctx.reply(ctx.t("categoryAdded", { name }));
});

bot.command("categories", async (ctx) => {
  const { getAllCategories } = await import("./database/controllers/task");
  const categories = await getAllCategories();

  if (!categories || categories.length === 0) {
    await ctx.reply(ctx.t("categoriesEmpty"));
    return;
  }

  const categoryList = categories.map((cat: any) => `• ${cat.name}`).join("\n");
  await ctx.reply(`${ctx.t("categoriesTitle")}\n\n${categoryList}`);
});

bot.command("delcategory", requireRole(["ADMIN"]), async (ctx) => {
  const { getAllCategories } = await import("./database/controllers/task");
  const categories = await getAllCategories();

  if (!categories || categories.length === 0) {
    await ctx.reply(ctx.t("categoriesEmpty"));
    return;
  }

  const keyboard = new InlineKeyboard();
  categories.forEach((cat: any) => {
    keyboard.text(`🗑 ${cat.name}`, `delcat:${cat.name}`).row();
  });

  await ctx.reply("Выберите категорию для удаления:", {
    reply_markup: keyboard,
  });
});

// Callback handlers
bot.callbackQuery(/^lang:(.+)$/, async (ctx) => {
  const langCode = ctx.match[1];
  await ctx.i18n.setLocale(langCode);

  const { updateUserLanguage } = await import("./database/controllers/auth");
  if (ctx.from?.id) {
    await updateUserLanguage(ctx.from.id, langCode);
  }

  await ctx.answerCallbackQuery(ctx.t("langChanged"));
  await ctx.editMessageText(ctx.t("languageSuccess"));
});

bot.callbackQuery(
  /^accept_task:(.+)$/,
  requireRole(["ACTIVIST", "ADMIN"]),
  async (ctx) => {
    const taskId = ctx.match[1];
    const { acceptTask, getTaskById } = await import(
      "./database/controllers/task"
    );
    const { getUser, updateUserRating } = await import(
      "./database/controllers/auth"
    );

    if (!ctx.from?.id) return;

    const user = await getUser(ctx.from.id);
    if (!user) return;

    // Получаем задачу и её автора
    const task = await getTaskById(taskId);
    if (!task || !task.author) return;

    // Одобряем задачу
    await acceptTask(taskId, user._id.toString());

    // Увеличиваем рейтинг автора на 0.1
    const authorId = typeof task.author === "object" && "_id" in task.author ? (task.author as any)._id.toString() : task.author.toString();
    await updateUserRating(authorId, 0.1);

    // Отправляем уведомление автору
    try {
      const taskAuthor = task.author as any;
      const telegramId = typeof taskAuthor === "object" && "telegramId" in taskAuthor ? taskAuthor.telegramId : undefined;
      if (telegramId) {
        await ctx.api.sendMessage(
          telegramId,
          `✅ Ваша задача "${task.title}" была одобрена! +0.1 к вашему рейтингу 🎉`
        );
      }
    } catch (error) {
      console.error("Ошибка при отправке уведомления автору:", error);
    }

    await ctx.answerCallbackQuery(ctx.t("taskAccepted", { id: taskId }));
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
  }
);

bot.callbackQuery(
  /^complete_task:(.+)$/,
  requireRole(["ACTIVIST", "ADMIN"]),
  async (ctx) => {
    const taskId = ctx.match[1];
    const { completeTask } = await import("./database/controllers/task");
    const { getUser } = await import("./database/controllers/auth");

    if (!ctx.from?.id) return;

    const user = await getUser(ctx.from.id);
    if (!user) return;

    await completeTask(taskId, user._id.toString());
    await ctx.answerCallbackQuery(ctx.t("taskCompleted", { id: taskId }));
    await ctx.editMessageReplyMarkup({ reply_markup: { inline_keyboard: [] } });
  }
);

bot.callbackQuery(/^ignore_task:(.+)$/, async (ctx) => {
  await ctx.answerCallbackQuery("Пропущено");
  await ctx.deleteMessage();
});

bot.callbackQuery(/^delcat:(.+)$/, async (ctx) => {
  const categoryName = ctx.match[1];
  const { deleteCategoryByName } = await import("./database/controllers/task");

  try {
    await deleteCategoryByName(categoryName);
    await ctx.answerCallbackQuery(`✅ Категория "${categoryName}" удалена`);
    await ctx.editMessageText(`✅ Категория "${categoryName}" успешно удалена`);
  } catch (error) {
    console.error("Ошибка при удалении категории:", error);
    await ctx.answerCallbackQuery("❌ Ошибка при удалении категории");
  }
});

bot.callbackQuery(/^task_nav:(my|all):(\d+)$/, async (ctx) => {
  const type = ctx.match[1] as "my" | "all";
  const index = parseInt(ctx.match[2]);

  let tasks;
  
  if (type === "my") {
    if (!ctx.from?.id) return;
    const { getUser } = await import("./database/controllers/auth");
    const user = await getUser(ctx.from.id);
    if (!user) return;
    tasks = await getTasksByAuthor(user._id.toString());
  } else {
    tasks = await getAllTasks();
  }

  if (!tasks || tasks.length === 0 || index < 0 || index >= tasks.length) {
    await ctx.answerCallbackQuery("❌ Задача не найдена");
    return;
  }

  await ctx.answerCallbackQuery();
  await ctx.deleteMessage();
  await showTaskSlider(ctx, tasks, index, type);
});

bot.command("cancel", async (ctx) => {
  await ctx.conversation.exit("createTaskConversation");
  await ctx.reply(ctx.t("cancelCommand"));
});

bot.on("message", messageHandler);

bot.catch((err) => {
  const ctx = err.ctx;
  console.error(`Error while handling update ${ctx.update.update_id}:`);
  const e = err.error;
  if (e instanceof GrammyError) {
    console.error("Error in request:", e.description);
  } else if (e instanceof HttpError) {
    console.error("Could not contact Telegram:", e);
  } else {
    console.error("Unknown error:", e);
  }
});

bot.start();
