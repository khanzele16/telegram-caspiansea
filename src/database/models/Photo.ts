/**
 * Пример модели Photo для MongoDB
 * Адаптируйте под вашу схему базы данных
 */

import mongoose, { Schema, Document } from 'mongoose';
import { IPhotoDocument, PhotoStatus } from '../../types/photo';

export interface IPhotoModel extends Omit<IPhotoDocument, '_id'>, Document {}

const PhotoSchema = new Schema<IPhotoModel>(
  {
    // Telegram данные
    telegramFileId: {
      type: String,
      required: true,
      index: true,
    },
    telegramFileUniqueId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },

    // Хранилище
    storageKey: {
      type: String,
      required: true,
      index: true,
    },
    storageBucket: {
      type: String,
      required: true,
    },

    // Метаданные файла
    originalFileName: {
      type: String,
    },
    mimeType: {
      type: String,
      required: true,
      default: 'image/jpeg',
    },
    fileSize: {
      type: Number,
      required: true,
    },
    width: {
      type: Number,
      required: true,
    },
    height: {
      type: Number,
      required: true,
    },

    // Связи
    uploaderId: {
      type: String,
      required: true,
      index: true,
    },
    taskId: {
      type: Schema.Types.ObjectId,
      ref: 'Task',
      index: true,
    },

    // Временные метки
    uploadedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    expiresAt: {
      type: Date,
      index: true,
    },

    // Статус
    status: {
      type: String,
      enum: Object.values(PhotoStatus),
      default: PhotoStatus.UPLOADING,
      index: true,
    },
    processingError: {
      type: String,
    },
  },
  {
    timestamps: true,
    collection: 'photos',
  }
);

// Индексы для оптимизации запросов
PhotoSchema.index({ taskId: 1, status: 1 });
PhotoSchema.index({ uploaderId: 1, uploadedAt: -1 });
PhotoSchema.index({ status: 1, uploadedAt: -1 });

// TTL индекс для автоматического удаления истекших фото
PhotoSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const Photo = mongoose.model<IPhotoModel>('Photo', PhotoSchema);
