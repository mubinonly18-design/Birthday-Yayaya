import { Suspense, lazy, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowLeft,
  ArrowRight,
  Gift,
  Heart,
} from 'lucide-react';
import {
  BIRTHDAY_GIRL_PHOTO,
  COLOR_PALETTES,
  DEFAULT_BIRTHDAY_CONFIG,
  EXCITED_CHOICES,
  FONT_PAIRINGS,
  MEME_CATWOMAN_MASK,
  MEME_CAT_BATMAN,
  MEME_CAT_COOL,
  MEME_CAT_FLOWERS,
  MEME_CAT_SHAKA,
  QUIZ_CHOICES,
} from './config/defaults';
import { musicBoxPlayer } from './utils/musicBox';
import type { BirthdayConfig, QuizChoice, StickerItem } from './types/birthday';
import { AmbientWonderland } from './components/AmbientWonderland';
import { FireworksCanvas } from './components/FireworksCanvas';
import { BirthdayCakeStage } from './components/BirthdayCakeStage';

const AdminPage = lazy(() =>
  import('./components/AdminPage').then((m) => ({ default: m.AdminPage }))
);

const TOTAL_STEPS = 4;

const RELEASE_BALLOONS = [
  { left: '10%', color: '#f5b3d0', sway: '18px', dur: '5.5s', delay: '0s', size: 46 },
  { left: '28%', color: '#cfa6f2', sway: '-14px', dur: '6.1s', delay: '0.1s', size: 42 },
  { left: '52%', color: '#ffe194', sway: '22px', dur: '5.3s', delay: '0.05s', size: 40 },
  { left: '74%', color: '#f7b9d6', sway: '-20px', dur: '5.9s', delay: '0.16s', size: 46 },
  { left: '89%', color: '#c4a1f5', sway: '16px', dur: '5.6s', delay: '0.08s', size: 42 },
];

function isAdminPath(): boolean {
  const path = window.location.pathname.replace(/\/+$/, '');
  const hash = window.location.hash.replace(/^#\/?/, '');
  return path === '/admin' || path.endsWith('/admin') || hash === 'admin';
}

function MemeCard({
  sticker,
  className = '',
  alt,
}: {
  sticker: StickerItem;
  className?: string;
  alt?: string;
}) {
  if (sticker.isTransparentPng) {
    return (
      <img
        src={sticker.src}
        alt={alt ?? sticker.label}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`select-none object-contain drop-shadow-[0_10px_18px_rgba(78,42,102,0.16)] ${className}`}
      />
    );
  }
  if (sticker.isDefaultWhiteBg) {
    return (
      <img
        src={sticker.src}
        alt={alt ?? sticker.label}
        referrerPolicy="no-referrer"
        draggable={false}
        className={`select-none object-contain mix-blend-multiply drop-shadow-[0_6px_12px_rgba(78,42,102,0.12)] ${className}`}
      />
    );
  }
  return (
    <div
      className={`overflow-hidden rounded-[1.75rem] border-[5px] border-white bg-white shadow-[0_14px_28px_rgba(78,42,102,0.16)] ${className}`}
    >
      <img
        src={sticker.src}
        alt={alt ?? sticker.label}
        referrerPolicy="no-referrer"
        draggable={false}
        className="h-full w-full select-none object-cover"
      />
    </div>
  );
}

