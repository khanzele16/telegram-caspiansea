# Система хранения фотографий для Telegram-бота

## Архитектура

Система состоит из следующих компонентов:

### 1. **Типы и интерфейсы** (`src/types/`)
- `photo.ts` - типы для работы с фотографиями
- `storage.ts` - интерфейсы провайдеров хранилища

### 2. **Сервисы** (`src/services/`)
- `PhotoService` - основной сервис для работы с фотографиями
- `MinioStorageProvider` - реализация хранилища для MinIO/S3
- `photo.examples.ts` - примеры использования

### 3. **База данных** (`src/database/`)
- `models/Photo.ts` - Mongoose модель для фотографий
- `controllers/photo.ts` - репозиторий для работы с БД

### 4. **Утилиты** (`src/utils/`)
- `photoValidation.ts` - валидация фотографий
- `errorHandling.ts` - обработка ошибок и retry механизм

## Установка зависимостей

```bash
npm install minio
npm install @types/minio --save-dev
```

## Переменные окружения

Добавьте в `.env`:

```env
# Storage (MinIO/S3)
STORAGE_BUCKET=telegram-photos
STORAGE_ENDPOINT=localhost
STORAGE_ACCESS_KEY=minioadmin
STORAGE_SECRET_KEY=minioadmin
STORAGE_USE_SSL=false
```

## Использование

### Инициализация

```typescript
import { initializePhotoServices } from './services/photo.examples';

const { photoService } = await initializePhotoServices(bot);
```

### Загрузка фотографии

```typescript
const result = await photoService.uploadPhoto({
  telegramFileId: photo.file_id,
  telegramFileUniqueId: photo.file_unique_id,
  uploaderId: ctx.from.id.toString(),
  taskId: 'task_id_here',
  width: photo.width,
  height: photo.height,
  fileSize: photo.file_size,
});

if (result.success) {
  console.log('Photo uploaded:', result.photoId);
}
```

### Получение фотографий задачи

```typescript
const photoUrls = await photoService.getTaskPhotoUrls(taskId, 3600);

for (const { url, expiresAt } of photoUrls) {
  await ctx.replyWithPhoto(url);
}
```

### Пакетная загрузка

```typescript
const results = await photoService.uploadPhotoBatch([
  { telegramFileId: '...', uploaderId: '...', ... },
  { telegramFileId: '...', uploaderId: '...', ... },
]);
```

## Безопасность

### Валидация
- Проверка размера файла (по умолчанию макс. 10MB)
- Проверка MIME-типа (jpeg, png, webp)
- Проверка размеров изображения
- Проверка количества фотографий на задачу (макс. 5)

### Presigned URLs
- Временные URL с истечением срока действия
- По умолчанию 1 час
- Настраиваемое время жизни

### Обработка ошибок
- Автоматические повторные попытки при ошибках
- Exponential backoff
- Логирование всех ошибок
- Сохранение статуса обработки в БД

## Статусы фотографий

- `UPLOADING` - загрузка в процессе
- `PROCESSING` - обработка файла
- `READY` - готово к использованию
- `FAILED` - ошибка обработки
- `DELETED` - удалено

## Очистка старых фотографий

```typescript
// Удаление фото старше 30 дней с ошибками
const repository = new MongoPhotoRepository();
const deletedCount = await repository.cleanupOldPhotos(30);
```

## Расширение

### Добавление нового провайдера хранилища

Реализуйте интерфейс `StorageProvider`:

```typescript
export class MyStorageProvider implements StorageProvider {
  async uploadFile(key: string, buffer: Buffer, metadata: StorageFileMetadata) {
    // Ваша реализация
  }
  // ... другие методы
}
```

### Кастомная валидация

```typescript
const customConfig: PhotoValidationConfig = {
  maxFileSize: 20 * 1024 * 1024, // 20MB
  allowedMimeTypes: ['image/jpeg', 'image/png'],
  maxPhotosPerTask: 10,
};

const photoService = new PhotoService(
  bot,
  storageProvider,
  photoRepository,
  customConfig
);
```

## Производительность

- Параллельная загрузка нескольких фотографий
- Неблокирующая обработка
- Асинхронные операции с БД и хранилищем
- Оптимизированные индексы MongoDB

## Мониторинг

Все критические операции логируются:
- ✅ Успешные загрузки
- ❌ Ошибки с деталями
- ⚠️ Повторные попытки
- 🧹 Очистка старых файлов
