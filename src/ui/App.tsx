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
  /** A saved Run waits behind the party screen until the player continues or starts over. */
  const [menu, setMenu] = useState(() => !!run && !run.outcome);

  const start = (party: Color[]) => {
    if (run && !run.outcome) dispatch({ type: 'abandon' });
    dispatch({ type: 'startRun', party, seed: runSeed() });
    setAgain(false);
    setMenu(false);
  };

  const screen = () => {
    if (!run || (run.outcome && again) || menu)
      return (
        <PartySelect
          t={t}
          onStart={start}
          onContinue={run && !run.outcome ? () => setMenu(false) : undefined}
        />
      );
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
