import { describe, expect, it } from 'vitest';
import { hueFromText } from './hueFromText';

describe('hueFromText', () => {
  it('returns the same hue for the same text', () => {
    expect(hueFromText('Olympus Scanlation')).toBe(hueFromText('Olympus Scanlation'));
  });

  it('ignores case and surrounding spaces', () => {
    expect(hueFromText('  MangaDex ')).toBe(hueFromText('mangadex'));
  });

  it('returns a different hue for different texts', () => {
    expect(hueFromText('Olympus Scanlation')).not.toBe(hueFromText('MangaDex'));
  });

  it.each(['', 'a', 'Olympus Scanlation', 'あいうえお', 'x'.repeat(500)])('stays within 0-359 for %j', (text) => {
    const hue = hueFromText(text);
    expect(hue).toBeGreaterThanOrEqual(0);
    expect(hue).toBeLessThan(360);
  });
});
