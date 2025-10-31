import { Client } from 'minio';
import {
  StorageProvider,
  StorageFileMetadata,
  StorageUploadResult,
  StorageProviderConfig,
} from '../types/storage';

/**
 * Реализация провайдера хранилища для MinIO/S3
 */
export class MinioStorageProvider implements StorageProvider {
  private client: Client;
  private bucket: string;

  constructor(config: StorageProviderConfig) {
    this.bucket = config.bucket;

    this.client = new Client({
      endPoint: config.endpoint || 'localhost',
      port: config.useSSL ? 443 : 9000,
      useSSL: config.useSSL || false,
      accessKey: config.accessKeyId || '',
      secretKey: config.secretAccessKey || '',
    });
  }

  /**
   * Инициализация bucket (вызывается при старте приложения)
   */
  async initialize(): Promise<void> {
    try {
      const exists = await this.client.bucketExists(this.bucket);
      if (!exists) {
        await this.client.makeBucket(this.bucket);
        console.log(`✅ Bucket ${this.bucket} создан`);
      }
    } catch (error) {
      console.error('❌ Ошибка инициализации storage:', error);
      throw error;
    }
  }

  async uploadFile(
    key: string,
    buffer: Buffer,
    metadata: StorageFileMetadata
  ): Promise<StorageUploadResult> {
    try {
      const uploadMetadata = {
        'Content-Type': metadata.contentType,
        ...metadata.metadata,
      };

      const result = await this.client.putObject(
        this.bucket,
        key,
        buffer,
        buffer.length,
        uploadMetadata
      );

      return {
        key,
        bucket: this.bucket,
        etag: result.etag,
        versionId: result.versionId ?? undefined, // Convert null to undefined
      };
    } catch (error) {
      console.error(`❌ Ошибка загрузки файла ${key}:`, error);
      throw new Error(`Failed to upload file: ${error}`);
    }
  }

  async getFile(key: string): Promise<Buffer> {
    try {
      const stream = await this.client.getObject(this.bucket, key);
      const chunks: Buffer[] = [];

      return new Promise((resolve, reject) => {
        stream.on('data', (chunk) => chunks.push(chunk));
        stream.on('end', () => resolve(Buffer.concat(chunks)));
        stream.on('error', reject);
      });
    } catch (error) {
      console.error(`❌ Ошибка получения файла ${key}:`, error);
      throw new Error(`Failed to get file: ${error}`);
    }
  }

  async getPresignedUrl(key: string, expiresIn: number = 3600): Promise<string> {
    try {
      return await this.client.presignedGetObject(this.bucket, key, expiresIn);
    } catch (error) {
      console.error(`❌ Ошибка генерации presigned URL для ${key}:`, error);
      throw new Error(`Failed to generate presigned URL: ${error}`);
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      await this.client.removeObject(this.bucket, key);
    } catch (error) {
      console.error(`❌ Ошибка удаления файла ${key}:`, error);
      throw new Error(`Failed to delete file: ${error}`);
    }
  }

  async fileExists(key: string): Promise<boolean> {
    try {
      await this.client.statObject(this.bucket, key);
      return true;
    } catch (error) {
      return false;
    }
  }

  async getFileMetadata(key: string): Promise<StorageFileMetadata> {
    try {
      const stat = await this.client.statObject(this.bucket, key);
      return {
        contentType: stat.metaData['content-type'] || 'application/octet-stream',
        contentLength: stat.size,
        metadata: stat.metaData,
      };
    } catch (error) {
      console.error(`❌ Ошибка получения метаданных файла ${key}:`, error);
      throw new Error(`Failed to get file metadata: ${error}`);
    }
  }
}
