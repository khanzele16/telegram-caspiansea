/**
 * Абстрактный интерфейс провайдера объектного хранилища
 * Можно реализовать для S3, MinIO, Azure Blob Storage и т.д.
 */

export interface StorageProvider {
  /**
   * Загрузка файла в хранилище
   * @param key - уникальный ключ файла
   * @param buffer - содержимое файла
   * @param metadata - метаданные файла
   */
  uploadFile(
    key: string,
    buffer: Buffer,
    metadata: StorageFileMetadata
  ): Promise<StorageUploadResult>;

  /**
   * Получение файла из хранилища
   * @param key - ключ файла
   */
  getFile(key: string): Promise<Buffer>;

  /**
   * Генерация presigned URL для доступа к файлу
   * @param key - ключ файла
   * @param expiresIn - время жизни URL в секундах
   */
  getPresignedUrl(key: string, expiresIn: number): Promise<string>;

  /**
   * Удаление файла из хранилища
   * @param key - ключ файла
   */
  deleteFile(key: string): Promise<void>;

  /**
   * Проверка существования файла
   * @param key - ключ файла
   */
  fileExists(key: string): Promise<boolean>;

  /**
   * Получение метаданных файла
   * @param key - ключ файла
   */
  getFileMetadata(key: string): Promise<StorageFileMetadata>;
}

/**
 * Метаданные файла в хранилище
 */
export interface StorageFileMetadata {
  contentType: string;
  contentLength: number;
  metadata?: Record<string, string>;
}

/**
 * Результат загрузки файла
 */
export interface StorageUploadResult {
  key: string;
  bucket: string;
  etag?: string;
  versionId?: string;
}

/**
 * Конфигурация провайдера хранилища
 */
export interface StorageProviderConfig {
  type: 's3' | 'minio' | 'azure' | 'local';
  bucket: string;
  region?: string;
  endpoint?: string;
  accessKeyId?: string;
  secretAccessKey?: string;
  useSSL?: boolean;
}
