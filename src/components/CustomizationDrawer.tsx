import { useEffect, useState, type ChangeEvent } from 'react';
import {
  Download,
  Gamepad2,
  Image as ImageIcon,
  Music,
  Palette,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Trash2,
  Type,
  Upload,
  X,
} from 'lucide-react';
import {
  COLOR_PALETTES,
  DEFAULT_BIRTHDAY_CONFIG,
  FONT_PAIRINGS,
} from '../config/defaults';
import type { BirthdayConfig, RobloxMemory, StickerItem } from '../types/birthday';
import { readAudioFileAsDataUrl, readImageFileAsDataUrl } from '../utils/storage';
import { StickerSprite } from './StickerSprite';

type StudioTab = 'text' | 'media' | 'roblox' | 'theme' | 'music';

interface CustomizationDrawerProps {
  open: boolean;
  initialTab?: string;
  config: BirthdayConfig;
  storageWarning: string | null;
  isMusicPlaying: boolean;
  onClose: () => void;
  onChange: (next: BirthdayConfig) => void;
  onReset: () => void;
  onToggleMusic: () => void;
}

const TABS: { id: StudioTab; label: string; icon: typeof Type }[] = [
  { id: 'text', label: 'Text', icon: Type },
  { id: 'media', label: 'Photos', icon: ImageIcon },
  { id: 'roblox', label: 'Roblox', icon: Gamepad2 },
  { id: 'theme', label: 'Theme', icon: Palette },
  { id: 'music', label: 'Music', icon: Music },
];

/**
 * Full slide-out Customization Studio allowing live editing of every name,
 * message, image, sticker, Roblox screenshot, palette, font, animation toggle,
 * and background music track with localStorage persistence.
 */
