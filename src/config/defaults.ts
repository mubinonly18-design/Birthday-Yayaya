import type {
  BirthdayConfig,
  ColorPalette,
  FontPairing,
  QuizChoice,
} from '../types/birthday';

/**
 * =====================================================================
 * EASY CUSTOMIZATION DEFAULTS
 * Uses the user's own uploaded cat memes & Catwoman mask across pages.
 * Edit text/colors here or live via the Customize button!
 * =====================================================================
 */

// User-provided playful cat memes, Catwoman mask & birthday portrait (optimized for fast static hosting)
export const MEME_CATWOMAN_MASK = './assets/catwoman-mask.jpg';
export const MEME_CAT_COOL = './assets/cat-cool.png';
export const MEME_CAT_FLOWERS = './assets/cat-flowers.png';
export const MEME_CAT_BATMAN = './assets/catwoman-kitten.jpg';
export const MEME_CAT_SHAKA = './assets/cat-shaka.jpg';
export const BIRTHDAY_GIRL_PHOTO = './assets/birthday-girl.jpg';

// Cute gingham & cream landscape palettes
export const COLOR_PALETTES: ColorPalette[] = [
  {
    id: 'lavender-cream',
    name: 'Lavender & Cream',
    bg: '#f6f2ea',
    bgAlt: '#f1ecf7',
    surface: '#faf7f1',
    surfaceSoft: '#ebe4f3',
    ink: '#4d2b66',
    inkMuted: '#6f5484',
    accent: '#7c4da1',
    accentPink: '#cc679b',
    accentGold: '#c98a2e',
  },
  {
    id: 'berry-cream',
    name: 'Pink & Cream Gingham',
    bg: '#f7f1e6',
    bgAlt: '#f9eff3',
    surface: '#faf5ec',
    surfaceSoft: '#f2e5e9',
    ink: '#7d2948',
    inkMuted: '#8f596f',
    accent: '#b03d66',
    accentPink: '#d96e95',
    accentGold: '#c98a2e',
  },
  {
    id: 'cherry-cream',
    name: 'Cherry Cream (Classic)',
    bg: '#f8f2e7',
    bgAlt: '#f6ece8',
    surface: '#fbf6ec',
    surfaceSoft: '#f2e4df',
    ink: '#8c2222',
    inkMuted: '#8f5050',
    accent: '#a42828',
    accentPink: '#cf5252',
    accentGold: '#c78c34',
  },
  {
    id: 'blush-sky',
    name: 'Blush Rose Milk',
    bg: '#fbf4f2',
    bgAlt: '#f6edf4',
    surface: '#fdf8f6',
    surfaceSoft: '#f4e5e8',
    ink: '#6e2c44',
    inkMuted: '#8a596c',
    accent: '#c25478',
    accentPink: '#9e62b5',
    accentGold: '#c98838',
  },
];

// Curated font pairings
export const FONT_PAIRINGS: FontPairing[] = [
  {
    id: 'amatic-fredoka',
    name: 'Cute Handwritten',
    display: '"Amatic SC", cursive',
    body: '"Fredoka", system-ui, sans-serif',
  },
  {
    id: 'patrick-quicksand',
    name: 'Soft Diary',
    display: '"Patrick Hand", cursive',
    body: '"Quicksand", system-ui, sans-serif',
  },
  {
    id: 'fraunces-jakarta',
    name: 'Storybook Serif',
    display: '"Fraunces", Georgia, serif',
    body: '"Plus Jakarta Sans", system-ui, sans-serif',
  },
  {
    id: 'cormorant-dmsans',
    name: 'Elegant Letter',
    display: '"Cormorant Garamond", Georgia, serif',
    body: '"DM Sans", system-ui, sans-serif',
  },
];

export const DEFAULT_LETTER_MESSAGE = `I'm genuinely glad I got to know you. From random conversations to all those fun moments, you've made ordinary days a little more interesting.

I hope this year brings you happiness, countless beautiful memories, success and everything your heart wishes for.

May Allah always keep you happy, protect you and bless you with the best things in life.

Stay happy & stay blessed. ❤️`;

