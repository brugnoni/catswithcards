import { useState } from 'react';

interface Props {
  /** Path under `public/art/`, without extension. */
  art: string;
  label: string;
  tone?: string;
  size?: 'card';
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
