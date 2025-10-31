import { i18n } from "..";
import { languages } from "../config";
import { languageKeyboard } from "../shared/keyboards";
import { MyConversation, MyConversationContext } from "../types/bot";

export const languageConversation = async (
  conversation: MyConversation,
  ctx: MyConversationContext
) => {
  try {
    const t = async (key: string) => conversation.external((ctx) => ctx.t(key));
    const ctx_message = await ctx.reply(await t("language"), {
      reply_markup: languageKeyboard,
      parse_mode: "HTML",
    });
    const { callbackQuery, message } = await conversation.waitFor([
      "callback_query",
      "message",
    ]);
    if (message) {
      await ctx_message.editText(await t("language_wrong"));
    } else if (!callbackQuery.data) {
      await ctx_message.editText(await t("language_wrong"));
    } else if (!i18n.locales.includes(callbackQuery.data)) {
      return await ctx.reply(ctx.t("language_wrong"), { parse_mode: "HTML" });
    } else if (
      (await conversation.external((ctx) => ctx.i18n.getLocale())) ===
      callbackQuery.data
    ) {
      await ctx_message.editText(await t("language_already_set"));
    } else if (
      languages.find((language) => language.code === callbackQuery.data)
    ) {
      await ctx.api.answerCallbackQuery(callbackQuery.id, {
        text: `${
          languages.find((language) => language.code === callbackQuery.data)
            ?.name
        }`,
      });
      if (
        !(await conversation.external((ctx) => ctx.session.isLanguageChoosen))
      ) {
        await conversation.external(
          (ctx) => (ctx.session.isLanguageChoosen = true)
        );
      }
      await conversation.external((ctx) =>
        ctx.i18n.setLocale(callbackQuery.data || "en")
      );
      await ctx_message.editText(await t("language_success"));
    }
  } catch (err) {
    console.log("Произошла ошибка в обработке выбора языка:", err);
  }
};
