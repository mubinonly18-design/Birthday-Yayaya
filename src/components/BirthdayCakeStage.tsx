import { useEffect, useState } from 'react';
import confetti from 'canvas-confetti';
import { RotateCcw, Sparkles, Wind } from 'lucide-react';

interface BirthdayCakeStageProps {
  cakeImage: string;
  birthdayGirlName: string;
  accentColor: string;
  pinkColor: string;
  onWishMade?: () => void;
}

const CANDLE_POSITIONS = [
  { left: '34%', height: 34, color: '#f3a4c7', stripe: '#fff0f6' },
  { left: '42%', height: 42, color: '#c89ef2', stripe: '#f7f0ff' },
  { left: '50%', height: 46, color: '#f8d284', stripe: '#fff9e6' },
  { left: '58%', height: 42, color: '#f3a4c7', stripe: '#fff0f6' },
  { left: '66%', height: 34, color: '#c89ef2', stripe: '#f7f0ff' },
];

/**
 * Compact interactive birthday cake with 5 flickering candles designed
 * to sit gracefully inside a single landscape card slide without scrolling.
 */
export function BirthdayCakeStage({
  cakeImage,
  birthdayGirlName,
  accentColor,
  pinkColor,
  onWishMade,
}: BirthdayCakeStageProps) {
  const [litCandles, setLitCandles] = useState<boolean[]>([true, true, true, true, true]);
  const [smokePuffs, setSmokePuffs] = useState<boolean[]>([false, false, false, false, false]);
  const [wishGranted, setWishGranted] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [cakeImage]);

  const allOut = litCandles.every((isLit) => !isLit);

  const celebrateWish = () => {
    setWishGranted(true);
    onWishMade?.();
    confetti({
      particleCount: 70,
      spread: 68,
      origin: { y: 0.58 },
      colors: [accentColor, pinkColor, '#ffe292', '#e8c4ff', '#ffffff'],
    });
  };

  const toggleCandle = (index: number) => {
    setLitCandles((prev) => {
      const next = [...prev];
      const wasLit = next[index];
      next[index] = !wasLit;

      if (wasLit) {
        setSmokePuffs((s) => {
          const ns = [...s];
          ns[index] = true;
          return ns;
        });
        window.setTimeout(() => {
          setSmokePuffs((s) => {
            const ns = [...s];
            ns[index] = false;
            return ns;
          });
        }, 1400);
      }

      if (next.every((c) => !c)) {
        celebrateWish();
      } else {
        setWishGranted(false);
      }
      return next;
    });
  };

  const blowAllOut = () => {
    if (allOut) {
      setLitCandles([true, true, true, true, true]);
      setWishGranted(false);
      return;
    }
    setSmokePuffs(litCandles.map(Boolean));
    setLitCandles([false, false, false, false, false]);
    celebrateWish();
    window.setTimeout(() => setSmokePuffs([false, false, false, false, false]), 1500);
  };

  return (
    <div className="flex flex-col items-center">
      <div className="relative mx-auto w-[230px] sm:w-[270px] md:w-[295px]">
        {/* Candles perched above the floral cake */}
        <div className="relative z-20 mx-auto -mb-7 flex h-16 w-full items-end justify-center">
          {CANDLE_POSITIONS.map((candle, idx) => {
            const isLit = litCandles[idx];
            const showSmoke = smokePuffs[idx];
            return (
              <button
                key={idx}
                type="button"
                onClick={() => toggleCandle(idx)}
                title={isLit ? 'Tap to blow out' : 'Tap to relight'}
                aria-label={isLit ? `Blow out candle ${idx + 1}` : `Relight candle ${idx + 1}`}
                className="group absolute bottom-0 -translate-x-1/2 cursor-pointer rounded-md p-1.5 focus-visible:outline-2 focus-visible:outline-[var(--bw-accent)]"
                style={{ left: candle.left }}
              >
                {showSmoke && (
                  <span
                    className="animate-smoke pointer-events-none absolute -top-3 left-1/2 h-3 w-3 rounded-full bg-purple-200/80 blur-[2px]"
                    aria-hidden="true"
                  />
                )}
                {isLit && (
                  <span
                    className="animate-flame pointer-events-none absolute -top-4 left-1/2 flex h-6 w-4 items-center justify-center"
                    aria-hidden="true"
                  >
                    <span
                      className="absolute inset-0 rounded-full blur-[5px] opacity-80"
                      style={{ backgroundColor: '#ffcf66' }}
                    />
                    <span
                      className="relative block h-4 w-2.5 rounded-[50%_50%_45%_45%/65%_65%_35%_35%]"
                      style={{
                        background:
                          'linear-gradient(180deg, #fffde6 0%, #ffd45c 45%, #ff884d 100%)',
                      }}
                    />
                  </span>
                )}
                <span className="mx-auto block h-1.5 w-[2px] rounded-full bg-[#4a2b3e]" />
                <span
                  className="block w-3 rounded-t-sm rounded-b-[2px] shadow-sm transition-transform duration-150 group-hover:scale-105"
                  style={{
                    height: `${candle.height}px`,
                    background: `repeating-linear-gradient(-35deg, ${candle.color}, ${candle.color} 5px, ${candle.stripe} 5px, ${candle.stripe} 9px)`,
                    border: '1px solid rgba(255,255,255,0.6)',
                  }}
                />
              </button>
            );
          })}
        </div>

        <div className="relative z-10 overflow-hidden rounded-[2rem] border-4 border-white bg-white shadow-[0_18px_40px_rgba(92,50,122,0.14)]">
          {imgFailed || !cakeImage ? (
            <div className="flex aspect-square w-full flex-col items-center justify-center bg-[#f6ebf4] p-6 text-center">
              <Sparkles className="mb-2 h-8 w-8 text-[var(--bw-accent)]" />
              <p className="text-sm font-medium text-[var(--bw-ink)]">Birthday Cake</p>
            </div>
          ) : (
            <img
              src={cakeImage}
              alt="Floral pastel birthday cake"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="aspect-square w-full object-cover"
            />
          )}
        </div>
      </div>

      <div className="mt-4 flex flex-col items-center gap-2 text-center">
        <button
          type="button"
          onClick={blowAllOut}
          className="inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-sm font-semibold text-white shadow-sm transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0 whitespace-nowrap"
          style={{ backgroundColor: accentColor }}
        >
          {allOut ? (
            <>
              <RotateCcw className="h-4 w-4" />
              Relight Candles
            </>
          ) : (
            <>
              <Wind className="h-4 w-4" />
              Blow Out Candles
            </>
          )}
        </button>

        {wishGranted && (
          <p className="text-xs font-medium text-[var(--bw-ink)]">
            Wish made{birthdayGirlName ? `, ${birthdayGirlName}` : ''}! May it all come true ✨
          </p>
        )}
      </div>
    </div>
  );
}
