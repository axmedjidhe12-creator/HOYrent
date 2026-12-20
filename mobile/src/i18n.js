import { createContext, useContext, useEffect, useMemo, useState } from "react";
import * as SecureStore from "expo-secure-store";

import website from "../../frontend/src/i18n/so.json";
import { setDictionary, translate } from "../../frontend/src/i18n/translate";
import app from "./so.app.json";

export const LANGUAGES = [
  { value: "en", label: "English" },
  { value: "so", label: "Soomaali" },
];

const STORAGE_KEY = "language";
const dictionary = { ...website, ...app };
const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState("en");

  useEffect(() => {
    SecureStore.getItemAsync(STORAGE_KEY)
      .then((stored) => stored === "so" && setLanguage("so"))
      .catch(() => {});
  }, []);

  const value = useMemo(() => {
    setDictionary(language === "so" ? dictionary : null);
    return {
      language,
      t: (text) => translate(text),
      choose: (next) => {
        setLanguage(next);
        SecureStore.setItemAsync(STORAGE_KEY, next).catch(() => {});
      },
    };
  }, [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export const useLanguage = () => useContext(LanguageContext);
