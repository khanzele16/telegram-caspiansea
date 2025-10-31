/**
 * Сервис для работы с фотографиями
 * Объединяет работу с Telegram API, хранилищем и базой данных
 */

import { Bot } from "grammy";
import { StorageProvider } from "../types/storage";
import {
  IPhotoDocument,
  PhotoStatus,
  UploadPhotoParams,
  UploadPhotoResult,
  GetPhotoUrlParams,
  PhotoUrlResult,
  PhotoValidationConfig,
} from "../types/photo";
import {
  validatePhotoMetadata,
  generateStorageKey,
  getMimeTypeFromExtension,
  validatePhotoCount,
  DEFAULT_VALIDATION_CONFIG,
} from "../utils/photoValidation";
import {
  withRetry,
  handleError,
  PhotoUploadError,
  PhotoNotFoundError,
  PhotoValidationError,
} from "../utils/errorHandling";
import { Context } from "grammy";
import FormData from "form-data";
import fetch from "node-fetch";
import dotenv from "dotenv";

dotenv.config({ path: "../.env" });

/**
 * Абстрактный репозиторий для работы с фотографиями в БД
 * Реализуйте его в соответствии с вашей моделью MongoDB
 */
export interface PhotoRepository {
  create(photo: Omit<IPhotoDocument, "_id">): Promise<IPhotoDocument>;
  findById(id: string): Promise<IPhotoDocument | null>;
  findByTaskId(taskId: string): Promise<IPhotoDocument[]>;
  updateStatus(id: string, status: PhotoStatus, error?: string): Promise<void>;
  delete(id: string): Promise<void>;
  countByTaskId(taskId: string): Promise<number>;
}

export class PhotoService {
  constructor(
    private bot: Bot,
    private storageProvider: StorageProvider,
    private photoRepository: PhotoRepository,
    private validationConfig: PhotoValidationConfig = DEFAULT_VALIDATION_CONFIG
  ) {}

  /**
   * Загрузка фотографии из Telegram и сохранение в хранилище
   */
  async uploadPhoto(params: UploadPhotoParams): Promise<UploadPhotoResult> {
    try {
      // 1. Валидация метаданных
      const validationResult = validatePhotoMetadata(
        {
          fileId: params.telegramFileId,
          fileUniqueId: params.telegramFileUniqueId,
          width: params.width,
          height: params.height,
          fileSize: params.fileSize,
        },
        this.validationConfig
      );

      if (!validationResult.isValid) {
        throw new PhotoValidationError(validationResult.error!);
      }

      // 2. Проверка количества фотографий для задачи
      if (params.taskId) {
        const currentCount = await this.photoRepository.countByTaskId(
          params.taskId
        );
        const countValidation = validatePhotoCount(
          currentCount,
          this.validationConfig
        );

        if (!countValidation.isValid) {
          throw new PhotoValidationError(countValidation.error!);
        }
      }

      // 3. Создание записи в БД со статусом UPLOADING
      const photoDoc = await this.photoRepository.create({
        telegramFileId: params.telegramFileId,
        telegramFileUniqueId: params.telegramFileUniqueId,
        storageKey: "", // будет заполнено после загрузки
        storageBucket: "",
        mimeType: "image/jpeg", // по умолчанию, уточнится после загрузки
        fileSize: params.fileSize || 0,
        width: params.width,
        height: params.height,
        uploaderId: params.uploaderId,
        taskId: params.taskId,
        uploadedAt: new Date(),
        status: PhotoStatus.UPLOADING,
      });

      const photoId = photoDoc._id!;

      try {
        // 4. Загрузка файла из Telegram с retry
        const fileBuffer = await withRetry(
          async () => {
            const file = await this.bot.api.getFile(params.telegramFileId);
            const fileUrl = `https://api.telegram.org/file/bot${this.bot.token}/${file.file_path}`;

            const response = await fetch(fileUrl);
            if (!response.ok) {
              throw new Error(
                `Failed to download file: ${response.statusText}`
              );
            }

            return Buffer.from(await response.arrayBuffer());
          },
          undefined,
          `Download photo ${params.telegramFileId}`
        );

        // 5. Определение MIME-типа и генерация ключа
        const mimeType = getMimeTypeFromExtension("jpg");
        const storageKey = generateStorageKey(
          params.uploaderId,
          params.telegramFileUniqueId,
          "jpg"
        );

        // 6. Обновление статуса на PROCESSING
        await this.photoRepository.updateStatus(
          photoId,
          PhotoStatus.PROCESSING
        );

        // 7. Загрузка в хранилище с retry
        const uploadResult = await withRetry(
          async () =>
            this.storageProvider.uploadFile(storageKey, fileBuffer, {
              contentType: mimeType,
              contentLength: fileBuffer.length,
              metadata: {
                uploaderId: params.uploaderId,
                taskId: params.taskId || "",
                telegramFileId: params.telegramFileId,
              },
            }),
          undefined,
          `Upload photo to storage ${storageKey}`
        );

        // 8. Обновление записи в БД
        const updatedPhoto = await this.photoRepository.findById(photoId);
        if (updatedPhoto) {
          updatedPhoto.storageKey = uploadResult.key;
          updatedPhoto.storageBucket = uploadResult.bucket;
          updatedPhoto.mimeType = mimeType;
          updatedPhoto.fileSize = fileBuffer.length;
          updatedPhoto.status = PhotoStatus.READY;
        }

        await this.photoRepository.updateStatus(photoId, PhotoStatus.READY);

        console.log(`✅ Photo ${photoId} uploaded successfully`);

        return {
          success: true,
          photoId,
          storageKey: uploadResult.key,
        };
      } catch (error) {
        // Обработка ошибки загрузки
        const errorMessage =
          error instanceof Error ? error.message : "Unknown error";
        await this.photoRepository.updateStatus(
          photoId,
          PhotoStatus.FAILED,
          errorMessage
        );

        throw new PhotoUploadError(
          `Failed to upload photo: ${errorMessage}`,
          error
        );
      }
    } catch (error) {
      return handleError(error, "PhotoService.uploadPhoto");
    }
  }

