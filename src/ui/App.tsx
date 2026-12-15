import { useReducer } from 'react';
import { content } from '../content';
import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import { createT, detectLanguage } from '../i18n/t';
import { MapScreen } from './map/MapScreen';
import { CampfireScreen } from './run/CampfireScreen';
import { DeckView } from './run/DeckView';
import { RewardScreen } from './run/RewardScreen';
import { VendorScreen } from './run/VendorScreen';

const lang = detectLanguage(navigator.language);
const t = createT(lang);
document.documentElement.lang = lang;

const reducer = (state: GameState, action: Action) => apply(state, action, content);

export function App() {
  // A fixed party until the party select screen exists.
  const [{ run, fight }, dispatch] = useReducer(reducer, null, () =>
    reducer(createGame('app'), {
      type: 'startRun',
      party: ['white', 'red', 'green'],
      seed: String(Date.now()),
    }),
  );

  const screen = () => {
    if (!run) return null;
    if (!run.inNode) return <MapScreen run={run} dispatch={dispatch} t={t} />;
    if (fight?.outcome === 'won') return <RewardScreen run={run} dispatch={dispatch} t={t} />;
    const node = run.map[run.position!.floor - 1]![run.position!.column]!.kind;
    if (node === 'campfire') return <CampfireScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'vendor') return <VendorScreen run={run} dispatch={dispatch} t={t} />;
    return <p>{t('ui.nodePending')}</p>;
  };

  return (
    <>
      <h1>{t('ui.title')}</h1>
      {screen()}
      {run && <DeckView deck={run.deck} t={t} />}
    </>
  );
}
