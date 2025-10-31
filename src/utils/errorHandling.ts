/**
 * Утилиты для обработки ошибок и повторных попыток
 */

export interface RetryConfig {
  maxRetries: number;
  delayMs: number;
  backoffMultiplier: number;
  maxDelayMs: number;
}

export const DEFAULT_RETRY_CONFIG: RetryConfig = {
  maxRetries: 3,
  delayMs: 1000,
  backoffMultiplier: 2,
  maxDelayMs: 10000,
};

/**
 * Выполнение функции с повторными попытками
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  config: RetryConfig = DEFAULT_RETRY_CONFIG,
  operationName: string = 'operation'
): Promise<T> {
  let lastError: Error | undefined;
  let delay = config.delayMs;

  for (let attempt = 1; attempt <= config.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error as Error;
      
      if (attempt === config.maxRetries) {
        console.error(
          `❌ ${operationName} failed after ${config.maxRetries} attempts:`,
          error
        );
        break;
      }

      console.warn(
        `⚠️ ${operationName} failed (attempt ${attempt}/${config.maxRetries}). Retrying in ${delay}ms...`
      );

      await sleep(delay);
      delay = Math.min(delay * config.backoffMultiplier, config.maxDelayMs);
    }
  }

  throw lastError || new Error(`${operationName} failed after ${config.maxRetries} attempts`);
}

/**
 * Задержка выполнения
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Безопасное выполнение асинхронной функции с обработкой ошибок
 */
export async function safeAsync<T>(
  fn: () => Promise<T>,
  defaultValue: T,
  errorMessage: string = 'Operation failed'
): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error(`❌ ${errorMessage}:`, error);
    return defaultValue;
  }
}

/**
 * Кастомные ошибки для системы хранения фотографий
 */
export class PhotoStorageError extends Error {
  constructor(
    message: string,
    public code: string,
    public details?: unknown
  ) {
    super(message);
    this.name = 'PhotoStorageError';
  }
}

export class PhotoValidationError extends PhotoStorageError {
  constructor(message: string, details?: unknown) {
    super(message, 'VALIDATION_ERROR', details);
    this.name = 'PhotoValidationError';
  }
}

export class PhotoUploadError extends PhotoStorageError {
  constructor(message: string, details?: unknown) {
    super(message, 'UPLOAD_ERROR', details);
    this.name = 'PhotoUploadError';
  }
}

export class PhotoNotFoundError extends PhotoStorageError {
  constructor(photoId: string) {
    super(`Photo with ID ${photoId} not found`, 'NOT_FOUND');
    this.name = 'PhotoNotFoundError';
  }
}

/**
 * Обработка ошибок с логированием
 */
export function handleError(error: unknown, context: string): never {
  if (error instanceof PhotoStorageError) {
    console.error(`❌ [${context}] ${error.name}:`, error.message, error.details);
    throw error;
  }

  if (error instanceof Error) {
    console.error(`❌ [${context}] Unexpected error:`, error.message);
    throw new PhotoStorageError(error.message, 'UNKNOWN_ERROR', error);
  }

  console.error(`❌ [${context}] Unknown error:`, error);
  throw new PhotoStorageError('Unknown error occurred', 'UNKNOWN_ERROR', error);
}
