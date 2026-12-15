import { useEffect, useMemo, useRef, useState } from 'react';
import type { Color } from '../engine/types';
import { createT, detectLanguage, type Lang } from '../i18n/t';
import { payout, payRun } from '../progress/progress';
import { loadProfile, saveProfile, type Profile } from '../save/save';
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
  const [profile, setProfile] = useState<Profile>(
    () => (storage && loadProfile(storage)) || { settings: {}, fish: 0 },
  );
  useEffect(() => {
    if (storage) saveProfile(storage, profile);
  }, [storage, profile]);
  const [lang, setLang] = useState<Lang>(
    () => profile.settings.language || detectLanguage(navigator.language),
  );
  const changeLanguage = (language: Lang) => {
    setLang(language);
    setProfile((p) => ({ ...p, settings: { ...p.settings, language } }));
  };
  const [settings, setSettings] = useState(false);
  const t = useMemo(() => createT(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [game, dispatch] = useGame(storage);
  const { run, fight } = game;
  // The Run that was paid, so a re-run of the effect never pays it twice.
  const paid = useRef<unknown>(null);
  useEffect(() => {
    if (!run?.outcome || paid.current === run) return;
    paid.current = run;
    setProfile((p) => payRun(p, game));
  }, [run, game]);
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
  const [party, setParty] = useState<Color[]>(() => (profile.finishedRun ? [] : ['white']));
  const [suggesting, setSuggesting] = useState(!profile.finishedRun);
  const [again, setAgain] = useState(false);
  /** A saved Run waits behind the party screen until the player continues or starts over. */
  const [menu, setMenu] = useState(() => !!run && !run.outcome);

  const start = (chosen: Color[]) => {
    if (run && !run.outcome) {
      // An abandoned Run pays like a loss; the state is replaced, so it cannot pay twice.
      setProfile((p) => payRun(p, game));
      dispatch({ type: 'abandon' });
    }
    dispatch({ type: 'startRun', party: chosen, seed: runSeed() });
    setParty([]);
    setSuggesting(false);
    setAgain(false);
    setMenu(false);
  };

  const screen = () => {
    if (!run || (run.outcome && again) || menu)
      return (
        <PartySelect
          t={t}
          onStart={start}
          party={party}
          suggesting={suggesting}
          onChange={(next) => {
            setParty(next);
            setSuggesting(false);
          }}
          onContinue={run && !run.outcome ? () => setMenu(false) : undefined}
        />
      );
    if (run.outcome)
      return (
        <Result
          won={run.outcome === 'won'}
          t={t}
          onAgain={() => setAgain(true)}
          payout={payout(game)}
          fish={profile.fish}
        />
      );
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
