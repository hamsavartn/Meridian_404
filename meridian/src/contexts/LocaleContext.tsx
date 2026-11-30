'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from 'react';
import {
  formatTemplate,
  getDictionary,
  isLocaleCode,
  type LocaleCode,
  type MeridianDictionary,
} from '@/locales';

export { formatTemplate };

const STORAGE_KEY = 'meridian-locale';

export interface LocaleContextValue {
  locale: LocaleCode;
  setLocale: (next: LocaleCode) => void;
  dict: MeridianDictionary;
}

const DEFAULT_VALUE: LocaleContextValue = {
  locale: 'en',
  setLocale: () => {},
  dict: getDictionary('en'),
};

export const LocaleContext = createContext<LocaleContextValue>(DEFAULT_VALUE);

let memoryLocale: LocaleCode | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (typeof window === 'undefined') {
    return () => {
      listeners.delete(listener);
    };
  }
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      memoryLocale = isLocaleCode(event.newValue) ? event.newValue : 'en';
      notifyListeners();
    }
  };
  window.addEventListener('storage', onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
}

function getClientSnapshot(): LocaleCode {
  if (typeof window === 'undefined') return 'en';
  if (memoryLocale !== null) return memoryLocale;
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isLocaleCode(stored)) {
      memoryLocale = stored;
      return stored;
    }
  } catch {
    /* ignore restricted storage */
  }
  memoryLocale = 'en';
  return 'en';
}

function getServerSnapshot(): LocaleCode {
  return 'en';
}

export function LocaleProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribe, getClientSnapshot, getServerSnapshot);

  const setLocale = useCallback((next: LocaleCode) => {
    memoryLocale = next;
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(STORAGE_KEY, next);
      } catch {
        /* ignore restricted storage */
      }
    }
    notifyListeners();
  }, []);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  const dict = useMemo(() => getDictionary(locale), [locale]);

  const value = useMemo<LocaleContextValue>(
    () => ({
      locale,
      setLocale,
      dict,
    }),
    [locale, setLocale, dict]
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocale(): LocaleContextValue {
  return useContext(LocaleContext);
}
