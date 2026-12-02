import type { CSSProperties } from 'react';
import { hueFromText } from './hueFromText';

// A soft background with readable text, in the hue given by `--hue`, with its own shades for the
// light and dark themes. Written out in full because Tailwind only generates classes it can read.
export const HUE_COLOR_CLASSES =
  'bg-[oklch(0.88_0.07_var(--hue))] text-[oklch(0.38_0.1_var(--hue))] dark:bg-[oklch(0.38_0.07_var(--hue))] dark:text-[oklch(0.88_0.07_var(--hue))]';

// Sets `--hue` for HUE_COLOR_CLASSES from a seed: the same seed always gives the same color.
export function hueStyle(seed: string): CSSProperties {
  return { '--hue': hueFromText(seed) } as CSSProperties;
}
