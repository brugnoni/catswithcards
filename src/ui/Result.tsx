import type { T } from './run/DeckView';

export function Result({ won, t, onAgain }: { won: boolean; t: T; onAgain: () => void }) {
  return (
    <main className="node-screen">
      <h2 role="status">{won ? t('ui.runWon') : t('ui.runLost')}</h2>
      <button autoFocus onClick={onAgain}>
        {t('ui.playAgain')}
      </button>
    </main>
  );
}
