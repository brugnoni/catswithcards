import { useEffect, useMemo, useState } from 'react';
import type { Color } from '../engine/types';
import { createT, detectLanguage, type Lang } from '../i18n/t';
import { loadProfile, saveProfile } from '../save/save';
import { CombatScreen } from './combat/CombatScreen';
import './combat/combat.css';
import { MapScreen } from './map/MapScreen';
import { PartySelect } from './PartySelect';
import { Settings } from './Settings';
import { Result } from './Result';
import { CampfireScreen } from './run/CampfireScreen';
import { RelicBar } from './run/RelicBar';
import { TreasureScreen } from './run/TreasureScreen';
import { EventScreen } from './run/EventScreen';
import { DeckView } from './run/DeckView';
import { RewardScreen } from './run/RewardScreen';
import { VendorScreen } from './run/VendorScreen';
import { browserStorage, useGame } from './useGame';

/** `?seed=` fixes the Run, for tests and bug reports. */
const runSeed = () => new URLSearchParams(window.location.search).get('seed') ?? String(Date.now());

export function App() {
  const [storage] = useState(browserStorage);
  const [lang, setLang] = useState<Lang>(
    () =>
      (storage && loadProfile(storage)?.settings.language) || detectLanguage(navigator.language),
  );
  const changeLanguage = (language: Lang) => {
    setLang(language);
    if (storage)
      saveProfile(storage, {
        ...loadProfile(storage),
        settings: { ...loadProfile(storage)?.settings, language },
      });
  };
  const [settings, setSettings] = useState(false);
  const t = useMemo(() => createT(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [{ run, fight }, dispatch] = useGame(storage);
  const ended = !!run?.outcome;
  // shortcut: without storage the flag lasts only while the finished Run is on screen.
  const finishedRun = useMemo(
    () => ended || (!!storage && !!loadProfile(storage)?.finishedRun),
    [ended, storage],
  );
  useEffect(() => {
    if (!ended) return;
    if (storage) {
      const profile = loadProfile(storage);
      saveProfile(storage, { settings: {}, ...profile, finishedRun: true });
    }
  }, [ended, storage]);
  const fighting = !!fight && !fight.outcome;
  // In a fight Esc cancels the selected card instead.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !fighting) setSettings((open) => !open);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fighting]);
  // The party screen unmounts while Settings is open, so its choice lives here.
  const [party, setParty] = useState<Color[]>(() => (finishedRun ? [] : ['white']));
  const [suggesting, setSuggesting] = useState(!finishedRun);
  const [again, setAgain] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** A saved Run waits behind the party screen until the player continues or starts over. */
  const [menu, setMenu] = useState(() => !!run && !run.outcome);

  const start = (chosen: Color[]) => {
    if (run && !run.outcome) dispatch({ type: 'abandon' });
    dispatch({ type: 'startRun', party: chosen, seed: runSeed() });
    setParty([]);
    setSuggesting(false);
    setAgain(false);
    setMenu(false);
    setConfirming(false);
  };

  const screen = () => {
    if (!run || (run.outcome && again) || menu)
      return (
        <PartySelect
          t={t}
          onStart={start}
          party={party}
          suggesting={suggesting}
          confirming={confirming}
          onConfirming={setConfirming}
          onChange={(next) => {
            setParty(next);
            setSuggesting(false);
          }}
          onContinue={
            run && !run.outcome
              ? () => {
                  setMenu(false);
                  setConfirming(false);
                }
              : undefined
          }
        />
      );
    if (run.outcome)
      return <Result won={run.outcome === 'won'} t={t} onAgain={() => setAgain(true)} />;
    if (!run.inNode) return <MapScreen run={run} dispatch={dispatch} t={t} />;
    if (fight?.outcome === 'won') return <RewardScreen run={run} dispatch={dispatch} t={t} />;
    const node = run.map[run.position!.floor - 1]![run.position!.column]!.kind;
    if (node === 'campfire') return <CampfireScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'event' && !fight) return <EventScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'treasure') return <TreasureScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'vendor') return <VendorScreen run={run} dispatch={dispatch} t={t} />;
    return fight && <CombatScreen fight={fight} dispatch={dispatch} t={t} />;
  };

  return (
    <>
      <h1>{t('ui.title')}</h1>
      {settings ? (
        <Settings lang={lang} t={t} onChange={changeLanguage} onClose={() => setSettings(false)} />
      ) : (
        screen()
      )}
      {run && !run.outcome && !settings && <RelicBar relics={run.relics} t={t} />}
      {run && !run.outcome && !settings && <DeckView deck={run.deck} t={t} />}
      {!settings && (
        <button className="settings-button" onClick={() => setSettings(true)}>
          {t('ui.settings')}
        </button>
      )}
    </>
  );
}
