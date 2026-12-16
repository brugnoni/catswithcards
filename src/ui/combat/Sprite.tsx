import { useState } from 'react';
import type { Color } from '../../engine/types';

interface Props {
  /** Path under `public/art/`, without extension. */
  art: string;
  label: string;
  tone?: string;
  size?: 'art';
}

export function Sprite({ art, label, tone = 'enemy', size }: Props) {
  const [missing, setMissing] = useState(false);
  const className = `sprite ${size ?? ''}`;
  if (missing)
    return (
      <span className={`${className} placeholder ${tone}`} aria-hidden>
        {label.charAt(0)}
      </span>
    );
  return (
    <img
      className={className}
      src={`${import.meta.env.BASE_URL}art/${art}.png`}
      alt=""
      onError={() => setMissing(true)}
    />
  );
}

/** A cat with the hat and collar turned on. */
export function CatSprite({
  color,
  label,
  cosmetics,
}: {
  color: Color;
  label: string;
  cosmetics: readonly string[];
}) {
  return (
    <span className="cat-figure">
      <Sprite art={`cats/${color}`} label={label} tone={color} />
      {cosmetics.includes(`${color}Hat`) && <span className={`hat ${color}`} aria-hidden />}
      {cosmetics.includes('goldenCollar') && <span className="collar" aria-hidden />}
    </span>
  );
}
