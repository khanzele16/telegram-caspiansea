/**
 * Пример использования системы хранения фотографий
 * Этот файл демонстрирует как интегрировать PhotoService в ваш бот
 */

import { Bot } from 'grammy';
import { MinioStorageProvider } from './storage.service';
import { PhotoService } from './photo.service';
import { MongoPhotoRepository } from '../database/controllers/photo';
import { UploadPhotoParams } from '../types/photo';
import { StorageProviderConfig } from '../types/storage';

/**
 * Инициализация сервисов
 */
export async function initializePhotoServices(bot: Bot) {
  // 1. Настройка провайдера хранилища
  const storageConfig: StorageProviderConfig = {
    type: 'minio',
    bucket: process.env.STORAGE_BUCKET || 'telegram-photos',
    endpoint: process.env.STORAGE_ENDPOINT || 'localhost',
    accessKeyId: process.env.STORAGE_ACCESS_KEY || 'minioadmin',
    secretAccessKey: process.env.STORAGE_SECRET_KEY || 'minioadmin',
    useSSL: process.env.STORAGE_USE_SSL === 'true',
  };

  const storageProvider = new MinioStorageProvider(storageConfig);
  await storageProvider.initialize();

  // 2. Создание репозитория
  const photoRepository = new MongoPhotoRepository();

  // 3. Создание PhotoService
  const photoService = new PhotoService(bot, storageProvider, photoRepository);

  return { photoService, storageProvider };
}

/**
 * Пример 1: Обработка одной фотографии в conversation
 */
export async function handleSinglePhotoUpload(
  photoService: PhotoService,
  ctx: any // MyContext
) {
  if (!ctx.message?.photo) {
    await ctx.reply('❌ Пожалуйста, отправьте фотографию');
    return;
  }

  try {
    // Telegram отправляет массив фотографий разных размеров, берём самую большую
    const photo = ctx.message.photo[ctx.message.photo.length - 1];

    const params: UploadPhotoParams = {
      telegramFileId: photo.file_id,
      telegramFileUniqueId: photo.file_unique_id,
      uploaderId: ctx.from.id.toString(),
      taskId: ctx.session.currentTaskId, // ID задачи из сессии
      width: photo.width,
      height: photo.height,
      fileSize: photo.file_size,
    };

    await ctx.reply('📤 Загружаю фотографию...');

    const result = await photoService.uploadPhoto(params);

    if (result.success) {
      await ctx.reply(`✅ Фотография загружена успешно! ID: ${result.photoId}`);
      return result.photoId;
    } else {
      await ctx.reply(`❌ Ошибка загрузки: ${result.error}`);
      return null;
    }
  } catch (error) {
    console.error('Error uploading photo:', error);
    await ctx.reply('❌ Произошла ошибка при загрузке фотографии');
    return null;
  }
}

/**
 * Пример 2: Обработка нескольких фотографий подряд
 */
export async function handleMultiplePhotosUpload(
  photoService: PhotoService,
  ctx: any,
  photos: any[]
) {
  try {
    const uploadParams: UploadPhotoParams[] = photos.map((photo) => ({
      telegramFileId: photo.file_id,
      telegramFileUniqueId: photo.file_unique_id,
      uploaderId: ctx.from.id.toString(),
      taskId: ctx.session.currentTaskId,
      width: photo.width,
      height: photo.height,
      fileSize: photo.file_size,
    }));

    await ctx.reply(`📤 Загружаю ${photos.length} фотографий...`);

    const results = await photoService.uploadPhotoBatch(uploadParams);

    const successCount = results.filter((r) => r.success).length;
    const failCount = results.length - successCount;

    if (failCount === 0) {
      await ctx.reply(`✅ Все ${successCount} фотографий загружены успешно!`);
    } else {
      await ctx.reply(
        `⚠️ Загружено ${successCount} из ${results.length} фотографий. ${failCount} ошибок.`
      );
    }

    return results;
  } catch (error) {
    console.error('Error uploading photos:', error);
    await ctx.reply('❌ Произошла ошибка при загрузке фотографий');
    return [];
  }
}

/**
 * Пример 3: Получение фотографий задачи с URL
 */
export async function sendTaskPhotos(
  photoService: PhotoService,
  ctx: any,
  taskId: string
) {
  try {
    const photoUrls = await photoService.getTaskPhotoUrls(taskId, 3600); // 1 час

    if (photoUrls.length === 0) {
      await ctx.reply('📭 У этой задачи нет фотографий');
      return;
    }

    await ctx.reply(`📸 Фотографии задачи (${photoUrls.length}):`);

    for (const photoUrl of photoUrls) {
      await ctx.replyWithPhoto(photoUrl.url, {
        caption: `Ссылка истекает: ${photoUrl.expiresAt.toLocaleString()}`,
      });
    }
  } catch (error) {
    console.error('Error sending task photos:', error);
    await ctx.reply('❌ Ошибка загрузки фотографий');
  }
}

/**
 * Пример 4: Интеграция в conversation для создания задачи
 */
export async function photoStepInConversation(
  conversation: any,
  ctx: any,
  photoService: PhotoService
) {
  const uploadedPhotos: string[] = [];
  const maxPhotos = 5;

  await ctx.reply(
    `📸 Отправьте до ${maxPhotos} фотографий или нажмите "Далее"`,
    {
      reply_markup: {
        keyboard: [[{ text: 'Далее ➡️' }]],
        resize_keyboard: true,
        one_time_keyboard: false,
      },
    }
  );

  while (uploadedPhotos.length < maxPhotos) {
    const response = await conversation.wait();

    // Проверка на кнопку "Далее"
    if (response.message?.text === 'Далее ➡️') {
      break;
    }

    // Обработка фотографии
    if (response.message?.photo) {
      const photo = response.message.photo[response.message.photo.length - 1];

      const photoId = await handleSinglePhotoUpload(photoService, response);

      if (photoId) {
        uploadedPhotos.push(photoId);
        await ctx.reply(
          `✅ Фото ${uploadedPhotos.length}/${maxPhotos} добавлено`
        );
      }

      if (uploadedPhotos.length >= maxPhotos) {
        await ctx.reply('📸 Достигнут лимит фотографий');
        break;
      }
    } else {
      await ctx.reply('⚠️ Пожалуйста, отправьте фотографию или нажмите "Далее"');
    }
  }

  return uploadedPhotos;
}

/**
 * Пример 5: Очистка старых фотографий (cron job)
 */
export async function cleanupOldPhotos(photoService: PhotoService) {
  try {
    const repository = new MongoPhotoRepository();
    const deletedCount = await repository.cleanupOldPhotos(30); // 30 дней
    console.log(`🧹 Удалено ${deletedCount} старых фотографий`);
  } catch (error) {
    console.error('Error cleaning up old photos:', error);
  }
}