export default function App() {
  const [config, setConfig] = useState<BirthdayConfig>(DEFAULT_BIRTHDAY_CONFIG);
  const [isAdminRoute, setIsAdminRoute] = useState<boolean>(() => isAdminPath());
  const [step, setStep] = useState<number>(0);
  const [isMusicPlaying, setIsMusicPlaying] = useState(false);
  const [fireworksKey, setFireworksKey] = useState(0);

  // Step 1: Excited question state
  const [selectedExcited, setSelectedExcited] = useState<QuizChoice | null>(null);
  const [excitedTick, setExcitedTick] = useState(0);

  // Step 2: Coolest person quiz state (must pick an option before advancing — zero skipping)
  const [selectedChoice, setSelectedChoice] = useState<QuizChoice | null>(null);
  const [choiceTick, setChoiceTick] = useState(0);

  // Step 3: Gift box -> Catwoman + Happy Birthday + heartfelt note reveal
  const [giftStage, setGiftStage] = useState<'closed' | 'opening' | 'opened'>('closed');
  const [balloonBurstKey, setBalloonBurstKey] = useState(0);

  const [profileImgFailed, setProfileImgFailed] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const autoplayStartedRef = useRef(false);

  // Keep route synced on back/forward or hash changes
  useEffect(() => {
    const syncRoute = () => setIsAdminRoute(isAdminPath());
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  // Load live customized config from the backend so admin edits apply across devices
  useEffect(() => {
    let active = true;
    fetch('/api/config')
      .then((res) => {
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('application/json')) return null;
        return res.json();
      })
      .then((data: { config?: Partial<BirthdayConfig> | null } | null) => {
        if (!active || !data?.config) return;
        const incoming = data.config;
        setConfig({
          ...DEFAULT_BIRTHDAY_CONFIG,
          ...incoming,
          animations: {
            ...DEFAULT_BIRTHDAY_CONFIG.animations,
            ...(incoming.animations ?? {}),
          },
          stickers: Array.isArray(incoming.stickers)
            ? incoming.stickers
            : DEFAULT_BIRTHDAY_CONFIG.stickers,
          robloxMemories: Array.isArray(incoming.robloxMemories)
            ? incoming.robloxMemories
            : DEFAULT_BIRTHDAY_CONFIG.robloxMemories,
        });
      })
      .catch(() => {
        // Keep clean defaults if offline
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setProfileImgFailed(false);
  }, [config.profilePhoto]);

  useEffect(() => {
    musicBoxPlayer.setVolume(config.musicVolume);
    if (audioRef.current) {
      audioRef.current.volume = config.musicVolume;
    }
  }, [config.musicVolume]);

  const startMusic = () => {
    if (config.customMusicDataUrl && audioRef.current) {
      audioRef.current.volume = config.musicVolume;
      void audioRef.current
        .play()
        .then(() => {
          setIsMusicPlaying(true);
          autoplayStartedRef.current = true;
        })
        .catch(() => {
          // Will retry on next user interaction if blocked by browser autoplay policy
        });
    } else {
      musicBoxPlayer.start(config.musicVolume);
      setIsMusicPlaying(true);
      autoplayStartedRef.current = true;
    }
  };

  const toggleMusic = () => {
    if (isMusicPlaying) {
      musicBoxPlayer.stop();
      audioRef.current?.pause();
      setIsMusicPlaying(false);
      return;
    }
    startMusic();
  };

  // AUTOMATIC background music in Visitor Mode: try immediately + unlock silently on first tap/click/key
  useEffect(() => {
    if (isAdminRoute) return;

    const tryAutoplay = () => {
      if (autoplayStartedRef.current) return;
      startMusic();
    };

    tryAutoplay();

    const unlockOnGesture = () => {
      if (!autoplayStartedRef.current) {
        tryAutoplay();
      }
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
      window.removeEventListener('click', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
    };

    window.addEventListener('pointerdown', unlockOnGesture, { passive: true });
    window.addEventListener('touchstart', unlockOnGesture, { passive: true });
    window.addEventListener('click', unlockOnGesture, { passive: true });
    window.addEventListener('keydown', unlockOnGesture, { passive: true });

    const shouldResumeRef = { active: false };

    const pauseForBackground = () => {
      if (musicBoxPlayer.getPlaying() || (audioRef.current && !audioRef.current.paused)) {
        shouldResumeRef.active = true;
      }
      musicBoxPlayer.stop();
      audioRef.current?.pause();
      setIsMusicPlaying(false);
    };

    const resumeFromBackground = () => {
      if (document.hidden) return;
      if (shouldResumeRef.active || (!isAdminRoute && autoplayStartedRef.current)) {
        shouldResumeRef.active = false;
        startMusic();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pauseForBackground();
      } else {
        resumeFromBackground();
      }
    };

    const handlePageHide = () => pauseForBackground();
    const handleBlur = () => pauseForBackground();
    const handleFocus = () => resumeFromBackground();
    const handlePageShow = () => resumeFromBackground();

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('blur', handleBlur);
    window.addEventListener('focus', handleFocus);
    window.addEventListener('pageshow', handlePageShow);

    return () => {
      window.removeEventListener('pointerdown', unlockOnGesture);
      window.removeEventListener('touchstart', unlockOnGesture);
      window.removeEventListener('click', unlockOnGesture);
      window.removeEventListener('keydown', unlockOnGesture);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('blur', handleBlur);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener('pageshow', handlePageShow);
    };
  }, [isAdminRoute, config.customMusicDataUrl]); // eslint-disable-line react-hooks/exhaustive-deps

  // Also ensure audio stops immediately if minimized while testing music inside /admin
  useEffect(() => {
    if (!isAdminRoute) return;
    const stopOnHide = () => {
      if (document.hidden) {
        musicBoxPlayer.stop();
        audioRef.current?.pause();
        setIsMusicPlaying(false);
      }
    };
    document.addEventListener('visibilitychange', stopOnHide);
    window.addEventListener('pagehide', stopOnHide);
    window.addEventListener('blur', stopOnHide);
    return () => {
      document.removeEventListener('visibilitychange', stopOnHide);
      window.removeEventListener('pagehide', stopOnHide);
      window.removeEventListener('blur', stopOnHide);
    };
  }, [isAdminRoute]);

  useEffect(() => {
    return () => {
      musicBoxPlayer.stop();
      audioRef.current?.pause();
    };
  }, []);

  const palette = useMemo(
    () => COLOR_PALETTES.find((p) => p.id === config.paletteId) ?? COLOR_PALETTES[0],
    [config.paletteId]
  );

  const fontPairing = useMemo(
    () => FONT_PAIRINGS.find((f) => f.id === config.fontPairingId) ?? FONT_PAIRINGS[0],
    [config.fontPairingId]
  );

  const accent = config.customAccentColor || palette.accent;
  const pink = config.customPinkColor || palette.accentPink;

  const themeStyle = {
    '--bw-bg': palette.bg,
    '--bw-bg-alt': palette.bgAlt,
    '--bw-surface': palette.surface,
    '--bw-surface-soft': palette.surfaceSoft,
    '--bw-ink': palette.ink,
    '--bw-ink-muted': palette.inkMuted,
    '--bw-accent': accent,
    '--bw-accent-pink': pink,
    '--bw-accent-gold': palette.accentGold,
    '--bw-font-display': fontPairing.display,
    '--bw-font-body': fontPairing.body,
  } as CSSProperties;

  // Record her interaction silently to the server so /admin can view it
  const logResponseEvent = (
    choiceId:
      | 'excited_so'
      | 'excited_yes'
      | 'excited_no'
      | 'obviously'
      | 'ofcourse'
      | 'stillme'
      | 'gift_opened'
  ) => {
    fetch('/api/responses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ choiceId }),
    }).catch(() => {
      // Never interrupt the birthday card experience
    });
  };

  const fireConfetti = (count = 75) => {
    confetti({
      particleCount: count,
      spread: 74,
      origin: { y: 0.6 },
      colors: [accent, pink, '#ffe28f', '#e5c1ff', '#ffffff'],
    });
  };

  const handleSelectExcited = (choice: QuizChoice) => {
    setSelectedExcited(choice);
    setExcitedTick((t) => t + 1);
    fireConfetti(choice.id === 'excited_no' ? 24 : 50);
    logResponseEvent(choice.id);
  };

  const handleSelectQuiz = (choice: QuizChoice) => {
    setSelectedChoice(choice);
    setChoiceTick((t) => t + 1);
    fireConfetti(42);
    logResponseEvent(choice.id);
  };

  const handleOpenGift = () => {
    if (giftStage !== 'closed') return;
    setGiftStage('opening');
    setBalloonBurstKey((k) => k + 1);
    setFireworksKey((k) => k + 1);
    fireConfetti(95);
    logResponseEvent('gift_opened');
    window.setTimeout(() => {
      setGiftStage('opened');
    }, 640);
  };

  const navigateHome = () => {
    const cleanedPath = window.location.pathname.replace(/\/admin\/?$/, '/') || '/';
    window.history.pushState({}, '', cleanedPath);
    setIsAdminRoute(false);
  };

  // Render /admin Dashboard
  if (isAdminRoute) {
    return (
      <div style={themeStyle} className="font-body text-[var(--bw-ink)]">
        {config.customMusicDataUrl && (
          <audio ref={audioRef} src={config.customMusicDataUrl} loop preload="auto" className="hidden" />
        )}
        <Suspense
          fallback={
            <div className="gingham-border flex min-h-screen w-full items-center justify-center p-6">
              <div className="rounded-3xl border border-[var(--bw-border)] bg-[var(--bw-surface)] px-8 py-6 text-sm font-medium text-[var(--bw-ink-muted)] shadow-lg">
                Loading admin...
              </div>
            </div>
          }
        >
          <AdminPage
            config={config}
            isMusicPlaying={isMusicPlaying}
            onConfigChange={setConfig}
            onToggleMusic={toggleMusic}
            onBackToVisitor={navigateHome}
          />
        </Suspense>
      </div>
    );
  }

  // Visitor Mode — pure, clean, zero top-right buttons!
  const letterParagraphs = config.letterMessage
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  const displayIsTallHandwritten =
    config.fontPairingId === 'amatic-fredoka' || config.fontPairingId === 'patrick-quicksand';

  const coolMeme: StickerItem = config.stickers[0] ?? {
    id: 'm0',
    label: 'Cool Cat',
    src: MEME_CAT_COOL,
    isDefaultWhiteBg: false,
    isTransparentPng: true,
    caption: '',
  };
  const flowersMeme: StickerItem = config.stickers[1] ?? {
    id: 'm1',
    label: 'Flowers & Snickers',
    src: MEME_CAT_FLOWERS,
    isDefaultWhiteBg: false,
    isTransparentPng: true,
    caption: '',
  };
  const shakaMeme: StickerItem = config.stickers[2] ?? {
    id: 'm2',
    label: 'Chill Cat',
    src: MEME_CAT_SHAKA,
    isDefaultWhiteBg: false,
    isTransparentPng: false,
    caption: '',
  };
  const batmanMeme: StickerItem = config.stickers[3] ?? {
    id: 'm3',
    label: 'Catwoman Kitten',
    src: MEME_CAT_BATMAN,
    isDefaultWhiteBg: false,
    isTransparentPng: false,
    caption: '',
  };

  const activeExcitedMeme =
    selectedExcited !== null
      ? config.stickers[selectedExcited.stickerIndex % Math.max(1, config.stickers.length)] ??
        flowersMeme
      : flowersMeme;

  const activeQuizMeme =
    selectedChoice !== null
      ? config.stickers[selectedChoice.stickerIndex % Math.max(1, config.stickers.length)] ??
        coolMeme
      : coolMeme;

  return (
    <div
      style={themeStyle}
      className={`gingham-border relative flex min-h-screen w-full items-stretch justify-center overflow-x-hidden px-4 sm:px-10 md:px-16 lg:px-24 font-body ${
        config.animations.reducedMotion ? 'reduced-motion' : ''
      }`}
    >
      {config.customMusicDataUrl && (
        <audio ref={audioRef} src={config.customMusicDataUrl} loop preload="auto" className="hidden" />
      )}

      <AmbientWonderland
        animations={config.animations}
        accentColor={accent}
        pinkColor={pink}
      />

      <FireworksCanvas
        burstKey={fireworksKey}
        enabled={config.animations.fireworks && !config.animations.reducedMotion}
      />

      {balloonBurstKey > 0 && (
        <div
          key={balloonBurstKey}
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden"
          aria-hidden="true"
        >
          {RELEASE_BALLOONS.map((b, i) => (
            <div
              key={i}
              className="animate-balloon-burst absolute bottom-0 opacity-0"
              style={
                {
                  left: b.left,
                  '--sway': b.sway,
                  '--dur': b.dur,
                  '--delay': b.delay,
                } as CSSProperties
              }
            >
              <svg width={b.size} height={b.size * 1.42} viewBox="0 0 60 86" fill="none">
                <path d="M30 56 Q 26 70 32 84" stroke="rgba(143,78,176,0.34)" strokeWidth="1.5" />
                <ellipse cx="30" cy="28" rx="22" ry="26" fill={b.color} />
                <polygon points="27,53 33,53 30,58" fill={b.color} />
                <ellipse
                  cx="22"
                  cy="18"
                  rx="4"
                  ry="8"
                  transform="rotate(-22 22 18)"
                  fill="rgba(255,255,255,0.65)"
                />
              </svg>
            </div>
          ))}
        </div>
      )}

      {/* Clean Cream Landscape Frame (NO music button, NO customize button in visitor mode!) */}
      <main
        className="relative z-20 flex min-h-screen w-full max-w-[1240px] flex-col justify-between overflow-hidden border-x-[3px] shadow-[0_0_48px_rgba(80,35,62,0.12)] sm:my-4 sm:min-h-[calc(100vh-2rem)] sm:rounded-[38px] sm:border-[3px]"
        style={{
          backgroundColor: 'var(--bw-surface)',
          borderColor: `color-mix(in srgb, ${accent} 62%, white)`,
        }}
      >
        {config.backgroundImage && (
          <div className="pointer-events-none absolute inset-0 z-0">
            <img
              src={config.backgroundImage}
              alt=""
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover opacity-30"
            />
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(180deg, rgba(252,248,242,0.72), rgba(252,248,242,0.82))',
              }}
            />
          </div>
        )}

        {/* GUIDED 3-STEP LANDSCAPE FLOW */}
        <div
          key={step}
          className="animate-slide-enter relative z-20 flex flex-1 flex-col items-center justify-center px-6 py-8 sm:px-12 md:px-16"
        >
          {/* STEP 0: OPENING SCREEN */}
          {step === 0 && (
            <div className="relative flex w-full flex-1 flex-col items-center justify-center py-6 text-center">
              <div
                className="animate-sticker-bob pointer-events-none hidden md:block md:absolute md:bottom-2 md:left-2 md:h-40 md:w-40 lg:h-48 lg:w-48"
                style={{ '--sticker-rot': '-4deg' } as CSSProperties}
              >
                <MemeCard sticker={coolMeme} className="h-full w-full" />
              </div>
              <div
                className="animate-sticker-bob pointer-events-none hidden md:block md:absolute md:bottom-2 md:right-2 md:h-44 md:w-44 lg:h-52 lg:w-52"
                style={{ '--sticker-rot': '4deg', animationDelay: '-1.6s' } as CSSProperties}
              >
                <MemeCard sticker={flowersMeme} className="h-full w-full" />
              </div>

              <div className="mb-5 flex items-center justify-center gap-4 md:hidden">
                <div className="h-28 w-28 -rotate-3">
                  <MemeCard sticker={coolMeme} className="h-full w-full" />
                </div>
                <div className="h-28 w-28 rotate-3">
                  <MemeCard sticker={flowersMeme} className="h-full w-full" />
                </div>
              </div>

              {config.birthdayGirlName.trim() && (
                <p className="mb-1 text-base font-medium sm:text-lg" style={{ color: pink }}>
                  For {config.birthdayGirlName.trim()}
                </p>
              )}

              <h1
                className={`text-balance font-display font-bold tracking-tight text-[var(--bw-ink)] ${
                  displayIsTallHandwritten
                    ? 'text-[clamp(3.6rem,8vw,6.4rem)] leading-[0.95]'
                    : 'text-[clamp(2.5rem,5.4vw,4.6rem)] leading-[1.08]'
                }`}
              >
                {config.heroTitle}
              </h1>

              <p className="mt-4 text-lg font-medium text-[var(--bw-ink-muted)] sm:text-2xl">
                {config.heroSubtitle}
              </p>

              <button
                type="button"
                onClick={() => setStep(1)}
                className="mt-10 inline-flex min-h-[54px] cursor-pointer items-center gap-2.5 rounded-full px-10 py-3.5 text-lg font-semibold text-white shadow-[0_12px_26px_rgba(124,77,161,0.22)] transition-transform duration-200 hover:-translate-y-0.5 hover:scale-[1.03] active:translate-y-0 whitespace-nowrap"
                style={{ backgroundColor: accent }}
              >
                Open Your Surprise
                <ArrowRight className="h-5 w-5" />
              </button>
            </div>
          )}

          {/* STEP 1: PLAYFUL "ARE YOU EXCITED?" QUESTION */}
          {step === 1 && (
            <div className="relative flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-4">
              <div
                className="animate-sticker-bob pointer-events-none hidden lg:block lg:absolute lg:top-0 lg:-left-14 lg:h-40 lg:w-40"
                style={{ '--sticker-rot': '-4deg' } as CSSProperties}
              >
                <MemeCard sticker={flowersMeme} className="h-full w-full" />
              </div>
              <div
                className="animate-sticker-bob pointer-events-none hidden lg:block lg:absolute lg:bottom-0 lg:-right-14 lg:h-36 lg:w-36"
                style={{ '--sticker-rot': '5deg', animationDelay: '-1.4s' } as CSSProperties}
              >
                <MemeCard sticker={shakaMeme} className="h-full w-full" />
              </div>

              <h2
                className={`text-balance text-center font-display font-bold tracking-wide text-[var(--bw-ink)] ${
                  displayIsTallHandwritten
                    ? 'text-[clamp(2.9rem,6vw,4.7rem)] leading-[1.02]'
                    : 'text-[clamp(2rem,4vw,3.3rem)] leading-[1.14]'
                }`}
              >
                Are you excited for your surprise? 👀
              </h2>

              <div className="mt-10 flex w-full max-w-xl flex-col items-center gap-6">
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8">
                  {EXCITED_CHOICES.slice(0, 2).map((choice) => {
                    const active = selectedExcited?.id === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleSelectExcited(choice)}
                        className={`min-h-[54px] cursor-pointer rounded-full px-7 py-3 text-lg font-semibold text-white shadow-[0_8px_18px_rgba(90,40,70,0.16)] transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap ${
                          active ? 'ring-4 ring-white/90 scale-[1.03]' : ''
                        }`}
                        style={{ backgroundColor: accent }}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>

                {EXCITED_CHOICES[2] && (
                  <button
                    type="button"
                    onClick={() => handleSelectExcited(EXCITED_CHOICES[2])}
                    className={`min-h-[54px] cursor-pointer rounded-full px-9 py-3 text-lg font-semibold text-white shadow-[0_8px_18px_rgba(90,40,70,0.16)] transition-all duration-150 hover:-rotate-2 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap ${
                      selectedExcited?.id === EXCITED_CHOICES[2].id
                        ? 'ring-4 ring-white/90 scale-[1.03]'
                        : ''
                    }`}
                    style={{ backgroundColor: pink }}
                  >
                    {EXCITED_CHOICES[2].label}
                  </button>
                )}
              </div>

              <div className="mt-8 flex min-h-[120px] w-full max-w-lg flex-col items-center justify-center text-center">
                {selectedExcited && (
                  <div
                    key={`${selectedExcited.id}-${excitedTick}`}
                    className="animate-sticker-pop flex flex-col items-center gap-3 sm:flex-row sm:gap-5 sm:text-left"
                  >
                    <div className="h-20 w-20 shrink-0">
                      <MemeCard sticker={activeExcitedMeme} className="h-full w-full" />
                    </div>
                    <div className="flex flex-col items-center sm:items-start">
                      <p className="text-lg font-semibold text-[var(--bw-ink)]">
                        {selectedExcited.responseTitle}
                      </p>
                      <p className="text-sm text-[var(--bw-ink-muted)]">
                        {selectedExcited.responseText}
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep(2)}
                        className="mt-3 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border-2 bg-white px-6 py-1.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 whitespace-nowrap"
                        style={{ borderColor: accent, color: accent }}
                      >
                        {selectedExcited.id === 'excited_no'
                          ? "Fine, I'm excited"
                          : 'Next Question'}
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 2: FUNNY QUESTION */}
          {step === 2 && (
            <div className="relative flex w-full max-w-4xl flex-1 flex-col items-center justify-center py-4">
              <div
                className="animate-sticker-bob pointer-events-none hidden lg:block lg:absolute lg:top-0 lg:-left-14 lg:h-40 lg:w-40"
                style={{ '--sticker-rot': '-5deg' } as CSSProperties}
              >
                <MemeCard sticker={coolMeme} className="h-full w-full" />
              </div>
              <div
                className="animate-sticker-bob pointer-events-none hidden lg:block lg:absolute lg:bottom-0 lg:-right-14 lg:h-40 lg:w-40"
                style={{ '--sticker-rot': '4deg', animationDelay: '-1.5s' } as CSSProperties}
              >
                <MemeCard sticker={flowersMeme} className="h-full w-full" />
              </div>

              <h2
                className={`text-balance text-center font-display font-bold tracking-wide text-[var(--bw-ink)] ${
                  displayIsTallHandwritten
                    ? 'text-[clamp(2.9rem,6vw,4.7rem)] leading-[1.02]'
                    : 'text-[clamp(2rem,4vw,3.3rem)] leading-[1.14]'
                }`}
              >
                Who&apos;s the coolest person today? 🤨
              </h2>

              <div className="mt-10 flex w-full max-w-xl flex-col items-center gap-6">
                <div className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-8">
                  {QUIZ_CHOICES.slice(0, 2).map((choice) => {
                    const active = selectedChoice?.id === choice.id;
                    return (
                      <button
                        key={choice.id}
                        type="button"
                        onClick={() => handleSelectQuiz(choice)}
                        className={`min-h-[54px] cursor-pointer rounded-full px-7 py-3 text-lg font-semibold text-white shadow-[0_8px_18px_rgba(90,40,70,0.16)] transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap ${
                          active ? 'ring-4 ring-white/90 scale-[1.03]' : ''
                        }`}
                        style={{ backgroundColor: accent }}
                      >
                        {choice.label}
                      </button>
                    );
                  })}
                </div>

                {QUIZ_CHOICES[2] && (
                  <button
                    type="button"
                    onClick={() => handleSelectQuiz(QUIZ_CHOICES[2])}
                    className={`min-h-[54px] cursor-pointer rounded-full px-9 py-3 text-lg font-semibold text-white shadow-[0_8px_18px_rgba(90,40,70,0.16)] transition-all duration-150 hover:-translate-y-0.5 hover:scale-[1.03] active:scale-[0.98] whitespace-nowrap ${
                      selectedChoice?.id === QUIZ_CHOICES[2].id
                        ? 'ring-4 ring-white/90 scale-[1.03]'
                        : ''
                    }`}
                    style={{ backgroundColor: accent }}
                  >
                    {QUIZ_CHOICES[2].label}
                  </button>
                )}
              </div>

              <div className="mt-8 flex min-h-[120px] w-full max-w-lg flex-col items-center justify-center text-center">
                {selectedChoice && (
                  <div
                    key={`${selectedChoice.id}-${choiceTick}`}
                    className="animate-sticker-pop flex flex-col items-center gap-3 sm:flex-row sm:gap-5 sm:text-left"
                  >
                    <div className="h-20 w-20 shrink-0">
                      <MemeCard sticker={activeQuizMeme} className="h-full w-full" />
                    </div>
                    <div className="flex flex-col items-center sm:items-start">
                      <p className="text-lg font-semibold text-[var(--bw-ink)]">
                        {selectedChoice.responseTitle}
                      </p>
                      <p className="text-sm text-[var(--bw-ink-muted)]">
                        {selectedChoice.responseText}
                      </p>
                      <button
                        type="button"
                        onClick={() => setStep(3)}
                        className="mt-3 inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full border-2 bg-white px-6 py-1.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 whitespace-nowrap"
                        style={{ borderColor: accent, color: accent }}
                      >
                        Open Your Gift
                        <ArrowRight className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* STEP 3: GIFT BOX -> CATWOMAN MASK ON TOP + HAPPY BIRTHDAY + NOTE */}
          {step === 3 && (
            <div className="relative flex w-full max-w-5xl flex-1 flex-col items-center justify-center py-2">
              {giftStage !== 'opened' ? (
                <div className="relative flex w-full flex-col items-center text-center">
                  <div
                    className="animate-sticker-bob pointer-events-none hidden md:block md:absolute md:bottom-0 md:right-8 md:h-40 md:w-40"
                    style={{ '--sticker-rot': '5deg' } as CSSProperties}
                  >
                    <MemeCard sticker={flowersMeme} className="h-full w-full" />
                  </div>

                  <h2
                    className={`text-balance font-display font-bold text-[var(--bw-ink)] ${
                      displayIsTallHandwritten
                        ? 'text-[clamp(3rem,6vw,4.8rem)] leading-[1]'
                        : 'text-[clamp(2.1rem,4vw,3.4rem)] leading-[1.12]'
                    }`}
                  >
                    Tap Your Gift
                  </h2>

                  <button
                    type="button"
                    onClick={handleOpenGift}
                    aria-label="Open gift box"
                    className={`mt-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-8 focus-visible:outline-[var(--bw-accent)] ${
                      giftStage === 'opening' ? 'animate-gift-shake' : 'animate-gift-idle'
                    }`}
                  >
                    <svg viewBox="0 0 220 220" className="h-48 w-48 sm:h-56 sm:w-56" fill="none">
                      <rect
                        x="34"
                        y="96"
                        width="152"
                        height="104"
                        rx="16"
                        fill="url(#boxG)"
                        stroke="rgba(255,255,255,0.85)"
                        strokeWidth="2.5"
                      />
                      <rect x="96" y="96" width="28" height="104" fill={accent} />
                      <g className={giftStage === 'opening' ? 'animate-lid-pop' : ''}>
                        <rect
                          x="24"
                          y="66"
                          width="172"
                          height="38"
                          rx="12"
                          fill="url(#lidG)"
                          stroke="rgba(255,255,255,0.9)"
                          strokeWidth="2.5"
                        />
                        <rect x="96" y="66" width="28" height="38" fill={accent} />
                        <path
                          d="M110 66 C82 28, 42 42, 62 66 C74 74, 96 70, 110 66 Z"
                          fill={pink}
                          stroke="#fff5fa"
                          strokeWidth="2"
                        />
                        <path
                          d="M110 66 C138 28, 178 42, 158 66 C146 74, 124 70, 110 66 Z"
                          fill={accent}
                          stroke="#fff5fa"
                          strokeWidth="2"
                        />
                        <circle cx="110" cy="64" r="10" fill="#fff0f6" stroke="#fff" strokeWidth="2" />
                      </g>
                      <defs>
                        <linearGradient id="boxG" x1="34" y1="96" x2="186" y2="200" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#f9e2f0" />
                          <stop offset="1" stopColor="#e3cdf2" />
                        </linearGradient>
                        <linearGradient id="lidG" x1="24" y1="66" x2="196" y2="104" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#fceaf4" />
                          <stop offset="1" stopColor="#d9bdf0" />
                        </linearGradient>
                      </defs>
                    </svg>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenGift}
                    className="mt-6 inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-full px-9 py-3 text-lg font-semibold text-white shadow-[0_12px_24px_rgba(124,77,161,0.22)] transition-transform hover:-translate-y-0.5 hover:scale-[1.03] whitespace-nowrap"
                    style={{ backgroundColor: accent }}
                  >
                    <Gift className="h-5 w-5" />
                    Tap to Unwrap
                  </button>
                </div>
              ) : (
                <div className="animate-reveal-pop flex w-full flex-col items-center gap-5">
                  <div className="flex flex-col items-center text-center">
                    <button
                      type="button"
                      onClick={() => {
                        fireConfetti(60);
                        setFireworksKey((k) => k + 1);
                      }}
                      title="Happy Birthday, Catwoman!"
                      aria-label="Catwoman mask celebration"
                      className="group mb-1 flex h-16 w-16 cursor-pointer items-center justify-center transition-transform duration-200 hover:scale-110 hover:rotate-6 active:scale-95 sm:h-20 sm:w-20"
                    >
                      <img
                        src={MEME_CATWOMAN_MASK}
                        alt="Catwoman mask"
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="h-full w-full object-contain mix-blend-multiply"
                      />
                    </button>

                    <h2
                      className={`text-balance font-display font-bold text-[var(--bw-ink)] ${
                        displayIsTallHandwritten
                          ? 'text-[clamp(3rem,6vw,4.9rem)] leading-[0.95]'
                          : 'text-[clamp(2.2rem,4.2vw,3.5rem)] leading-[1.08]'
                      }`}
                    >
                      {config.revealHeadline}
                    </h2>
                    <p className="mt-1 text-sm font-medium text-[var(--bw-ink-muted)] sm:text-base">
                      {config.birthdayGirlName.trim()
                        ? `Dear ${config.birthdayGirlName.trim()} — stay legendary, Catwoman`
                        : 'Stay legendary, Catwoman'}
                    </p>
                  </div>

                  <div className="grid w-full grid-cols-1 items-center gap-7 md:grid-cols-12 md:gap-10">
                    <div className="flex flex-col items-center md:col-span-5">
                      {config.cakeImage ? (
                        <BirthdayCakeStage
                          cakeImage={config.cakeImage}
                          birthdayGirlName={config.birthdayGirlName.trim()}
                          accentColor={accent}
                          pinkColor={pink}
                          onWishMade={() => setFireworksKey((k) => k + 1)}
                        />
                      ) : (
                        <div className="relative mx-auto flex w-full max-w-[300px] items-end justify-center pb-3 pr-10 sm:max-w-[320px] sm:pr-12">
                          <div className="relative z-10 w-[205px] -rotate-2 rounded-3xl border-[6px] border-white bg-white p-2 pb-3.5 shadow-[0_18px_40px_rgba(80,35,62,0.16)] transition-transform duration-300 hover:rotate-0 sm:w-[225px]">
                            <div className="aspect-[3/4] w-full overflow-hidden rounded-2xl bg-[#f7f2f8]">
                              <img
                                src={BIRTHDAY_GIRL_PHOTO}
                                alt={config.birthdayGirlName.trim() || 'Birthday girl'}
                                referrerPolicy="no-referrer"
                                draggable={false}
                                className="h-full w-full object-cover object-top"
                              />
                            </div>
                            <p className="mt-2.5 text-center text-xs font-semibold text-[var(--bw-ink-muted)]">
                              Happy Birthday, Catwoman
                            </p>
                          </div>

                          <div className="absolute right-0 bottom-0 z-20 w-[108px] rotate-6 rounded-2xl border-[5px] border-white bg-white p-1.5 pb-2 shadow-[0_14px_30px_rgba(80,35,62,0.18)] transition-transform duration-300 hover:rotate-0 hover:scale-105 sm:w-[120px]">
                            <div className="aspect-[3/4] w-full overflow-hidden rounded-xl bg-[#f7f2f8]">
                              <img
                                src={batmanMeme.src}
                                alt="Catwoman kitten meme with pink bow"
                                referrerPolicy="no-referrer"
                                draggable={false}
                                className="h-full w-full object-cover object-top"
                              />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    <article className="rounded-3xl border border-[var(--bw-border)] bg-white/85 p-6 shadow-[0_14px_34px_rgba(80,35,62,0.08)] sm:p-8 md:col-span-7">
                      {config.profilePhoto && !profileImgFailed && (
                        <div className="mb-4 flex items-center gap-3.5">
                          <img
                            src={config.profilePhoto}
                            alt={config.birthdayGirlName || 'Birthday portrait'}
                            referrerPolicy="no-referrer"
                            onError={() => setProfileImgFailed(true)}
                            className="h-14 w-14 rounded-full border-2 border-white object-cover shadow-sm"
                          />
                          <div>
                            <p className="text-sm font-semibold text-[var(--bw-ink)]">
                              {config.birthdayGirlName.trim() || 'Birthday Girl'}
                            </p>
                            <p className="text-xs text-[var(--bw-ink-muted)]">{config.letterDate}</p>
                          </div>
                        </div>
                      )}

                      <div className="space-y-3.5 text-[14.5px] leading-[1.72] text-[var(--bw-ink)] sm:text-[15.5px]">
                        {letterParagraphs.map((para, idx) => (
                          <p key={idx} className="whitespace-pre-line">
                            {para}
                          </p>
                        ))}
                      </div>

                      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--bw-border)] pt-4">
                        <span className="flex items-center gap-2 text-sm font-semibold text-[var(--bw-ink)]">
                          <Heart className="h-4 w-4 fill-current" style={{ color: pink }} />
                          {config.senderName.trim() || 'A friend'}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setFireworksKey((k) => k + 1);
                            fireConfetti(75);
                            setBalloonBurstKey((k) => k + 1);
                          }}
                          className="cursor-pointer rounded-full border border-[var(--bw-border)] bg-white px-5 py-1.5 text-xs font-semibold text-[var(--bw-ink)] hover:bg-[var(--bw-surface-soft)] whitespace-nowrap"
                        >
                          Confetti
                        </button>
                      </div>
                    </article>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Non-skippable bottom progress bar */}
        <div className="relative z-30 flex items-center justify-between px-5 pb-4 pt-2 sm:px-8 sm:pb-5">
          {step > 0 ? (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              aria-label="Go back"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[var(--bw-border)] bg-white/75 text-[var(--bw-ink)] transition-colors hover:bg-white"
            >
              <ArrowLeft className="h-4 w-4" />
            </button>
          ) : (
            <span className="h-9 w-9" aria-hidden="true" />
          )}

          <div className="flex items-center gap-2" aria-label={`Step ${step + 1} of ${TOTAL_STEPS}`}>
            {[0, 1, 2, 3].map((idx) => (
              <span
                key={idx}
                className={`h-2 rounded-full transition-all duration-300 ${
                  step === idx ? 'w-6 opacity-100' : step > idx ? 'w-2 opacity-60' : 'w-2 opacity-25'
                }`}
                style={{ backgroundColor: accent }}
              />
            ))}
          </div>

          <span className="h-9 w-9" aria-hidden="true" />
        </div>
      </main>
    </div>
  );
}
