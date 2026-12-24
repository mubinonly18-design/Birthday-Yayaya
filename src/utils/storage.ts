import type { BirthdayConfig } from '../types/birthday';
import { DEFAULT_BIRTHDAY_CONFIG } from '../config/defaults';

const STORAGE_KEY = 'birthday_wonderland_config_v5';

/**
 * Loads saved customization settings from localStorage and merges them
 * cleanly with DEFAULT_BIRTHDAY_CONFIG so newly added keys always exist.
 */
export function loadBirthdayConfig(): BirthdayConfig {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_BIRTHDAY_CONFIG;
    const parsed = JSON.parse(raw) as Partial<BirthdayConfig>;
    return {
      ...DEFAULT_BIRTHDAY_CONFIG,
      ...parsed,
      animations: {
        ...DEFAULT_BIRTHDAY_CONFIG.animations,
        ...(parsed.animations ?? {}),
      },
      stickers: Array.isArray(parsed.stickers)
        ? parsed.stickers
        : DEFAULT_BIRTHDAY_CONFIG.stickers,
      robloxMemories: Array.isArray(parsed.robloxMemories)
        ? parsed.robloxMemories
        : DEFAULT_BIRTHDAY_CONFIG.robloxMemories,
    };
  } catch {
    return DEFAULT_BIRTHDAY_CONFIG;
  }
}

/**
 * Saves settings to localStorage. Returns false if the browser storage quota
 * is full (for example, when several very large images or audio files are uploaded).
 */
export function saveBirthdayConfig(config: BirthdayConfig): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(config));
    return true;
  } catch {
    return false;
  }
}

/**
 * Clears saved customization settings and restores factory defaults.
 */
export function clearBirthdayConfig(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Helper to read a user-selected image file and optionally resize/compress
 * large photos so localStorage persistence stays fast and reliable on mobile.
 */
export function readImageFileAsDataUrl(file: File, maxDimension = 1280): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Invalid image data.'));
        return;
      }

      // Preserve transparency for PNG/WebP stickers or small files directly
      if (file.type === 'image/png' || file.type === 'image/webp' || file.type === 'image/gif') {
        if (file.size <= 700_000) {
          resolve(result);
          return;
        }
      }

      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outType = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        resolve(canvas.toDataURL(outType, outType === 'image/jpeg' ? 0.84 : undefined));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Helper to read an uploaded audio track as a data URL.
 */
export function readAudioFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read audio file.'));
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Invalid audio data.'));
      }
    };
    reader.readAsDataURL(file);
  });
}
