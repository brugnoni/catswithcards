import { useEffect } from 'react';
import { ACHIEVEMENT_FISH } from '../progress/progress';
import type { T } from './run/DeckView';

const NOTICE_MS = 4000;

interface Props {
  /** The achievement to announce, if any. */
  id: string | undefined;
  t: T;
  onDone: () => void;
}

/** A short notice that never takes focus or blocks play. The live region stays mounted so screen readers announce changes. */
export function AchievementNotice({ id, t, onDone }: Props) {
  useEffect(() => {
    if (!id) return;
    const timer = setTimeout(onDone, NOTICE_MS);
    return () => clearTimeout(timer);
  }, [id, onDone]);
  return (
    <div className="achievement-notice" role="status">
      {id && (
        <p>
          {t('ui.achievementEarned', { name: t(`achievement.${id}.name`), fish: ACHIEVEMENT_FISH })}
        </p>
      )}
    </div>
  );
}
