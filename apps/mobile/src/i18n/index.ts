import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import es from "./locales/es.json";
import { detectInitialLanguage, saveLanguagePreference, type SupportedLanguage } from "./detection";

let initialized = false;

export async function initI18n() {
  if (initialized) return i18n;
  const language = await detectInitialLanguage();
  await i18n.use(initReactI18next).init({
    lng: language,
    fallbackLng: "en",
    interpolation: { escapeValue: false },
    resources: {
      en: { translation: en },
      es: { translation: es },
    },
  });
  initialized = true;
  return i18n;
}

export async function setAppLanguage(language: SupportedLanguage) {
  await i18n.changeLanguage(language);
  await saveLanguagePreference(language);
}

export type { SupportedLanguage } from "./detection";
