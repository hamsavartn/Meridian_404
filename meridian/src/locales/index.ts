import { en } from './en';
import { ta } from './ta';
import { hi } from './hi';
import type { AnatomyPartCopy, LocaleCode, MeridianDictionary } from './types';

export type { AnatomyPartCopy, LocaleCode, MeridianDictionary };

export const DICTIONARIES: Record<LocaleCode, MeridianDictionary> = {
  en,
  ta,
  hi,
};

export const LOCALES: ReadonlyArray<{
  code: LocaleCode;
  buttonLabel: string;
  nativeName: string;
}> = [
  { code: 'en', buttonLabel: 'EN', nativeName: en.langNameNative },
  { code: 'ta', buttonLabel: 'தமிழ்', nativeName: ta.langNameNative },
  { code: 'hi', buttonLabel: 'हिन्दी', nativeName: hi.langNameNative },
];

export function isLocaleCode(value: unknown): value is LocaleCode {
  return value === 'en' || value === 'ta' || value === 'hi';
}

export function getDictionary(locale: LocaleCode = 'en'): MeridianDictionary {
  return DICTIONARIES[locale] ?? DICTIONARIES.en;
}

export function formatTemplate(
  template: string,
  vars: Record<string, string | number>
): string {
  return Object.entries(vars).reduce(
    (acc, [key, val]) => acc.split(`{${key}}`).join(String(val)),
    template
  );
}
