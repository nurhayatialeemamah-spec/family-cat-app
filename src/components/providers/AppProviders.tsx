"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import { CheckCircle2, AlertCircle, Info, X } from "lucide-react";
import { TRANSLATIONS, type AppLanguage } from "@/lib/i18n/translations";

export type AppTheme = "light" | "dark";
export type ToastType = "success" | "error" | "info";

interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

interface AppContextValue {
  theme: AppTheme;
  setTheme: (theme: AppTheme) => void;
  toggleTheme: () => void;
  lang: AppLanguage;
  setLang: (lang: AppLanguage) => void;
  t: (typeof TRANSLATIONS)[AppLanguage];
  showToast: (message: string, type?: ToastType) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<AppTheme>("light");
  const [lang, setLangState] = useState<AppLanguage>("th");
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      const savedTheme = localStorage.getItem("myspace_theme") as AppTheme | null;
      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        document.documentElement.classList.toggle("dark", savedTheme === "dark");
      }

      const savedLang = localStorage.getItem("myspace_lang") as AppLanguage | null;
      if (savedLang === "th" || savedLang === "en") {
        setLangState(savedLang);
      }
    });
    return () => cancelAnimationFrame(raf);
  }, []);

  const setTheme = useCallback((next: AppTheme) => {
    setThemeState(next);
    localStorage.setItem("myspace_theme", next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "light" ? "dark" : "light");
  }, [theme, setTheme]);

  const setLang = useCallback((next: AppLanguage) => {
    setLangState(next);
    localStorage.setItem("myspace_lang", next);
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "success") => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((item) => item.id !== id));
      }, 3500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const t = TRANSLATIONS[lang];

  return (
    <AppContext.Provider
      value={{
        theme,
        setTheme,
        toggleTheme,
        lang,
        setLang,
        t,
        showToast,
      }}
    >
      {children}

      {/* Global Toast Stack */}
      <div
        aria-live="polite"
        className="pointer-events-none fixed top-4 right-4 left-4 z-50 mx-auto flex max-w-sm flex-col gap-2"
      >
        {toasts.map((item) => (
          <div
            key={item.id}
            className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border border-ms-border bg-ms-surface px-4 py-3 text-sm text-ms-charcoal shadow-md transition-all"
          >
            {item.type === "success" && (
              <CheckCircle2 className="h-4.5 w-4.5 shrink-0 text-ms-forest" />
            )}
            {item.type === "error" && (
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-red-500" />
            )}
            {item.type === "info" && (
              <Info className="h-4.5 w-4.5 shrink-0 text-ms-sage" />
            )}
            <span className="flex-1 text-xs font-medium">{item.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(item.id)}
              aria-label="Close"
              className="text-ms-muted hover:text-ms-charcoal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useAppContext must be used inside AppProviders");
  }
  return ctx;
}
