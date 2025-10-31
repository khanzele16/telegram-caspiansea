import { MyContext } from "../types/bot";

export const start = async (ctx: MyContext): Promise<void> => {
  if (!ctx.session.isLanguageChoosen) {
    await ctx.conversation.enter("languageConversation");
  }
  await ctx.reply(ctx.t("start"), { parse_mode: "HTML" });
};
