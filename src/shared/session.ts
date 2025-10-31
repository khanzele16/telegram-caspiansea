import { ISessionData } from "../types/session";

export function initialSession(): ISessionData {
  return {
    transcriptionLanguage: "ru",
    isLanguageChoosen: false,
    __language_code: "ru",
  };
}