  /**
   * Получение временного URL для просмотра фотографии
   */
  async getPhotoUrl(params: GetPhotoUrlParams): Promise<PhotoUrlResult> {
    try {
      const photo = await this.photoRepository.findById(params.photoId);

      if (!photo) {
        throw new PhotoNotFoundError(params.photoId);
      }

      if (photo.status !== PhotoStatus.READY) {
        throw new PhotoUploadError(
          `Photo is not ready (status: ${photo.status})`
        );
      }

      const expiresIn = params.expiresIn || 3600; // 1 час по умолчанию
      const url = await this.storageProvider.getPresignedUrl(
        photo.storageKey,
        expiresIn
      );

      return {
        url,
        expiresAt: new Date(Date.now() + expiresIn * 1000),
      };
    } catch (error) {
      return handleError(error, "PhotoService.getPhotoUrl");
    }
  }

  /**
   * Получение всех фотографий задачи
   */
  async getTaskPhotos(taskId: string): Promise<IPhotoDocument[]> {
    try {
      return await this.photoRepository.findByTaskId(taskId);
    } catch (error) {
      return handleError(error, "PhotoService.getTaskPhotos");
    }
  }

  /**
   * Получение URL для всех фотографий задачи
   */
  async getTaskPhotoUrls(
    taskId: string,
    expiresIn: number = 3600
  ): Promise<PhotoUrlResult[]> {
    try {
      const photos = await this.getTaskPhotos(taskId);
      const readyPhotos = photos.filter((p) => p.status === PhotoStatus.READY);

      return Promise.all(
        readyPhotos.map((photo) =>
          this.getPhotoUrl({ photoId: photo._id!, expiresIn })
        )
      );
    } catch (error) {
      return handleError(error, "PhotoService.getTaskPhotoUrls");
    }
  }

  /**
   * Удаление фотографии
   */
  async deletePhoto(photoId: string): Promise<void> {
    try {
      const photo = await this.photoRepository.findById(photoId);

      if (!photo) {
        throw new PhotoNotFoundError(photoId);
      }

      // Удаление из хранилища
      if (photo.storageKey) {
        await withRetry(
          async () => this.storageProvider.deleteFile(photo.storageKey),
          undefined,
          `Delete photo from storage ${photo.storageKey}`
        );
      }

      // Удаление из БД
      await this.photoRepository.delete(photoId);

      console.log(`✅ Photo ${photoId} deleted successfully`);
    } catch (error) {
      handleError(error, "PhotoService.deletePhoto");
    }
  }

  /**
   * Пакетная загрузка фотографий (для обработки нескольких фото подряд)
   */
  async uploadPhotoBatch(
    photoParams: UploadPhotoParams[]
  ): Promise<UploadPhotoResult[]> {
    try {
      // Параллельная загрузка фотографий
      const results = await Promise.allSettled(
        photoParams.map((params) => this.uploadPhoto(params))
      );

      return results.map((result, index) => {
        if (result.status === "fulfilled") {
          return result.value;
        } else {
          console.error(`❌ Failed to upload photo ${index}:`, result.reason);
          return {
            success: false,
            error: result.reason?.message || "Upload failed",
          };
        }
      });
    } catch (error) {
      return handleError(error, "PhotoService.uploadPhotoBatch");
    }
  }

  /**
   * Загружает фотографию на backend-сервер через multipart/form-data
   */
  async uploadPhotoToBackend(
    ctx: Context,
    taskId: string,
    apiKey: string,
    backendUrl: string
  ): Promise<void> {
    try {
      if (!ctx.message?.photo) {
        throw new Error("Фото не найдено в сообщении.");
      }

      // Получаем наибольшее фото
      const largestPhoto = ctx.message.photo[ctx.message.photo.length - 1];
      const fileLink = await ctx.api.getFile(largestPhoto.file_id);
      const fileUrl = `https://api.telegram.org/file/bot${
        process.env.BOT_TOKEN as string
      }/${fileLink.file_path}`;

      const response = await fetch(fileUrl);
      if (!response.ok) {
        throw new Error("Не удалось скачать фото с Telegram.");
      }

      const fileBuffer = Buffer.from(await response.arrayBuffer());

      // Отправляем на backend
      const formData = new FormData();
      formData.append("taskId", taskId);
      formData.append("uploaderId", ctx.from?.id.toString() || "");
      formData.append("file", fileBuffer, `${largestPhoto.file_unique_id}.jpg`);

      const uploadResponse = await fetch(`${backendUrl}/api/photos/upload`, {
        method: "POST",
        headers: {
          "x-api-key": apiKey,
        },
        body: formData,
      });

      if (!uploadResponse.ok) {
        throw new Error("Ошибка загрузки на сервер.");
      }

      await ctx.reply("Фото успешно загружено и сохранено на сервере.");
    } catch (error) {
      console.error("Ошибка загрузки фото:", error);
      await ctx.reply("❌ Не удалось загрузить фото. Попробуйте позже.");
    }
  }
}
