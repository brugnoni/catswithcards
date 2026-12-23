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

/** A 16 px icon (relic, intent, energy); nothing shows while its file is missing. */
export function Icon({ name }: { name: string }) {
  const [missing, setMissing] = useState(false);
  if (missing) return null;
  return (
    <img
      className="icon"
      src={`${import.meta.env.BASE_URL}art/icons/${name}.png`}
      alt=""
      aria-hidden
      onError={() => setMissing(true)}
    />
  );
}

/** A cosmetic drawn over the cat's sprite; it has the cat's size. */
function Overlay({ art }: { art: string }) {
  return (
    <img
      className="overlay"
      src={`${import.meta.env.BASE_URL}art/cosmetics/${art}.png`}
      alt=""
      aria-hidden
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
      {cosmetics.includes(`${color}Hat`) && <Overlay art={`${color}Hat`} />}
      {cosmetics.includes('goldenCollar') && <Overlay art="goldenCollar" />}
    </span>
  );
}
