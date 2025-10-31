/**
 * Утилиты для валидации фотографий
 */

import {
  PhotoValidationConfig,
  PhotoValidationResult,
  TelegramPhotoMetadata,
} from '../types/photo';

/**
 * Конфигурация валидации по умолчанию
 */
export const DEFAULT_VALIDATION_CONFIG: PhotoValidationConfig = {
  maxFileSize: 10 * 1024 * 1024, // 10 MB
  allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
  maxPhotosPerTask: 5,
  minWidth: 200,
  minHeight: 200,
  maxWidth: 4096,
  maxHeight: 4096,
};

/**
 * Валидация метаданных фотографии
 */
export function validatePhotoMetadata(
  metadata: TelegramPhotoMetadata,
  config: PhotoValidationConfig = DEFAULT_VALIDATION_CONFIG
): PhotoValidationResult {
  const warnings: string[] = [];

  // Проверка размера файла
  if (metadata.fileSize && metadata.fileSize > config.maxFileSize) {
    return {
      isValid: false,
      error: `Размер файла превышает максимально допустимый (${config.maxFileSize} bytes)`,
    };
  }

  // Проверка минимальных размеров
  if (config.minWidth && metadata.width < config.minWidth) {
    return {
      isValid: false,
      error: `Ширина изображения меньше минимальной (${config.minWidth}px)`,
    };
  }

  if (config.minHeight && metadata.height < config.minHeight) {
    return {
      isValid: false,
      error: `Высота изображения меньше минимальной (${config.minHeight}px)`,
    };
  }

  // Проверка максимальных размеров
  if (config.maxWidth && metadata.width > config.maxWidth) {
    warnings.push(`Ширина изображения превышает рекомендуемую (${config.maxWidth}px)`);
  }

  if (config.maxHeight && metadata.height > config.maxHeight) {
    warnings.push(`Высота изображения превышает рекомендуемую (${config.maxHeight}px)`);
  }

  return {
    isValid: true,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

/**
 * Генерация уникального ключа для хранилища
 */
export function generateStorageKey(
  uploaderId: string,
  fileUniqueId: string,
  extension: string = 'jpg'
): string {
  const timestamp = Date.now();
  const randomSuffix = Math.random().toString(36).substring(2, 15);
  return `photos/${uploaderId}/${timestamp}-${fileUniqueId}-${randomSuffix}.${extension}`;
}

/**
 * Определение MIME-типа по расширению
 */
export function getMimeTypeFromExtension(extension: string): string {
  const mimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
  };

  return mimeTypes[extension.toLowerCase()] || 'image/jpeg';
}

/**
 * Получение расширения из MIME-типа
 */
export function getExtensionFromMimeType(mimeType: string): string {
  const extensions: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };

  return extensions[mimeType] || 'jpg';
}

/**
 * Валидация количества фотографий для задачи
 */
export function validatePhotoCount(
  currentCount: number,
  config: PhotoValidationConfig = DEFAULT_VALIDATION_CONFIG
): PhotoValidationResult {
  if (currentCount >= config.maxPhotosPerTask) {
    return {
      isValid: false,
      error: `Превышено максимальное количество фотографий (${config.maxPhotosPerTask})`,
    };
  }

  return { isValid: true };
}

/**
 * Санитизация имени файла
 */
export function sanitizeFileName(fileName: string): string {
  return fileName
    .replace(/[^a-zA-Z0-9.-]/g, '_')
    .replace(/_{2,}/g, '_')
    .toLowerCase();
}
