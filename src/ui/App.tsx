import { useReducer } from 'react';
import { content } from '../content';
import { apply, type Action } from '../engine/apply';
import { createGame, type GameState } from '../engine/state';
import { createT, detectLanguage } from '../i18n/t';
import { MapScreen } from './map/MapScreen';

const lang = detectLanguage(navigator.language);
const t = createT(lang);
document.documentElement.lang = lang;

const reducer = (state: GameState, action: Action) => apply(state, action, content);

export function App() {
  // A fixed party until the party select screen exists.
  const [{ run }, dispatch] = useReducer(reducer, null, () =>
    reducer(createGame('app'), {
      type: 'startRun',
      party: ['white', 'red', 'green'],
      seed: String(Date.now()),
    }),
  );
  return (
    <>
      <h1>{t('ui.title')}</h1>
      {run && !run.inNode && <MapScreen run={run} dispatch={dispatch} t={t} />}
      {run?.inNode && <p>{t('ui.nodePending')}</p>}
    </>
  );
}