// Defaults using crisp transparent PNG cat cutouts + Catwoman kitten
export const DEFAULT_BIRTHDAY_CONFIG: BirthdayConfig = {
  birthdayGirlName: '',
  senderName: 'Someone rooting for you',
  heroTitle: 'HEY, BIRTHDAY GIRL! 🎀',
  heroSubtitle: "Someone's getting older... 👀",
  revealHeadline: 'HAPPY BIRTHDAY!! 🎂❤️',
  letterMessage: DEFAULT_LETTER_MESSAGE,
  letterDate: 'Made just for your special day',
  profilePhoto: '',
  backgroundImage: '',
  cakeImage: '',
  robloxAvatar: '',
  robloxUsername: 'Main Character Vibes',
  robloxMemories: [],
  stickers: [
    {
      id: 'meme-cool-png',
      label: 'Cool Cat',
      src: MEME_CAT_COOL,
      isDefaultWhiteBg: false,
      isTransparentPng: true,
      caption: 'Too cool vibes',
    },
    {
      id: 'meme-flowers-png',
      label: 'Flowers & Snickers',
      src: MEME_CAT_FLOWERS,
      isDefaultWhiteBg: false,
      isTransparentPng: true,
      caption: 'For you',
    },
    {
      id: 'meme-shaka',
      label: 'Chill Cat',
      src: MEME_CAT_SHAKA,
      isDefaultWhiteBg: false,
      isTransparentPng: false,
      caption: 'Chill vibes',
    },
    {
      id: 'meme-batman',
      label: 'Catwoman Kitten',
      src: MEME_CAT_BATMAN,
      isDefaultWhiteBg: false,
      isTransparentPng: false,
      caption: 'Stay legendary',
    },
  ],
  paletteId: 'lavender-cream',
  customAccentColor: '#7c4da1',
  customPinkColor: '#cc679b',
  fontPairingId: 'amatic-fredoka',
  animations: {
    balloons: false,
    butterflies: false,
    sparkles: false,
    petals: false,
    fireworks: true,
    reducedMotion: false,
  },
  customMusicDataUrl: null,
  customMusicName: 'Soft Music Box Lullaby (Built-in)',
  musicVolume: 0.45,
};

// Playful "Are you excited?" question options
export const EXCITED_CHOICES: QuizChoice[] = [
  {
    id: 'excited_so',
    label: 'SO excited!! 🎉',
    responseTitle: "That's the energy!",
    responseText: 'Good, because it only gets better from here.',
    stickerIndex: 1,
    accentColor: '#b03d66',
  },
  {
    id: 'excited_yes',
    label: 'Obviously, yes! 😌',
    responseTitle: 'Knew it.',
    responseText: 'Okay, one more quick question before the surprise.',
    stickerIndex: 0,
    accentColor: '#7c4da1',
  },
  {
    id: 'excited_no',
    label: 'Nope... (lie) 😏',
    responseTitle: 'Nice try — totally caught lying.',
    responseText: "We both know you're smiling right now.",
    stickerIndex: 2,
    accentColor: '#9c4c86',
  },
];

// Clean, natural, funny responses
export const QUIZ_CHOICES: QuizChoice[] = [
  {
    id: 'obviously',
    label: 'Obviously me 💅',
    responseTitle: "Fair enough, can't argue with that.",
    responseText: 'Confidence is high today — respect.',
    stickerIndex: 0,
    accentColor: '#b03d66',
  },
  {
    id: 'ofcourse',
    label: 'Me, of course! 🎀',
    responseTitle: '100% correct answer.',
    responseText: 'Quick, honest, and zero hesitation.',
    stickerIndex: 1,
    accentColor: '#7c4da1',
  },
  {
    id: 'stillme',
    label: 'Still me. Any doubts? 🙄',
    responseTitle: 'Zero doubts detected.',
    responseText: 'Alright alright, you definitely win today.',
    stickerIndex: 3,
    accentColor: '#9c4c86',
  },
];
