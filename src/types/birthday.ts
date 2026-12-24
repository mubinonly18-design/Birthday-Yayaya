/**
 * Shared TypeScript types for Birthday Wonderland customization state.
 * Everything here is serializable to localStorage and JSON export/import.
 */

export interface StickerItem {
  id: string;
  label: string;
  src: string;
  /** True when the sticker is a bundled white-background illustration blended with multiply */
  isDefaultWhiteBg: boolean;
  /** True for true-alpha transparent PNGs (renders cleanly with no frame and no multiply blend) */
  isTransparentPng?: boolean;
  /** Optional custom caption shown in the sticker scrapbook */
  caption: string;
}

export interface RobloxMemory {
  id: string;
  src: string;
  title: string;
  caption: string;
  tag: string;
}

export interface AnimationSettings {
  balloons: boolean;
  butterflies: boolean;
  sparkles: boolean;
  petals: boolean;
  fireworks: boolean;
  reducedMotion: boolean;
}

export interface ColorPalette {
  id: string;
  name: string;
  bg: string;
  bgAlt: string;
  surface: string;
  surfaceSoft: string;
  ink: string;
  inkMuted: string;
  accent: string;
  accentPink: string;
  accentGold: string;
}

export interface FontPairing {
  id: string;
  name: string;
  display: string;
  body: string;
}

export interface BirthdayConfig {
  /** Personalized recipient name (optional — leaves clean greeting when empty) */
  birthdayGirlName: string;
  /** Sender name used in the letter sign-off */
  senderName: string;
  /** Hero headline */
  heroTitle: string;
  /** Hero subtitle */
  heroSubtitle: string;
  /** Birthday reveal headline */
  revealHeadline: string;
  /** Full heartfelt birthday letter (paragraphs separated by blank lines) */
  letterMessage: string;
  /** Short date or keepsake note below the letter */
  letterDate: string;
  /** Optional uploaded profile photo (data URL or path) */
  profilePhoto: string;
  /** Custom hero background image (data URL or path) */
  backgroundImage: string;
  /** Custom birthday cake image (data URL or path) */
  cakeImage: string;
  /** Optional uploaded Roblox avatar image (data URL or path) */
  robloxAvatar: string;
  /** Roblox avatar caption */
  robloxUsername: string;
  /** Roblox screenshots / cozy hangout memories */
  robloxMemories: RobloxMemory[];
  /** Cute cartoon PNG stickers */
  stickers: StickerItem[];
  /** Selected palette preset id */
  paletteId: string;
  /** Optional user override for primary purple/accent color */
  customAccentColor: string;
  /** Optional user override for secondary pink accent color */
  customPinkColor: string;
  /** Selected font pairing id */
  fontPairingId: string;
  /** Ambient animation toggles */
  animations: AnimationSettings;
  /** Optional uploaded custom audio track data URL (null = built-in music box melody) */
  customMusicDataUrl: string | null;
  customMusicName: string;
  /** Music volume 0..1 */
  musicVolume: number;
}

export interface QuizChoice {
  id: 'excited_so' | 'excited_yes' | 'excited_no' | 'obviously' | 'ofcourse' | 'stillme';
  label: string;
  responseTitle: string;
  responseText: string;
  stickerIndex: number;
  accentColor: string;
}
