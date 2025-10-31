import { ConversationFlavor } from "@grammyjs/conversations";
import { Context } from "grammy";

export interface ISessionData {
  transcriptionLanguage: "ru" | "en" | "kz";
  isLanguageChoosen: boolean;
  __language_code: "ru" | "en" | "kz";
  userId?: string;
  lastTaskCreated?: number;
  taskCreationCount?: number;
  // Conversation state for task creation
  taskDraft?: {
    title?: string;
    description?: string;
    photos?: Array<{ file_id: string; type: 'photo' | 'video' }>;
    location?: { latitude: number; longtitude: number };
    selectedCategories?: string[];
  };
}

export type MyContext = Context & ConversationFlavor<Context>;
export type MyConversation = ConversationFlavor<Context>;


