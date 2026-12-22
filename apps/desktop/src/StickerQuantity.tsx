import React from 'react';
import {maxStickerCopies, validStickerCopies} from './sorting';
import {Field} from './ui';

export function StickerQuantity({value, onChange, name, disabled}: {
  value: number;
  onChange: (n: number) => void;
  name?: string;
  disabled?: boolean;
}) {
  const input = <input type="number" className="sticker-quantity" min={1} max={maxStickerCopies} step={1}
    aria-label={name} aria-invalid={!validStickerCopies(value)} disabled={disabled}
    value={Number.isNaN(value) ? '' : value}
    onChange={e => onChange(e.currentTarget.valueAsNumber)} />;
  return name ? input : <Field label="Stickers per family">{input}</Field>;
}
