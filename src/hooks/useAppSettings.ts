"use client";

import { useAppContext } from "@/components/providers/AppProviders";

export function useTheme() {
  const { theme, setTheme, toggleTheme } = useAppContext();
  return { theme, setTheme, toggleTheme };
}

export function useLanguage() {
  const { lang, setLang, t } = useAppContext();
  return { lang, setLang, t };
}

export function useToast() {
  const { showToast } = useAppContext();
  return { showToast };
}
