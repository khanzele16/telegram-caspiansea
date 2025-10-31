import type { Conversation } from "@grammyjs/conversations";
import type { Context } from "grammy";
import { 
  locationKeyboard, 
  photosKeyboard, 
  categoriesKeyboard,
  confirmTaskKeyboard
} from "../shared/keyboards";
import { getAllCategories, createTask } from "../database/controllers/task";
import { getAllAdmins, getUser } from "../database/controllers/auth";
import { adminTaskKeyboard } from "../shared/keyboards";
import { Types } from "mongoose";

const MAX_PHOTOS = 5;
const MAX_TITLE_LENGTH = 120;
const MIN_TITLE_LENGTH = 3;
const MAX_DESCRIPTION_LENGTH = 1000;

export async function createTaskConversation(
  conversation: Conversation<Context>,
  ctx: Context
) {
  // Получаем пользователя
  if (!ctx.from?.id) {
    await ctx.reply("❌ Cannot identify user");
    return;
  }

  const user = await getUser(ctx.from.id);
  if (!user) {
    await ctx.reply("❌ User not found. Please use /start first.");
    return;
  }

  await ctx.reply("📝 Начинаем создание новой задачи. Используйте /cancel для отмены в любой момент.");

  // Шаг 1: Получение названия
  await ctx.reply("Введите название задачи (3-120 символов):");
  
  let title = "";
  while (true) {
    const titleCtx = await conversation.wait();
    
    if (titleCtx.message?.text === "/cancel") {
      await ctx.reply("❌ Создание задачи отменено");
      return;
    }

    const text = titleCtx.message?.text;
    if (!text) {
      await ctx.reply("❌ Пожалуйста, отправьте текстовое сообщение:");
      continue;
    }

    if (text.length < MIN_TITLE_LENGTH || text.length > MAX_TITLE_LENGTH) {
      await ctx.reply(`❌ Название должно содержать от ${MIN_TITLE_LENGTH} до ${MAX_TITLE_LENGTH} символов. Попробуйте снова:`);
      continue;
    }

    title = text;
    await ctx.reply(`✅ Название: ${title}`);
    break;
  }

  // Шаг 2: Получение описания (опционально)
  await ctx.reply("Введите описание задачи (до 1000 символов) или нажмите /skip для пропуска:");
  
  let description = "";
  while (true) {
    const descCtx = await conversation.wait();
    
    if (descCtx.message?.text === "/cancel") {
      await ctx.reply("❌ Создание задачи отменено");
      return;
    }

    if (descCtx.message?.text === "/skip") {
      await ctx.reply("⏭ Описание пропущено");
      break;
    }

    const text = descCtx.message?.text;
    if (!text) {
      await ctx.reply("❌ Пожалуйста, отправьте текстовое сообщение или /skip:");
      continue;
    }

    if (text.length > MAX_DESCRIPTION_LENGTH) {
      await ctx.reply(`❌ Описание не должно превышать ${MAX_DESCRIPTION_LENGTH} символов. Попробуйте снова:`);
      continue;
    }

    description = text;
    await ctx.reply("✅ Описание сохранено");
    break;
  }

  // Шаг 3: Получение фотографий (0-5)
  await ctx.reply("📸 Отправьте до 5 фотографий или нажмите 'Далее':", {
    reply_markup: photosKeyboard(),
  });

  const photos: Array<{ file_id: string; type: 'photo' | 'video' }> = [];
  
  while (photos.length < MAX_PHOTOS) {
    const photoCtx = await conversation.wait();

    if (photoCtx.message?.text === "/cancel") {
      await ctx.reply("❌ Создание задачи отменено");
      return;
    }

    if (photoCtx.message?.text === "Далее ➡️" || photoCtx.message?.text === "/skip") {
      break;
    }

    if (photoCtx.message?.photo && photoCtx.message.photo.length > 0) {
      const photo = photoCtx.message.photo[photoCtx.message.photo.length - 1];
      photos.push({ file_id: photo.file_id, type: 'photo' });
      await ctx.reply(`✅ Фото ${photos.length} добавлено`);

      if (photos.length >= MAX_PHOTOS) {
        await ctx.reply("❌ Максимум 5 фотографий. Продолжаем...");
        break;
      }
      continue;
    }

    if (photoCtx.message?.video) {
      photos.push({ file_id: photoCtx.message.video.file_id, type: 'video' });
      await ctx.reply(`✅ Видео ${photos.length} добавлено`);

      if (photos.length >= MAX_PHOTOS) {
        await ctx.reply("❌ Максимум 5 медиафайлов. Продолжаем...");
        break;
      }
      continue;
    }
  }

  // Шаг 4: Получение геолокации (обязательно)
  await ctx.reply("📍 Отправьте геолокацию точки загрязнения:", {
    reply_markup: locationKeyboard(),
  });

  let location: { latitude: number; longtitude: number } | null = null;
  
  while (!location) {
    const locCtx = await conversation.wait();

    if (locCtx.message?.text === "/cancel") {
      await ctx.reply("❌ Создание задачи отменено");
      return;
    }

    if (!locCtx.message?.location) {
      await ctx.reply("❌ Пожалуйста, отправьте геолокацию используя кнопку:");
      continue;
    }

    const lat = locCtx.message.location.latitude;
    const lng = locCtx.message.location.longitude;

    if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      await ctx.reply("❌ Некорректные координаты. Попробуйте снова:");
      continue;
    }

    location = { latitude: lat, longtitude: lng };
    await ctx.reply("✅ Геолокация получена");
    break;
  }

  // Шаг 5: Выбор категорий (обязательно, мультивыбор)
  const categories = await getAllCategories();
  
  if (!categories || categories.length === 0) {
    await ctx.reply("❌ Категории не найдены. Попросите администратора создать категории через /addcategory");
    return;
  }

  await ctx.reply("🗂 Выберите категории (можно выбрать несколько):", {
    reply_markup: categoriesKeyboard(categories, []),
  });

  const selectedCategories: string[] = [];
  
  while (true) {
    const catCtx = await conversation.waitForCallbackQuery(/^(cat:|done_select)/);

    if (catCtx.callbackQuery.data === "done_select") {
      await catCtx.answerCallbackQuery();
      
      if (selectedCategories.length === 0) {
        await ctx.reply("❌ Выберите хотя бы одну категорию");
        continue;
      }
      
      break;
    }

    if (catCtx.callbackQuery.data?.startsWith("cat:")) {
      const categoryId = catCtx.callbackQuery.data.replace("cat:", "");
      
      const index = selectedCategories.indexOf(categoryId);
      if (index > -1) {
        selectedCategories.splice(index, 1);
      } else {
        selectedCategories.push(categoryId);
      }

      await catCtx.answerCallbackQuery();
      await catCtx.editMessageReplyMarkup({
        reply_markup: categoriesKeyboard(categories, selectedCategories),
      });
    }
  }

  // Шаг 6: Предпросмотр и подтверждение
  const categoryNames = categories
    .filter((cat: any) => selectedCategories.includes(cat._id.toString()))
    .map((cat: any) => cat.name)
    .join(", ");

  const preview = `📋 Предпросмотр задачи:

📌 Название: ${title}
📝 Описание: ${description || "не указано"}
📍 Координаты: ${location.latitude}, ${location.longtitude}
🗂 Категории: ${categoryNames}
📸 Фото: ${photos.length} шт.`;

  await ctx.reply(preview, {
    reply_markup: confirmTaskKeyboard(),
  });

  const confirmCtx = await conversation.waitForCallbackQuery(/^(confirm_task|cancel_task)/);

  if (confirmCtx.callbackQuery.data === "cancel_task") {
    await confirmCtx.answerCallbackQuery("Отменено");
    await ctx.reply("❌ Создание задачи отменено");
    return;
  }

  // Шаг 7: Сохранение задачи
  try {
    const task = await createTask({
      title,
      description: description || undefined,
      location: {
        latitude: location.latitude,
        longtitude: location.longtitude,
      },
      categories: selectedCategories.map((id) => new Types.ObjectId(id) as any),
      author: new Types.ObjectId(user._id) as any,
      history: [
        {
          action: 'created' as const,
          user: new Types.ObjectId(user._id) as any,
          timestamp: new Date(),
        },
      ],
    });

    // Загружаем фото на backend сервер, если они есть
    if (photos.length > 0) {
      await ctx.reply("📤 Загружаю фото на сервер...");
      
      const { uploadMultiplePhotos } = await import("../utils/uploadPhoto");
      const fileIds = photos.filter(p => p.type === 'photo').map(p => p.file_id);
      
      const uploadedUrls = await uploadMultiplePhotos(
        ctx.api as any,
        fileIds,
        task._id.toString()
      );

      // Обновляем задачу с URL фотографий
      if (uploadedUrls.length > 0) {
        const { updateTaskMedia } = await import("../database/controllers/task");
        await updateTaskMedia(
          task._id.toString(),
          uploadedUrls.map(url => ({ url, type: 'photo' as const }))
        );
        await ctx.reply(`✅ Загружено ${uploadedUrls.length} фото`);
      }
    }

    await confirmCtx.answerCallbackQuery("Задача создана!");
    await ctx.reply(`✅ Задача создана! ID: ${task._id}\nЗадача отправлена на модерацию активистам и администраторам.`, {
      reply_markup: { remove_keyboard: true },
    });

    // Уведомление администраторов
    const admins = await getAllAdmins();
    
    for (const admin of admins) {
      try {
        const adminMessage = `🆕 Новая задача #${task._id}

👤 Автор: @${user.username || user.telegramId}
📌 ${title}
📝 ${description || "без описания"}
📍 ${location.latitude}, ${location.longtitude}
🗂 ${categoryNames}`;

        await ctx.api.sendMessage(admin.telegramId, adminMessage, {
          reply_markup: adminTaskKeyboard(task._id.toString()),
        });

        // Отправляем фото если есть
        if (photos.length > 0 && photos[0].type === 'photo') {
          await ctx.api.sendPhoto(admin.telegramId, photos[0].file_id);
        }
      } catch (error) {
        console.error(`Failed to notify admin ${admin.telegramId}:`, error);
      }
    }

  } catch (error) {
    console.error("Error creating task:", error);
    await ctx.reply("❌ Произошла ошибка при создании задачи. Попробуйте позже.");
  }
}
