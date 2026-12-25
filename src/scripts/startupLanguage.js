import languageCatalog from '../assets/texts/languages.json';
import initialTexts from '../assets/texts/initial_texts.json';
import { StorageService } from './StorageService';
import { STORAGE_KEYS } from './identifiers';

export function startupLanguage() {
    const saved = StorageService.get(STORAGE_KEYS.LANG);
    const { languages, defaultLanguage } = languageCatalog;
    if (languages.some(language => language.id === saved)) return saved;
    const locale = navigator.language?.toLowerCase().split('-')[0];
    return languages.find(language => language.locale === locale)?.id ?? defaultLanguage;
}

export function startupText(key) {
    return initialTexts[startupLanguage()]?.[key] ?? initialTexts[languageCatalog.defaultLanguage][key];
}
