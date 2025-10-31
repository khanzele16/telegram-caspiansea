import { InlineKeyboard, Keyboard } from "grammy";
import { languages } from "../config";
import { ICategory } from "../types/models";

export const languageKeyboard = new InlineKeyboard();
languages.forEach((language, index) => {
  if ((index + 1) % 2 == 0) {
    languageKeyboard.text(language.name, `lang:${language.code}`).row();
  } else {
    languageKeyboard.text(language.name, `lang:${language.code}`);
  }
});

// Клавиатура для отправки геолокации
export const locationKeyboard = () => {
  return new Keyboard()
    .requestLocation("📍 Отправить местоположение")
    .resized()
    .oneTime();
};

// Клавиатура для добавления фото
export const photosKeyboard = () => {
  return new Keyboard().text("Далее ➡️").resized().oneTime();
};

// Inline клавиатура для выбора категорий
export const categoriesKeyboard = (
  categories: ICategory[],
  selectedIds: string[] = []
) => {
  const keyboard = new InlineKeyboard();

  categories.forEach((cat: any, index) => {
    const isSelected = selectedIds.includes(cat._id.toString());
    const label = isSelected ? `✅ ${cat.name}` : cat.name;

    if ((index + 1) % 2 === 0) {
      keyboard.text(label, `cat:${cat._id}`).row();
    } else {
      keyboard.text(label, `cat:${cat._id}`);
    }
  });

  keyboard.row().text("Готово ✅", "done_select");

  return keyboard;
};

// Inline клавиатура для подтверждения задачи
export const confirmTaskKeyboard = () => {
  return new InlineKeyboard()
    .text("✅ Подтвердить", "confirm_task")
    .text("❌ Отменить", "cancel_task");
};

// Inline клавиатура для админа (новая задача)
export const adminTaskKeyboard = (taskId: string) => {
  return new InlineKeyboard()
    .text("✅ Принять", `accept_task:${taskId}`)
    .text("⏭ Пропустить", `ignore_task:${taskId}`);
};

// Inline клавиатура для управления задачей
export const taskActionsKeyboard = (
  taskId: string,
  isAccepted: boolean,
  isCompleted: boolean
) => {
  const keyboard = new InlineKeyboard();

  if (!isAccepted) {
    keyboard.text("✅ Принять", `accept_task:${taskId}`);
  }

  if (isAccepted && !isCompleted) {
    keyboard.text("✔️ Завершить", `complete_task:${taskId}`);
  }

  return keyboard;
};
