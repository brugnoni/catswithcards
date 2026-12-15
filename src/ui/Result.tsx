import { ACHIEVEMENT_FISH, type Payout } from '../progress/progress';
import type { T } from './run/DeckView';

interface ResultProps {
  won: boolean;
  t: T;
  onAgain: () => void;
  payout: Payout;
  /** The profile's Fish after this Run paid. */
  fish: number;
  /** The Mischief level this Run opened, if any. */
  opened: number | null;
  /** Ids of the achievements earned in this Run. */
  achievements: string[];
}

export function Result({ won, t, onAgain, payout, fish, opened, achievements }: ResultProps) {
  const label = {
    floors: t('ui.fishFloors'),
    elites: t('ui.fishElites'),
    bosses: t('ui.fishBosses'),
  };
  return (
    <main className="node-screen">
      <h2 role="status">{won ? t('ui.runWon') : t('ui.runLost')}</h2>
      <ul>
        {payout.lines.map((line) => (
          <li key={line.source}>
            {t('ui.fishLine', {
              source: label[line.source],
              count: line.count,
              fish: line.fish,
            })}
          </li>
        ))}
      </ul>
      <p>{t('ui.fishEarned', { fish: payout.total })}</p>
      <p>{t('ui.fishTotal', { total: fish })}</p>
      {achievements.length > 0 && (
        <>
          <p>{t('ui.achievementsEarned', { fish: achievements.length * ACHIEVEMENT_FISH })}</p>
          <ul>
            {achievements.map((id) => (
              <li key={id}>{t(`achievement.${id}.name`)}</li>
            ))}
          </ul>
        </>
      )}
      {opened && <p>{t('ui.levelOpened', { level: opened })}</p>}
      <button autoFocus onClick={onAgain}>
        {t('ui.playAgain')}
      </button>
    </main>
  );
}
