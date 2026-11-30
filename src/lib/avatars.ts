/**
 * DiceBear avatars via the free HTTP API: https://www.dicebear.com/how-to-use/http-api/
 * Seeds are random strings, never emails or names. Change DICEBEAR_VERSION to move to a newer API version.
 * Note: the public API is for non-commercial use; self-host it (see DiceBear docs) before a commercial launch.
 */
export const DICEBEAR_VERSION = '10.x';

export const AVATAR_STYLES = [
  { id: 'adventurer', label: 'Adventurer' },
  { id: 'pixel-art', label: 'Pixel art' },
] as const;

const BACKGROUNDS = 'c0aede,d1d4f9,b6e3f4,ffd5dc,ffdfbf';

export const diceUrl = (style: string, seed: string) =>
  `https://api.dicebear.com/${DICEBEAR_VERSION}/${style}/svg?seed=${encodeURIComponent(seed)}&backgroundColor=${BACKGROUNDS}`;

export const randomSeeds = (n = 6): string[] => Array.from({ length: n }, () => Math.random().toString(36).slice(2, 10));
