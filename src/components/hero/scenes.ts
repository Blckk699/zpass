// The hero art scenes, in the order the hero headline rotates through them. `active` indexes this list.
export const HERO_SCENES = ["ticket", "donation", "course", "membership", "fundraiser", "split"] as const;
export type HeroScene = (typeof HERO_SCENES)[number];

/** How long one scene stays up when HeroArt runs its own timer. The headline owns the timer otherwise. */
export const HERO_SCENE_MS = 3200;

/** Any integer (negative, past the end) maps to a scene, so a caller can just keep counting up. */
export function sceneAt(active: number): HeroScene {
  const n = HERO_SCENES.length;
  const i = Number.isFinite(active) ? ((Math.trunc(active) % n) + n) % n : 0;
  return HERO_SCENES[i];
}

const GLYPHS = "0123456789abcdef";

/**
 * One frame of the "encrypted memo" effect: characters resolve left to right as `progress` goes 0 → 1, the rest
 * show as hex noise. Spaces and punctuation stay put so the line keeps its shape. `seed` picks the noise.
 */
export function scrambleFrame(text: string, progress: number, seed: number): string {
  const chars = Array.from(text);
  const p = Math.min(1, Math.max(0, progress));
  if (p >= 1) return text;
  const resolved = Math.floor(chars.length * p);
  let s = (seed | 0) ^ 0x5f3759df;
  return chars
    .map((ch, i) => {
      s = (Math.imul(s, 1103515245) + 12345) | 0;
      if (i < resolved || !/[\p{L}\p{N}]/u.test(ch)) return ch;
      return GLYPHS[(s >>> 16) % GLYPHS.length];
    })
    .join("");
}
