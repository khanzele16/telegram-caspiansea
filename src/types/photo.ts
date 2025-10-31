/**
 * Типы и интерфейсы для системы хранения фотографий
 */

/**
 * Метаданные фотографии из Telegram
 */
export interface TelegramPhotoMetadata {
  fileId: string;
  fileUniqueId: string;
  width: number;
  height: number;
  fileSize?: number;
}

/**
 * Информация о фотографии, сохраняемая в MongoDB
 */
export interface IPhotoDocument {
  _id?: string;
  
  // Telegram данные
  telegramFileId: string;
  telegramFileUniqueId: string;
  
  // Хранилище данные
  storageKey: string; // Ключ файла в S3/MinIO
  storageBucket: string; // Название bucket
  
  // Метаданные файла
  originalFileName?: string;
  mimeType: string;
  fileSize: number;
  width: number;
  height: number;
  
  // Связи
  uploaderId: string; // ID пользователя, загрузившего фото
  taskId?: string; // ID задачи, к которой привязано фото
  
  // Временные метки
  uploadedAt: Date;
  expiresAt?: Date; // Опционально: для временных фото
  
  // Статус
  status: PhotoStatus;
  processingError?: string;
}

/**
 * Статусы обработки фотографии
 */
export enum PhotoStatus {
  UPLOADING = 'uploading',
  PROCESSING = 'processing',
  READY = 'ready',
  FAILED = 'failed',
  DELETED = 'deleted'
}

/**
 * Конфигурация для валидации фотографий
 */
export interface PhotoValidationConfig {
  maxFileSize: number; // в байтах
  allowedMimeTypes: string[];
  maxPhotosPerTask: number;
  minWidth?: number;
  minHeight?: number;
  maxWidth?: number;
  maxHeight?: number;
}

/**
 * Результат валидации фотографии
 */
export interface PhotoValidationResult {
  isValid: boolean;
  error?: string;
  warnings?: string[];
}

/**
 * Параметры для загрузки фотографии
 */
export interface UploadPhotoParams {
  telegramFileId: string;
  telegramFileUniqueId: string;
  uploaderId: string;
  taskId?: string;
  width: number;
  height: number;
  fileSize?: number;
}

/**
 * Результат загрузки фотографии
 */
export interface UploadPhotoResult {
  success: boolean;
  photoId?: string;
  storageKey?: string;
  error?: string;
}

/**
 * Параметры для получения временного URL
 */
export interface GetPhotoUrlParams {
  photoId: string;
  expiresIn?: number; // в секундах
}

/**
 * Результат получения URL
 */
export interface PhotoUrlResult {
  url: string;
  expiresAt: Date;
}