export function CustomizationDrawer({
  open,
  initialTab,
  config,
  storageWarning,
  isMusicPlaying,
  onClose,
  onChange,
  onReset,
  onToggleMusic,
}: CustomizationDrawerProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('text');
  const [confirmReset, setConfirmReset] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);

  useEffect(() => {
    if (initialTab && TABS.some((t) => t.id === initialTab)) {
      setActiveTab(initialTab as StudioTab);
    }
  }, [initialTab, open]);

  useEffect(() => {
    if (!open) {
      setConfirmReset(false);
      setUploadStatus(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const update = <K extends keyof BirthdayConfig>(key: K, value: BirthdayConfig[K]) => {
    onChange({ ...config, [key]: value });
  };

  const handleImageUpload = async (
    e: ChangeEvent<HTMLInputElement>,
    onSuccess: (dataUrl: string, fileName: string) => void
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadStatus('Processing image...');
      const dataUrl = await readImageFileAsDataUrl(file);
      onSuccess(dataUrl, file.name.replace(/\.[^.]+$/, ''));
      setUploadStatus('Saved locally.');
      window.setTimeout(() => setUploadStatus(null), 2200);
    } catch {
      setUploadStatus('Could not load that image. Try a PNG or JPG.');
    } finally {
      e.target.value = '';
    }
  };

  const handleAddSticker = (e: ChangeEvent<HTMLInputElement>) => {
    void handleImageUpload(e, (dataUrl, name) => {
      const next: StickerItem = {
        id: `stk-${Date.now()}`,
        label: name.slice(0, 20) || 'Custom Sticker',
        src: dataUrl,
        isDefaultWhiteBg: false,
        isTransparentPng: true,
        caption: 'Custom uploaded sticker',
      };
      update('stickers', [...config.stickers, next]);
    });
  };

  const handleAddRobloxMemory = (e: ChangeEvent<HTMLInputElement>) => {
    void handleImageUpload(e, (dataUrl, name) => {
      const next: RobloxMemory = {
        id: `mem-${Date.now()}`,
        src: dataUrl,
        title: name.slice(0, 32) || 'Roblox Memory',
        caption: 'A favorite moment from our games & chats.',
        tag: 'Roblox Screenshot',
      };
      update('robloxMemories', [next, ...config.robloxMemories]);
    });
  };

  const handleAudioUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 3_500_000) {
      setUploadStatus('Please choose an audio file under 3.5 MB for local saving.');
      e.target.value = '';
      return;
    }
    try {
      setUploadStatus('Loading audio...');
      const dataUrl = await readAudioFileAsDataUrl(file);
      onChange({
        ...config,
        customMusicDataUrl: dataUrl,
        customMusicName: file.name,
      });
      setUploadStatus('Audio uploaded! Press Play to listen.');
    } catch {
      setUploadStatus('Could not load audio file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'birthday-wonderland-settings.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BirthdayConfig>;
      onChange({
        ...DEFAULT_BIRTHDAY_CONFIG,
        ...parsed,
        animations: {
          ...DEFAULT_BIRTHDAY_CONFIG.animations,
          ...(parsed.animations ?? {}),
        },
      });
      setUploadStatus('Settings imported!');
      window.setTimeout(() => setUploadStatus(null), 2200);
    } catch {
      setUploadStatus('That file is not a valid settings JSON.');
    } finally {
      e.target.value = '';
    }
  };

  const inputClass =
    'w-full rounded-xl border border-[var(--bw-border)] bg-white px-3.5 py-2.5 text-sm text-[var(--bw-ink)] placeholder:text-[var(--bw-ink-muted)]/60 focus:border-[var(--bw-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--bw-accent)]/20';

  const labelClass = 'block text-xs font-semibold text-[var(--bw-ink)] mb-1.5';

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Customize Birthday Page">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-[#2d183b]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Drawer panel */}
      <aside className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#fdf9fe] shadow-2xl border-l border-[var(--bw-border)]">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[var(--bw-border)] px-5 py-4 bg-white/80">
          <div>
            <h2 className="font-display text-xl font-semibold text-[var(--bw-ink)]">
              Customize Wonderland
            </h2>
            <p className="text-xs text-[var(--bw-ink-muted)]">Changes update live &amp; save locally</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close customization panel"
            className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full text-[var(--bw-ink-muted)] hover:bg-[var(--bw-surface-soft)] hover:text-[var(--bw-ink)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Status / storage notice */}
        {(storageWarning || uploadStatus) && (
          <div className="border-b border-[var(--bw-border)] bg-[#f8eaf6] px-5 py-2 text-xs font-medium text-[var(--bw-ink)]">
            {uploadStatus ?? storageWarning}
          </div>
        )}

        {/* Section tabs */}
        <div className="flex items-center gap-1 overflow-x-auto border-b border-[var(--bw-border)] bg-white/60 px-3 py-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--bw-accent)] text-white shadow-sm'
                    : 'text-[var(--bw-ink-muted)] hover:bg-[var(--bw-surface-soft)] hover:text-[var(--bw-ink)]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Scrollable body */}
        <div className="soft-scroll flex-1 overflow-y-auto px-5 py-5 space-y-5">
          {activeTab === 'text' && (
            <>
              <div>
                <label htmlFor="bw-girl-name" className={labelClass}>
                  Birthday Girl&apos;s Name
                </label>
                <input
                  id="bw-girl-name"
                  type="text"
                  value={config.birthdayGirlName}
                  onChange={(e) => update('birthdayGirlName', e.target.value)}
                  placeholder="e.g. Ayesha, Sara, Maya..."
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="bw-hero-title" className={labelClass}>
                  Opening Headline
                </label>
                <input
                  id="bw-hero-title"
                  type="text"
                  value={config.heroTitle}
                  onChange={(e) => update('heroTitle', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="bw-hero-sub" className={labelClass}>
                  Opening Subtitle
                </label>
                <input
                  id="bw-hero-sub"
                  type="text"
                  value={config.heroSubtitle}
                  onChange={(e) => update('heroSubtitle', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="bw-reveal-title" className={labelClass}>
                  Gift Reveal Headline
                </label>
                <input
                  id="bw-reveal-title"
                  type="text"
                  value={config.revealHeadline}
                  onChange={(e) => update('revealHeadline', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <label htmlFor="bw-letter" className={labelClass}>
                  Heartfelt Birthday Message
                </label>
                <textarea
                  id="bw-letter"
                  rows={8}
                  value={config.letterMessage}
                  onChange={(e) => update('letterMessage', e.target.value)}
                  className={`${inputClass} resize-y leading-relaxed`}
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="bw-sender" className={labelClass}>
                    Your Name / Sign-off
                  </label>
                  <input
                    id="bw-sender"
                    type="text"
                    value={config.senderName}
                    onChange={(e) => update('senderName', e.target.value)}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="bw-date" className={labelClass}>
                    Polaroid Caption / Date
                  </label>
                  <input
                    id="bw-date"
                    type="text"
                    value={config.letterDate}
                    onChange={(e) => update('letterDate', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'media' && (
            <>
              {/* Profile Photo */}
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <p className={labelClass}>Profile Photo (Letter Polaroid)</p>
                <div className="mt-2 flex items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--bw-surface-soft)] px-4 py-2 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[#e9d9f0]">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e, (url) => update('profilePhoto', url))
                      }
                    />
                  </label>
                  {config.profilePhoto && (
                    <button
                      type="button"
                      onClick={() => update('profilePhoto', '')}
                      className="cursor-pointer text-xs font-medium text-rose-600 hover:underline"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>

              {/* Background Image */}
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <p className={labelClass}>Optional Background Image</p>
                <div className="mt-2 flex items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--bw-surface-soft)] px-4 py-2 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[#e9d9f0]">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e, (url) => update('backgroundImage', url))
                      }
                    />
                  </label>
                  {config.backgroundImage && (
                    <button
                      type="button"
                      onClick={() => update('backgroundImage', '')}
                      className="cursor-pointer text-xs font-medium text-rose-600 hover:underline"
                    >
                      Clear to Cream
                    </button>
                  )}
                </div>
              </div>

              {/* Birthday Cake Image */}
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <p className={labelClass}>Birthday Cake Image</p>
                <div className="mt-2 flex items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--bw-surface-soft)] px-4 py-2 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[#e9d9f0]">
                    <Upload className="h-3.5 w-3.5" />
                    Replace Cake
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e, (url) => update('cakeImage', url))
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => update('cakeImage', DEFAULT_BIRTHDAY_CONFIG.cakeImage)}
                    className="cursor-pointer text-xs font-medium text-[var(--bw-ink-muted)] hover:text-[var(--bw-ink)]"
                  >
                    Use Default
                  </button>
                </div>
              </div>

              {/* Funny Meme PNG Stickers */}
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--bw-ink)]">
                    Funny Meme PNGs ({config.stickers.length})
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--bw-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
                    <Plus className="h-3.5 w-3.5" />
                    Upload PNG
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAddSticker}
                    />
                  </label>
                </div>
                <p className="mb-3 text-[11px] leading-relaxed text-[var(--bw-ink-muted)]">
                  Upload your own funny transparent meme PNGs. The first two float neatly on the
                  sides of the Opening &amp; Question screens.
                </p>

                {config.stickers.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-[var(--bw-border)] bg-[#fcf8fd] px-3 py-4 text-center text-xs text-[var(--bw-ink-muted)]">
                    No meme PNGs uploaded yet. Click &ldquo;Upload PNG&rdquo; to add yours.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {config.stickers.map((stk, idx) => (
                      <div
                        key={stk.id}
                        className="flex items-center gap-3 rounded-xl border border-[var(--bw-border)] bg-[#fcf8fd] p-2.5"
                      >
                        <div className="h-12 w-12 shrink-0">
                          <StickerSprite sticker={stk} className="h-full w-full" />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <input
                            type="text"
                            value={stk.label}
                            aria-label="Meme label"
                            onChange={(e) =>
                              update(
                                'stickers',
                                config.stickers.map((s) =>
                                  s.id === stk.id ? { ...s, label: e.target.value } : s
                                )
                              )
                            }
                            className="w-full rounded-lg border border-[var(--bw-border)] bg-white px-2.5 py-1 text-xs text-[var(--bw-ink)]"
                          />
                          <p className="text-[10px] text-[var(--bw-ink-muted)] px-1">
                            {idx === 0
                              ? 'Shown on left side'
                              : idx === 1
                              ? 'Shown on right side'
                              : `Extra meme #${idx + 1}`}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              'stickers',
                              config.stickers.filter((s) => s.id !== stk.id)
                            )
                          }
                          aria-label={`Remove ${stk.label}`}
                          className="cursor-pointer rounded-lg p-1.5 text-[var(--bw-ink-muted)] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}

          {activeTab === 'roblox' && (
            <>
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--bw-ink)]">Roblox Avatar</p>
                <div className="flex items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--bw-surface-soft)] px-4 py-2 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[#e9d9f0]">
                    <Upload className="h-3.5 w-3.5" />
                    Upload Avatar
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) =>
                        void handleImageUpload(e, (url) => update('robloxAvatar', url))
                      }
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => update('robloxAvatar', DEFAULT_BIRTHDAY_CONFIG.robloxAvatar)}
                    className="cursor-pointer text-xs font-medium text-[var(--bw-ink-muted)] hover:text-[var(--bw-ink)]"
                  >
                    Default
                  </button>
                </div>
                <div>
                  <label htmlFor="bw-rblx-name" className={labelClass}>
                    Avatar Display Name
                  </label>
                  <input
                    id="bw-rblx-name"
                    type="text"
                    value={config.robloxUsername}
                    onChange={(e) => update('robloxUsername', e.target.value)}
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-semibold text-[var(--bw-ink)]">
                    Roblox Screenshots ({config.robloxMemories.length})
                  </p>
                  <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg bg-[var(--bw-accent)] px-3 py-1.5 text-xs font-semibold text-white hover:opacity-95">
                    <Plus className="h-3.5 w-3.5" />
                    Upload
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={handleAddRobloxMemory}
                    />
                  </label>
                </div>

                <div className="space-y-3">
                  {config.robloxMemories.map((mem) => (
                    <div
                      key={mem.id}
                      className="rounded-xl border border-[var(--bw-border)] bg-[#fcf8fd] p-3 space-y-2"
                    >
                      <div className="flex items-start gap-3">
                        <img
                          src={mem.src}
                          alt={mem.title}
                          referrerPolicy="no-referrer"
                          className="h-14 w-18 shrink-0 rounded-lg object-cover"
                        />
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <input
                            type="text"
                            value={mem.title}
                            aria-label="Screenshot title"
                            onChange={(e) =>
                              update(
                                'robloxMemories',
                                config.robloxMemories.map((m) =>
                                  m.id === mem.id ? { ...m, title: e.target.value } : m
                                )
                              )
                            }
                            className="w-full rounded-lg border border-[var(--bw-border)] bg-white px-2.5 py-1 text-xs font-medium text-[var(--bw-ink)]"
                          />
                          <input
                            type="text"
                            value={mem.caption}
                            aria-label="Screenshot caption"
                            onChange={(e) =>
                              update(
                                'robloxMemories',
                                config.robloxMemories.map((m) =>
                                  m.id === mem.id ? { ...m, caption: e.target.value } : m
                                )
                              )
                            }
                            className="w-full rounded-lg border border-[var(--bw-border)] bg-white px-2.5 py-1 text-xs text-[var(--bw-ink-muted)]"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            update(
                              'robloxMemories',
                              config.robloxMemories.filter((m) => m.id !== mem.id)
                            )
                          }
                          aria-label={`Delete ${mem.title}`}
                          className="cursor-pointer rounded-lg p-1.5 text-[var(--bw-ink-muted)] hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'theme' && (
            <>
              {/* Palette presets */}
              <div>
                <p className={labelClass}>Pastel Color Palette</p>
                <div className="grid grid-cols-2 gap-2.5">
                  {COLOR_PALETTES.map((p) => {
                    const active = config.paletteId === p.id;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() =>
                          onChange({
                            ...config,
                            paletteId: p.id,
                            customAccentColor: p.accent,
                            customPinkColor: p.accentPink,
                          })
                        }
                        className={`flex cursor-pointer flex-col items-start rounded-xl border p-3 text-left transition-all ${
                          active
                            ? 'border-[var(--bw-accent)] bg-white ring-2 ring-[var(--bw-accent)]/20'
                            : 'border-[var(--bw-border)] bg-white/70 hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center gap-1.5">
                          <span className="h-4 w-4 rounded-full" style={{ backgroundColor: p.accent }} />
                          <span className="h-4 w-4 rounded-full" style={{ backgroundColor: p.accentPink }} />
                          <span
                            className="h-4 w-4 rounded-full border border-black/10"
                            style={{ backgroundColor: p.bg }}
                          />
                        </div>
                        <span className="mt-2 text-xs font-semibold text-[var(--bw-ink)]">
                          {p.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Fine-tune accent colors */}
              <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--bw-ink)]">
                  Purple Accent
                  <input
                    type="color"
                    value={config.customAccentColor}
                    onChange={(e) => update('customAccentColor', e.target.value)}
                    className="h-10 w-full cursor-pointer rounded-lg border border-[var(--bw-border)] bg-transparent p-1"
                  />
                </label>
                <label className="flex flex-col gap-1.5 text-xs font-semibold text-[var(--bw-ink)]">
                  Pink Accent
                  <input
                    type="color"
                    value={config.customPinkColor}
                    onChange={(e) => update('customPinkColor', e.target.value)}
                    className="h-10 w-full cursor-pointer rounded-lg border border-[var(--bw-border)] bg-transparent p-1"
                  />
                </label>
              </div>

              {/* Font Pairing */}
              <div>
                <p className={labelClass}>Typography Pairing</p>
                <div className="space-y-2">
                  {FONT_PAIRINGS.map((f) => {
                    const active = config.fontPairingId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => update('fontPairingId', f.id)}
                        className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-4 py-3 text-left transition-all ${
                          active
                            ? 'border-[var(--bw-accent)] bg-white ring-2 ring-[var(--bw-accent)]/20'
                            : 'border-[var(--bw-border)] bg-white/70 hover:bg-white'
                        }`}
                      >
                        <span
                          className="text-lg font-medium text-[var(--bw-ink)]"
                          style={{ fontFamily: f.display }}
                        >
                          {f.name}
                        </span>
                        <span className="text-xs text-[var(--bw-ink-muted)]">
                          {active ? 'Active' : 'Select'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Animation toggles */}
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <p className="mb-3 text-xs font-semibold text-[var(--bw-ink)]">
                  Magical Animations
                </p>
                <div className="space-y-2.5">
                  {(
                    [
                      ['balloons', 'Floating Balloons'],
                      ['butterflies', 'Fluttering Butterflies'],
                      ['sparkles', 'Twinkling Stars & Sparkles'],
                      ['petals', 'Drifting Hearts & Petals'],
                      ['fireworks', 'Reveal Fireworks'],
                      ['reducedMotion', 'Calm / Reduced Motion Mode'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between text-sm text-[var(--bw-ink)]"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={config.animations[key]}
                        onChange={(e) =>
                          update('animations', {
                            ...config.animations,
                            [key]: e.target.checked,
                          })
                        }
                        className="h-4 w-4 accent-[var(--bw-accent)]"
                      />
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'music' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-5">
                <p className="text-xs font-semibold text-[var(--bw-ink-muted)]">Now Selected</p>
                <p className="mt-1 font-display text-lg font-semibold text-[var(--bw-ink)]">
                  {config.customMusicName}
                </p>

                <div className="mt-4 flex items-center gap-3">
                  <button
                    type="button"
                    onClick={onToggleMusic}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white shadow-sm whitespace-nowrap"
                    style={{
                      background: `linear-gradient(135deg, ${config.customAccentColor}, ${config.customPinkColor})`,
                    }}
                  >
                    {isMusicPlaying ? (
                      <>
                        <Pause className="h-4 w-4" />
                        Pause Music
                      </>
                    ) : (
                      <>
                        <Play className="h-4 w-4" />
                        Play Music
                      </>
                    )}
                  </button>
                </div>

                <label className="mt-5 block">
                  <div className="mb-1.5 flex items-center justify-between text-xs font-medium text-[var(--bw-ink-muted)]">
                    <span>Volume</span>
                    <span className="tabular-nums">{Math.round(config.musicVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={config.musicVolume}
                    onChange={(e) => update('musicVolume', parseFloat(e.target.value))}
                    className="w-full accent-[var(--bw-accent)]"
                  />
                </label>
              </div>

              <div className="rounded-2xl border border-[var(--bw-border)] bg-white p-4">
                <p className={labelClass}>Upload Custom Song (MP3 / WAV / OGG)</p>
                <p className="mb-3 text-xs leading-relaxed text-[var(--bw-ink-muted)]">
                  By default, a gentle built-in music-box lullaby plays offline. You can replace it
                  with any short song under 3.5 MB.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--bw-surface-soft)] px-4 py-2 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[#e9d9f0]">
                    <Upload className="h-3.5 w-3.5" />
                    Choose Audio File
                    <input
                      type="file"
                      accept="audio/*"
                      className="hidden"
                      onChange={(e) => void handleAudioUpload(e)}
                    />
                  </label>
                  {config.customMusicDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        onChange({
                          ...config,
                          customMusicDataUrl: null,
                          customMusicName: 'Soft Music Box Lullaby (Built-in)',
                        })
                      }
                      className="cursor-pointer text-xs font-medium text-[var(--bw-ink-muted)] hover:text-[var(--bw-ink)]"
                    >
                      Back to Music Box
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer actions: Export / Import / Reset */}
        <div className="border-t border-[var(--bw-border)] bg-white/90 px-5 py-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--bw-border)] bg-white px-3 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)] whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <label className="flex min-h-[38px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-[var(--bw-border)] bg-white px-3 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)] whitespace-nowrap">
              <Upload className="h-3.5 w-3.5" />
              Import JSON
              <input
                type="file"
                accept="application/json"
                className="hidden"
                onChange={(e) => void handleImportJson(e)}
              />
            </label>
          </div>

          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl text-xs font-medium text-[var(--bw-ink-muted)] hover:bg-rose-50 hover:text-rose-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Everything to Defaults
            </button>
          ) : (
            <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-2">
              <span className="flex-1 text-xs font-medium text-rose-700 pl-1">Reset all edits?</span>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-medium text-[var(--bw-ink)]"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
