/**
 * Конфигурация для системы хранения фотографий
 */

export const photoStorageConfig = {
  // Валидация
  validation: {
    maxFileSize: 10 * 1024 * 1024, // 10 MB
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxPhotosPerTask: 5,
    minWidth: 200,
    minHeight: 200,
    maxWidth: 4096,
    maxHeight: 4096,
  },

  // Retry механизм
  retry: {
    maxRetries: 3,
    delayMs: 1000,
    backoffMultiplier: 2,
    maxDelayMs: 10000,
  },

  // Presigned URLs
  presignedUrl: {
    defaultExpiresIn: 3600, // 1 час в секундах
    maxExpiresIn: 86400, // 24 часа
    minExpiresIn: 300, // 5 минут
  },

  // Очистка
  cleanup: {
    oldPhotosDays: 30, // Удалять фото старше 30 дней
    failedPhotosDays: 7, // Удалять неудачные фото старше 7 дней
  },
};
