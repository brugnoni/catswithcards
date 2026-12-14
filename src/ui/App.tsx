import { createT, detectLanguage } from '../i18n/t';

const lang = detectLanguage(navigator.language);
const t = createT(lang);
document.documentElement.lang = lang;

export function App() {
  return <h1>{t('ui.title')}</h1>;
}
