import FormData from "form-data";
import fetch from "node-fetch";
import { Bot } from "grammy";

const BACKEND_URL = "http://176.88.248.139:8081";

/**
 * Создает задачу на backend и возвращает её ID
 */
export async function createTaskOnBackend(taskData: {
  title: string;
  description?: string;
  latitude: number;
  longitude: number;
  authorId: string;
}): Promise<string | null> {
  try {
    const response = await fetch(`${BACKEND_URL}/api/tasks`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(taskData),
    });

    if (!response.ok) {
      console.error("Ошибка создания задачи на backend:", await response.text());
      return null;
    }

    const result = await response.json();
    return result.id || result._id || result.taskId;
  } catch (error) {
    console.error("❌ Ошибка при создании задачи на backend:", error);
    return null;
  }
}

/**
 * Загружает фото из Telegram на backend сервер
 * @param bot - экземпляр бота
 * @param fileId - ID файла в Telegram
 * @param taskId - ID задачи на backend
 * @returns URL загруженного изображения
 */
export async function uploadPhotoToBackend(
  bot: Bot,
  fileId: string,
  taskId: string
): Promise<string | null> {
  try {
    // 1. Получаем файл из Telegram
    const file = await bot.api.getFile(fileId);
    const fileUrl = `https://api.telegram.org/file/bot${bot.token}/${file.file_path}`;

    // 2. Скачиваем файл
    const response = await fetch(fileUrl);
    if (!response.ok) {
      throw new Error("Не удалось скачать фото из Telegram");
    }

    const fileBuffer = Buffer.from(await response.arrayBuffer());

    // 3. Отправляем на backend
    const formData = new FormData();
    formData.append("file", fileBuffer, {
      filename: `${fileId}.jpg`,
      contentType: "image/jpeg",
    });

    const uploadResponse = await fetch(
      `${BACKEND_URL}/api/tasks/${taskId}/uploads`,
      {
        method: "POST",
        body: formData,
        headers: formData.getHeaders(),
      }
    );

    if (!uploadResponse.ok) {
      const errorText = await uploadResponse.text();
      console.error("Ошибка загрузки на backend:", errorText);
      throw new Error(`Backend вернул ошибку: ${uploadResponse.status}`);
    }

    const result = await uploadResponse.json();
    
    // Возвращаем URL загруженного изображения
    // Предполагаем, что backend возвращает объект с полем url или filename
    const photoUrl = result.url || `${BACKEND_URL}/api/uploads/${result.filename}`;
    
    console.log(`✅ Фото успешно загружено: ${photoUrl}`);
    return photoUrl;
  } catch (error) {
    console.error("❌ Ошибка при загрузке фото на backend:", error);
    return null;
  }
}

/**
 * Загружает несколько фото на backend
 * @param bot - экземпляр бота
 * @param fileIds - массив ID файлов в Telegram
 * @param taskId - ID задачи на backend
 * @returns массив URL загруженных изображений
 */
export async function uploadMultiplePhotos(
  bot: Bot,
  fileIds: string[],
  taskId: string
): Promise<string[]> {
  const uploadedUrls: string[] = [];

  for (const fileId of fileIds) {
    const url = await uploadPhotoToBackend(bot, fileId, taskId);
    if (url) {
      uploadedUrls.push(url);
    }
  }

  return uploadedUrls;
}
