import type { PayoutLine } from '../progress/progress';
import type { T } from './run/DeckView';

interface ResultProps {
  won: boolean;
  t: T;
  onAgain: () => void;
  payout: { lines: PayoutLine[]; total: number };
  /** The profile's Fish after this Run paid. */
  fish: number;
}

export function Result({ won, t, onAgain, payout, fish }: ResultProps) {
  const label = {
    floors: t('ui.fishFloors'),
    elites: t('ui.fishElites'),
    bosses: t('ui.fishBosses'),
  };
  return (
    <main className="node-screen">
      <h2 role="status">{won ? t('ui.runWon') : t('ui.runLost')}</h2>
      <ul aria-label={t('ui.fishEarned', { fish: payout.total })}>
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
      <button autoFocus onClick={onAgain}>
        {t('ui.playAgain')}
      </button>
    </main>
  );
}
