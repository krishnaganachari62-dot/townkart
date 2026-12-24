import React, { createContext, useContext, useState } from 'react';
import { en } from './en';
import { kn } from './kn';

const LanguageContext = createContext();

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('sl_lang') || 'en');

  const toggleLanguage = (nextLang) => {
    const target = nextLang || (lang === 'en' ? 'kn' : 'en');
    setLang(target);
    localStorage.setItem('sl_lang', target);
  };

  const t = lang === 'kn' ? kn : en;

  return (
    <LanguageContext.Provider value={{ lang, setLang: toggleLanguage, toggleLanguage, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
