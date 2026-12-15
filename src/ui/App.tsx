import { useEffect, useMemo, useState } from 'react';
import type { Color } from '../engine/types';
import { createT, detectLanguage } from '../i18n/t';
import { CombatScreen } from './combat/CombatScreen';
import './combat/combat.css';
import { LanguageToggle } from './LanguageToggle';
import { MapScreen } from './map/MapScreen';
import { PartySelect } from './PartySelect';
import { Result } from './Result';
import { CampfireScreen } from './run/CampfireScreen';
import { DeckView } from './run/DeckView';
import { RewardScreen } from './run/RewardScreen';
import { VendorScreen } from './run/VendorScreen';
import { useGame } from './useGame';

/** `?seed=` fixes the Run, for tests and bug reports. */
const runSeed = () => new URLSearchParams(window.location.search).get('seed') ?? String(Date.now());

export function App() {
  const [lang, setLang] = useState(() => detectLanguage(navigator.language));
  const t = useMemo(() => createT(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [{ run, fight }, dispatch] = useGame();
  const [again, setAgain] = useState(false);

  const start = (party: Color[]) => {
    dispatch({ type: 'startRun', party, seed: runSeed() });
    setAgain(false);
  };

  const screen = () => {
    if (!run || (run.outcome && again)) return <PartySelect t={t} onStart={start} />;
    if (run.outcome)
      return <Result won={run.outcome === 'won'} t={t} onAgain={() => setAgain(true)} />;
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
      {run && !run.outcome && <DeckView deck={run.deck} t={t} />}
      <LanguageToggle lang={lang} t={t} onChange={setLang} />
    </>
  );
}
