import { ILanguage } from "../types/language";

export const commands = [
  {
    command: "start",
    description: "Запустить бота",
  },
  {
    command: "newtask",
    description: "Создать новую задачу",
  },
  {
    command: "mytasks",
    description: "Мои задачи",
  },
  {
    command: "listtasks",
    description: "Список всех задач (для активистов)",
  },
  {
    command: "categories",
    description: "Показать категории",
  },
  {
    command: "addcategory",
    description: "Добавить категорию (только админы)",
  },
  {
    command: "lang",
    description: "Сменить язык",
  },
];

export const languages: ILanguage[] = [
  {
    name: "🇷🇺 Русский",
    code: "ru",
  },
  {
    name: "🇺🇸 English",
    code: "en",
  },
  {
    name: "🇰🇿 Қазақша",
    code: "kz",
  },
];
