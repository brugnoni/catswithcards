import { createT, detectLanguage } from '../i18n/t';
import { CombatScreen } from './combat/CombatScreen';
import { useGame } from './useGame';

const lang = detectLanguage(navigator.language);
const t = createT(lang);
document.documentElement.lang = lang;

export function App() {
  // One fixed fight until the party select screen exists.
  const [{ fight }, dispatch] = useGame({
    type: 'startFight',
    party: ['white', 'red', 'green'],
    encounterId: 'act1.crowAndRat',
  });
  return (
    <>
      <h1>{t('ui.title')}</h1>
      {fight && <CombatScreen fight={fight} dispatch={dispatch} t={t} />}
    </>
  );
}
