// A hue (0-359) derived from a text, always the same for the same text: lets something with no
// color of its own (a source without an icon) get a stable one without storing it anywhere.
// FNV-1a rather than a plain polynomial hash: with short texts like language codes ("es", "en")
// the plain one gave almost the same hue to texts that differ in their last letter.
export function hueFromText(text: string): number {
  let hash = 0x811c9dc5;
  for (const char of text.trim().toLowerCase()) {
    hash ^= char.codePointAt(0) ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash % 360;
}
