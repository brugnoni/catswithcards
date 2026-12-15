import { useEffect, useState, type Dispatch } from 'react';
import type { Action } from '../../engine/apply';
import type { Run } from '../../engine/state';
import type { createT } from '../../i18n/t';
import './map.css';

const ICONS = {
  fight: '⚔️',
  elite: '💀',
  vendor: '🛒',
  campfire: '🔥',
  treasure: '🎁',
  event: '❓',
  boss: '👑',
};

/** Columns of the next floor the party can walk to. */
export function reachable({ map, position }: Pick<Run, 'map' | 'position'>): readonly number[] {
  if (!position) return map[0]!.map((_, column) => column);
  return map[position.floor - 1]![position.column]!.next;
}

/** The selected column after an arrow key; other keys leave it. */
export function moveSelection(columns: readonly number[], selected: number, key: string): number {
  const step = key === 'ArrowRight' ? 1 : key === 'ArrowLeft' ? -1 : 0;
  const sorted = columns.toSorted((a, b) => a - b);
  const index = sorted.indexOf(selected) + step;
  return sorted[(index + sorted.length) % sorted.length] ?? selected;
}

interface Props {
  run: Run;
  dispatch: Dispatch<Action>;
  t: ReturnType<typeof createT>;
}

export function MapScreen({ run, dispatch, t }: Props) {
  const { map, visited } = run;
  const columns = reachable(run);
  const [picked, setPicked] = useState<number>();
  const selected = picked !== undefined && columns.includes(picked) ? picked : columns[0];
  const floor = visited.length;
  const width = Math.max(...map.map((nodes) => nodes.length));
  /** Horizontal center of a node, in columns; the boss sits alone in the middle. */
  const x = (row: number, column: number) => (map[row]!.length === 1 ? width / 2 : column + 0.5);
  const y = (row: number) => map.length - row - 0.5;

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      // Enter on any other button, such as the language toggle, stays that button's.
      const other = event.target instanceof HTMLButtonElement && !event.target.matches('.node');
      if (selected === undefined || (event.key === 'Enter' && other)) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        setPicked(moveSelection(columns, selected, event.key));
      } else if (event.key === 'Enter') {
        event.preventDefault();
        dispatch({ type: 'chooseNode', column: selected });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  return (
    <main className="map">
      <h2>{t('ui.act', { act: run.act })}</h2>
      <p className="party">
        {run.cats.map((cat) => (
          <span key={cat.color}>
            {t(`cat.${cat.color}.name`)}: {t('ui.hp', { hp: cat.hp, max: cat.maxHp })}
          </span>
        ))}
        <strong>{t('ui.gold', { amount: run.gold })}</strong>
      </p>
      <div className="floors">
        <svg viewBox={`0 0 ${width} ${map.length}`} preserveAspectRatio="none" aria-hidden>
          {map.flatMap((nodes, row) =>
            nodes.flatMap((node, column) =>
              node.next.map((to) => (
                <line
                  key={`${row}-${column}-${to}`}
                  className={visited[row] === column && visited[row + 1] === to ? 'walked' : ''}
                  x1={x(row, column)}
                  y1={y(row)}
                  x2={x(row + 1, to)}
                  y2={y(row + 1)}
                />
              )),
            ),
          )}
        </svg>
        {map.flatMap((nodes, row) =>
          nodes.map((node, column) => {
            const open = row === floor && columns.includes(column);
            const state = visited[row] === column ? 'visited' : open ? 'open' : '';
            return (
              <button
                key={`${row}-${column}`}
                className={`node ${state} ${open && column === selected ? 'selected' : ''}`}
                style={{
                  left: `${(x(row, column) / width) * 100}%`,
                  top: `${(y(row) / map.length) * 100}%`,
                }}
                disabled={!open}
                title={t(`node.${node.kind}`)}
                aria-label={`${t('ui.floor', { floor: row + 1 })}: ${t(`node.${node.kind}`)}`}
                onClick={() => dispatch({ type: 'chooseNode', column })}
              >
                {ICONS[node.kind]}
              </button>
            );
          }),
        )}
      </div>
    </main>
  );
}
