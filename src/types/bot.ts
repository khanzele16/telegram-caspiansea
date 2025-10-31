import { Conversation, ConversationFlavor } from "@grammyjs/conversations";
import { HydrateFlavor } from "@grammyjs/hydrate";
import { I18nFlavor } from "@grammyjs/i18n";
import { Context, SessionFlavor } from "grammy";
import { BotCommand } from "grammy/types";
import { ISessionData } from "./session";

export type MyContext = ConversationFlavor<
  Context & HydrateFlavor<Context> & I18nFlavor & SessionFlavor<ISessionData>
>;
export type MyConversationContext = HydrateFlavor<
  Context & I18nFlavor & SessionFlavor<ISessionData>
>;
export type MyConversation = Conversation<MyContext, MyConversationContext>;

export interface CustomContext extends Context {
  token: string; // Добавляем токен для доступа к API Telegram
}

export interface ICommand extends BotCommand {
  action: (ctx: MyContext) => Promise<void>;
  auth: boolean;
}