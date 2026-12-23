import { createContext, useState, useEffect, useContext } from 'react';
import loadLanguage from '../utils/LanguageLoader';
import { isRtlLanguage, resolveInitialLanguage } from '../constants/languages';

const LanguageContext = createContext();

export const LanguageProvider = ({ children, defaultLanguage }) => {
    const [language, setLanguage] = useState(() => resolveInitialLanguage(defaultLanguage));
    const [translations, setTranslations] = useState({});
    const isRtl = isRtlLanguage(language);

    const changeLanguage = (lang) => {
        if (!lang) return;
        localStorage.setItem('selectedLanguage', lang);
        setLanguage(lang);
    };

    useEffect(() => {
        if (typeof window === 'undefined' || !language) return;
        try {
            if (localStorage.getItem('selectedLanguage') !== language) {
                localStorage.setItem('selectedLanguage', language);
            }
        } catch {
            /* ignore storage access errors */
        }
    }, [language]);

    useEffect(() => {
        if (typeof document !== 'undefined') {
            const dir = isRtl ? 'rtl' : 'ltr';
            document.documentElement.dir = dir;
            document.documentElement.setAttribute('dir', dir);
            document.body.dir = dir;
            document.body.setAttribute('dir', dir);
            document.body.classList.toggle('rtl-mode', isRtl);
            const langCode = isRtl
                ? (String(language).toLowerCase() === 'farsi' ? 'fa' : 'ar')
                : (language === 'English' ? 'en' : language || 'en');
            document.documentElement.setAttribute('lang', langCode);
        }
    }, [isRtl, language]);

    useEffect(() => {
        if (!language) {
            setTranslations({});
            return;
        }
        let cancelled = false;
        (async () => {
            const loaded = await loadLanguage(language);
            if (!cancelled) setTranslations(loaded);
        })();
        return () => {
            cancelled = true;
        };
    }, [language]);

    return (
        <LanguageContext.Provider value={{ language, translations, changeLanguage, isRtl }}>
            {children}
        </LanguageContext.Provider>
    );
};

export const useLanguage = () => useContext(LanguageContext);