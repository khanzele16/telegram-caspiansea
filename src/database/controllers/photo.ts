/**
 * Репозиторий для работы с фотографиями в MongoDB
 */

import { Photo, IPhotoModel } from '../models/Photo';
import { IPhotoDocument, PhotoStatus } from '../../types/photo';
import { PhotoRepository } from '../../services/photo.service';

export class MongoPhotoRepository implements PhotoRepository {
  async create(photo: Omit<IPhotoDocument, '_id'>): Promise<IPhotoDocument> {
    const newPhoto = new Photo(photo);
    const saved = await newPhoto.save();
    return this.mapToDocument(saved);
  }

  async findById(id: string): Promise<IPhotoDocument | null> {
    const photo = await Photo.findById(id);
    return photo ? this.mapToDocument(photo) : null;
  }

  async findByTaskId(taskId: string): Promise<IPhotoDocument[]> {
    const photos = await Photo.find({ taskId }).sort({ uploadedAt: -1 });
    return photos.map((p) => this.mapToDocument(p));
  }

  async updateStatus(
    id: string,
    status: PhotoStatus,
    error?: string
  ): Promise<void> {
    await Photo.findByIdAndUpdate(id, {
      status,
      ...(error && { processingError: error }),
    });
  }

  async delete(id: string): Promise<void> {
    await Photo.findByIdAndDelete(id);
  }

  async countByTaskId(taskId: string): Promise<number> {
    return Photo.countDocuments({
      taskId,
      status: { $in: [PhotoStatus.UPLOADING, PhotoStatus.PROCESSING, PhotoStatus.READY] },
    });
  }

  /**
   * Дополнительные методы для управления фотографиями
   */

  async findByUploader(uploaderId: string): Promise<IPhotoDocument[]> {
    const photos = await Photo.find({ uploaderId }).sort({ uploadedAt: -1 });
    return photos.map((p) => this.mapToDocument(p));
  }

  async findFailedPhotos(): Promise<IPhotoDocument[]> {
    const photos = await Photo.find({ status: PhotoStatus.FAILED });
    return photos.map((p) => this.mapToDocument(p));
  }

  async cleanupOldPhotos(daysOld: number = 30): Promise<number> {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - daysOld);

    const result = await Photo.deleteMany({
      uploadedAt: { $lt: cutoffDate },
      status: { $in: [PhotoStatus.FAILED, PhotoStatus.DELETED] },
    });

    return result.deletedCount || 0;
  }

  private mapToDocument(photo: IPhotoModel): IPhotoDocument {
    return {
      _id: String(photo._id),
      telegramFileId: photo.telegramFileId,
      telegramFileUniqueId: photo.telegramFileUniqueId,
      storageKey: photo.storageKey,
      storageBucket: photo.storageBucket,
      originalFileName: photo.originalFileName,
      mimeType: photo.mimeType,
      fileSize: photo.fileSize,
      width: photo.width,
      height: photo.height,
      uploaderId: photo.uploaderId,
      taskId: photo.taskId ? String(photo.taskId) : undefined,
      uploadedAt: photo.uploadedAt,
      expiresAt: photo.expiresAt,
      status: photo.status,
      processingError: photo.processingError,
    };
  }
}
