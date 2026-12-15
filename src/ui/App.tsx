import { createT, detectLanguage } from '../i18n/t';
import { CombatScreen } from './combat/CombatScreen';
import { MapScreen } from './map/MapScreen';
import { CampfireScreen } from './run/CampfireScreen';
import { DeckView } from './run/DeckView';
import { RewardScreen } from './run/RewardScreen';
import { VendorScreen } from './run/VendorScreen';
import { useGame } from './useGame';

const lang = detectLanguage(navigator.language);
const t = createT(lang);
document.documentElement.lang = lang;
const seed = String(Date.now());

export function App() {
  // A fixed party until the party select screen exists.
  const [{ run, fight }, dispatch] = useGame({
    type: 'startRun',
    party: ['white', 'red', 'green'],
    seed,
  });

  const screen = () => {
    if (!run) return null;
    if (!run.inNode) return <MapScreen run={run} dispatch={dispatch} t={t} />;
    if (fight?.outcome === 'won') return <RewardScreen run={run} dispatch={dispatch} t={t} />;
    const node = run.map[run.position!.floor - 1]![run.position!.column]!.kind;
    if (node === 'campfire') return <CampfireScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'vendor') return <VendorScreen run={run} dispatch={dispatch} t={t} />;
    return fight && <CombatScreen fight={fight} dispatch={dispatch} t={t} />;
  };

  return (
    <>
      <h1>{t('ui.title')}</h1>
      {screen()}
      {run && <DeckView deck={run.deck} t={t} />}
    </>
  );
}
