import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createAudio, listenForGesture, type Channel } from '../audio/audio';
import { createMusic } from '../audio/music';
import { createSfx } from '../audio/sfx';
import type { Color } from '../engine/types';
import { createT, detectLanguage, type Lang } from '../i18n/t';
import {
  buyUnlock,
  earn,
  newAchievements,
  openedLevel,
  payout,
  payRun,
  toggleCosmetic,
} from '../progress/progress';
import type { Run } from '../engine/state';
import {
  applySave,
  DEFAULT_AUDIO,
  exportSave,
  loadProfile,
  loadRun,
  saveProfile,
  type Profile,
} from '../save/save';
import { AchievementNotice } from './AchievementNotice';
import { CollectionScreen } from './CollectionScreen';
import { CombatScreen } from './combat/CombatScreen';
import './combat/combat.css';
import { MapScreen } from './map/MapScreen';
import { PartySelect } from './PartySelect';
import { Settings } from './Settings';
import { soundsFor } from './sounds';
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

function downloadSave(text: string) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  link.download = 'cats-with-cards-save.json';
  link.click();
  URL.revokeObjectURL(link.href);
}

export function App() {
  const [storage] = useState(browserStorage);
  const [loaded] = useState<Profile>(
    () =>
      (storage && loadProfile(storage)) || {
        settings: {},
        ...DEFAULT_AUDIO,
        fish: 0,
        unlocks: [],
        openLevel: 0,
        lastLevel: 0,
        achievements: [],
        wonWith: [],
        seenEvents: [],
        cosmetics: [],
      },
  );
  const [profile, setProfile] = useState(loaded);
  // Only a changed profile is written: an unreadable save is never overwritten by the default.
  useEffect(() => {
    if (storage && profile !== loaded) saveProfile(storage, profile);
  }, [storage, profile, loaded]);
  const [lang, setLang] = useState<Lang>(
    () => profile.settings.language || detectLanguage(navigator.language),
  );
  const changeLanguage = (language: Lang) => {
    setLang(language);
    setProfile((prev) => ({ ...prev, settings: { ...prev.settings, language } }));
  };
  const [audio] = useState(() => createAudio(loaded));
  useEffect(() => listenForGesture(audio), [audio]);
  const [sfx] = useState(() => createSfx(audio));
  const [music] = useState(() => createMusic(audio));
  useEffect(() => {
    const click = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('button')) sfx.play('click');
    };
    document.addEventListener('click', click);
    return () => document.removeEventListener('click', click);
  }, [sfx]);
  const changeVolume = (channel: Channel, value: number) => {
    audio.setVolume(channel, value);
    setProfile((prev) => ({ ...prev, volume: { ...prev.volume, [channel]: value } }));
  };
  const changeMuted = (muted: boolean) => {
    audio.setMuted(muted);
    setProfile((prev) => ({ ...prev, muted }));
  };
  const [settings, setSettings] = useState(false);
  const [collection, setCollection] = useState(false);
  const t = useMemo(() => createT(lang), [lang]);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [game, dispatch] = useGame(storage);
  const { run, fight } = game;
  // The map of the Run that was paid: it is made once per act and never changes, so it says "this Run".
  const paid = useRef<Run['map'] | null>(null);
  /** The Mischief level the finished Run opened, for the end screen. */
  const [opened, setOpened] = useState<number | null>(null);
  const [level, setLevel] = useState(() => Math.min(profile.lastLevel, profile.openLevel));
  /** The achievements whose notice is still to show; the Run keeps the ones it earned. */
  const [notices, setNotices] = useState<string[]>([]);
  const dismiss = useCallback(() => setNotices((queue) => queue.slice(1)), []);
  // An achievement pays when it is earned, so this reads each step of the game, before the Run's own payment.
  const previous = useRef(game);
  useLayoutEffect(() => {
    const before = previous.current;
    previous.current = game;
    if (before === game) return;
    const ids = newAchievements(profile, before, game);
    for (const sound of soundsFor(before, game)) sfx.play(sound);
    if (ids.length > 0) {
      sfx.play('achievement');
      dispatch({ type: 'earned', ids });
      setNotices((queue) => [...queue, ...ids]);
    }
    setProfile((prev) => earn(prev, before, game));
  }, [game, profile, dispatch, sfx]);
  // Layout effect: the end screen never paints the Fish total from before the payment.
  useLayoutEffect(() => {
    if (!run?.outcome || paid.current === run.map) return;
    paid.current = run.map;
    setOpened(openedLevel(profile, game));
    setProfile((prev) => payRun(prev, game));
  }, [run, game, profile]);
  const fighting = !!fight && !fight.outcome;
  // In a fight Esc cancels the selected card instead.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      if (collection) setCollection(false);
      else if (!fighting) setSettings((open) => !open);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fighting, collection]);
  // The party screen unmounts while Settings is open, so its choice lives here.
  const [party, setParty] = useState<Color[]>(() => (profile.finishedRun ? [] : ['white']));
  const [suggesting, setSuggesting] = useState(!profile.finishedRun);
  const [again, setAgain] = useState(false);
  const [confirming, setConfirming] = useState(false);
  /** A saved Run waits behind the party screen until the player continues or starts over. */
  const [menu, setMenu] = useState(() => !!run && !run.outcome);

  // The act's picture sits behind every screen of the Run, under a dark veil so text stays readable.
  const act = run && !run.outcome && !menu ? run.act : 0;
  useEffect(() => {
    document.body.style.backgroundImage = act
      ? `linear-gradient(#2e2338cc, #2e2338cc), url(${import.meta.env.BASE_URL}art/backgrounds/act${act}.png)`
      : '';
  }, [act]);

  const start = (chosen: Color[]) => {
    if (run && !run.outcome) {
      // An abandoned Run pays like a loss; the state is replaced, so it cannot pay twice.
      setProfile((prev) => payRun(prev, game));
      dispatch({ type: 'abandon' });
    }
    setProfile((prev) => ({ ...prev, lastLevel: level }));
    dispatch({
      type: 'startRun',
      party: chosen,
      seed: runSeed(),
      unlocks: profile.unlocks,
      mischief: level,
    });
    setParty([]);
    setSuggesting(false);
    setAgain(false);
    setMenu(false);
    setConfirming(false);
  };

  const inBoss =
    !!run?.inNode && run.map[run.position!.floor - 1]![run.position!.column]!.kind === 'boss';
  useEffect(() => {
    music.play(fighting && !menu ? (inBoss ? 'boss' : 'fight') : 'map');
  }, [music, fighting, menu, inBoss]);

  const screen = () => {
    if (!run || (run.outcome && again) || menu)
      return (
        <PartySelect
          t={t}
          onStart={start}
          party={party}
          suggesting={suggesting}
          openLevel={profile.openLevel}
          level={level}
          onLevel={setLevel}
          cosmetics={profile.cosmetics}
          confirming={confirming}
          onConfirming={setConfirming}
          onCollection={() => setCollection(true)}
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
      return (
        <Result
          won={run.outcome === 'won'}
          t={t}
          onAgain={() => setAgain(true)}
          payout={payout(game)}
          fish={profile.fish}
          opened={opened}
          achievements={[...(run?.earned ?? [])]}
        />
      );
    if (!run.inNode) return <MapScreen run={run} dispatch={dispatch} t={t} />;
    if (fight?.outcome === 'won') return <RewardScreen run={run} dispatch={dispatch} t={t} />;
    const node = run.map[run.position!.floor - 1]![run.position!.column]!.kind;
    if (node === 'campfire') return <CampfireScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'event' && !fight) return <EventScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'treasure') return <TreasureScreen run={run} dispatch={dispatch} t={t} />;
    if (node === 'vendor') return <VendorScreen run={run} dispatch={dispatch} t={t} />;
    return (
      fight && (
        <CombatScreen fight={fight} dispatch={dispatch} t={t} cosmetics={profile.cosmetics} />
      )
    );
  };

  /** The Run's own screens, not the party menu in front of a saved Run. */
  const inRun = !!run && !run.outcome && !settings && !collection && !menu;

  return (
    <>
      <h1>{t('ui.title')}</h1>
      <AchievementNotice id={notices[0]} t={t} onDone={dismiss} />
      {settings ? (
        <Settings
          lang={lang}
          t={t}
          fish={profile.fish}
          hasRun={!!run && !run.outcome}
          audio={profile}
          onVolume={changeVolume}
          onMuted={changeMuted}
          onChange={changeLanguage}
          onExport={() => downloadSave(exportSave(profile, storage && loadRun(storage)))}
          onImport={(file) => {
            if (!storage) return;
            applySave(storage, file);
            // The game state lives in memory; a reload is the one path that rebuilds all of it.
            window.location.reload();
          }}
          onClose={() => setSettings(false)}
        />
      ) : collection ? (
        <CollectionScreen
          profile={profile}
          t={t}
          onBuy={(unlock) => setProfile((prev) => buyUnlock(prev, unlock))}
          onClose={() => setCollection(false)}
          onToggle={(id) => setProfile((prev) => toggleCosmetic(prev, id))}
        />
      ) : (
        screen()
      )}
      {inRun && run.mischief > 0 && (
        <p className="mischief-level">{t('ui.mischiefLevel', { level: run.mischief })}</p>
      )}
      {inRun && <RelicBar relics={run.relics} t={t} />}
      {inRun && <DeckView deck={run.deck} t={t} />}
      {!settings && (
        <button className="settings-button" onClick={() => setSettings(true)}>
          {t('ui.settings')}
        </button>
      )}
    </>
  );
}
