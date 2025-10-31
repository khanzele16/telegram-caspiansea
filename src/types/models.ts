import { ObjectId } from "mongoose";

export type IRole = "ACTIVIST" | "VOLONTER" | "ADMIN";

export interface IUser {
  telegramId: number;
  username?: string;
  isBanned: boolean;
  role: IRole[];
  rating: number;
  lang?: string;
}

export interface ITask {
  title: string;
  description?: string;
  location: {
    latitude: number;
    longtitude: number;
  };
  categories: ObjectId[];
  media?: { file_id?: string; url?: string; type: "photo" | "video" }[];
  author: ObjectId;
  isCompleted: boolean;
  isAccepted: boolean;
  createdAt?: Date;
  history?: Array<{
    action: "created" | "accepted" | "completed";
    user: ObjectId;
    timestamp: Date;
  }>;
  from?: "Телеграм бот" | "Мобильное приложение";
}

export interface ICategory {
  name: string;
}
