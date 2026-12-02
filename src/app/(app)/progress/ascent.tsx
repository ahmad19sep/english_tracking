import { Flag } from "lucide-react";
import { levelProgress } from "@/lib/domain/scale";
import { cn, formatScore } from "@/lib/utils";

/** The climb, drawn in a 1000 x 300 box. Each camp is the first score of a level. */
const W = 1000;
const H = 300;
const LEDGE = 34;
const CAMPS = [
  { level: "B2", score: 5, x: 60, y: 262 },
  { level: "B2+", score: 6, x: 280, y: 222 },
  { level: "C1", score: 7, x: 500, y: 176 },
  { level: "C1+", score: 8, x: 720, y: 124 },
  { level: "C2", score: 9, x: 940, y: 66 },
] as const;

type Pt = readonly [number, number];
// A stepped ridge: a short ledge at every camp, a slope between them.
const RIDGE: Pt[] = [[0, 278], ...CAMPS.flatMap((c) => [[c.x - LEDGE, c.y] as const, [c.x + LEDGE, c.y] as const]), [W, 86]];

function yAt(x: number): number {
  for (let i = 1; i < RIDGE.length; i++) {
    const [x0, y0] = RIDGE[i - 1];
    const [x1, y1] = RIDGE[i];
    if (x <= x1) return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
  }
  return RIDGE[RIDGE.length - 1][1];
}

const line = (pts: Pt[]) => pts.map(([x, y], i) => `${i ? "L" : "M"}${x} ${Math.round(y * 10) / 10}`).join(" ");
const area = (pts: Pt[]) => `${line(pts)} L${pts[pts.length - 1][0]} ${H} L${pts[0][0]} ${H} Z`;

/**
 * The journey B2 → C2 as a ridge with five camps. The flame line is the part already climbed;
 * the marker sits at the learner's evidence score.
 */
export function Ascent({ score, className }: { score: number | null; className?: string }) {
  const progress = levelProgress(score);
  const x = CAMPS[0].x + progress * (CAMPS[CAMPS.length - 1].x - CAMPS[0].x);
  const y = yAt(x);
  const climbed: Pt[] = [...RIDGE.filter(([px]) => px < x), [x, y]];
  const has = score != null;
  const pct = (n: number, of: number) => `${(n / of) * 100}%`;

  return (
    <div className={cn("min-w-0", className)} role="img" aria-label={`Position between B2 and C2: ${Math.round(progress * 100)}%`}>
      <style>{`@keyframes ascent-reveal{from{clip-path:inset(-12px 100% -12px -12px)}to{clip-path:inset(-12px)}}`}</style>
      <div className="relative h-44 sm:h-52">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <defs>
            <linearGradient id="ascent-rock" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--hero-foreground)" stopOpacity="0.13" />
              <stop offset="100%" stopColor="var(--hero-foreground)" stopOpacity="0" />
            </linearGradient>
            <linearGradient id="ascent-climbed" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--flame)" stopOpacity="0.42" />
              <stop offset="100%" stopColor="var(--flame)" stopOpacity="0" />
            </linearGradient>
          </defs>
          {/* A far range, for depth. */}
          <path
            d={`M0 ${H} L0 236 L90 204 L170 226 L270 160 L350 192 L450 116 L540 166 L620 84 L710 138 L800 52 L880 104 L${W} 30 L${W} ${H} Z`}
            fill="var(--hero-foreground)"
            opacity="0.045"
          />
          <path d={area(RIDGE)} fill="url(#ascent-rock)" />
          {CAMPS.map((c) => (
            <line key={c.level} x1={c.x} x2={c.x} y1={c.y} y2={H} stroke="var(--hero-foreground)" strokeOpacity="0.14" strokeDasharray="2 5" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={line(RIDGE)} fill="none" stroke="var(--hero-foreground)" strokeOpacity="0.38" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {/* The part already climbed, revealed from the left. */}
        {has && (
          <svg
            viewBox={`0 0 ${W} ${H}`}
            preserveAspectRatio="none"
            className="absolute inset-0 size-full overflow-visible"
            style={{ animation: "ascent-reveal 1.1s cubic-bezier(0.22, 1, 0.36, 1) both" }}
            aria-hidden
          >
            <path d={area(climbed)} fill="url(#ascent-climbed)" />
            <path d={line(climbed)} fill="none" stroke="var(--flame)" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          </svg>
        )}

        {/* Camps */}
        {CAMPS.map((c) => {
          const reached = has && score >= c.score;
          if (has && Math.abs(c.x - x) < 26) return null; // the marker stands on this camp
          return (
            <span
              key={c.level}
              aria-hidden
              className={cn(
                "absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full",
                reached ? "bg-flame ring-[3px] ring-hero" : "border-[1.5px] border-hero-muted bg-hero",
              )}
              style={{ left: pct(c.x, W), top: pct(c.y, H) }}
            />
          );
        })}

        {/* The summit flag */}
        {progress < 0.9 && (
          <Flag
            aria-hidden
            className="absolute size-4 -translate-x-[3px] text-flame"
            fill="currentColor"
            style={{ left: pct(CAMPS[4].x, W), top: `calc(${pct(CAMPS[4].y, H)} - 24px)` }}
          />
        )}

        {/* The learner */}
        {has && (
          <>
            <span aria-hidden className="rise absolute -translate-x-1/2 -translate-y-1/2" style={{ left: pct(x, W), top: pct(y, H), animationDelay: "0.5s" }}>
              <span className="absolute -inset-2 animate-ping rounded-full bg-flame/40 [animation-duration:2.4s]" />
              <span className="relative block size-4 rounded-full border-[3px] border-hero-foreground bg-flame shadow-[0_0_0_4px_color-mix(in_oklch,var(--flame)_30%,transparent)]" />
            </span>
            <span
              aria-hidden
              className="rise absolute -translate-x-1/2 rounded-full bg-hero-foreground px-2.5 py-1 text-[11px] leading-none font-semibold whitespace-nowrap text-on-color shadow-float"
              style={{ left: `clamp(2.4rem, ${pct(x, W)}, calc(100% - 2.4rem))`, top: `calc(${pct(y, H)} - 40px)`, animationDelay: "0.5s" }}
            >
              You · <span className="tabular-nums">{formatScore(score)}</span>
            </span>
          </>
        )}
      </div>

      {/* Level names under their camps */}
      <div className="relative mt-2 h-9" aria-hidden>
        {CAMPS.map((c, i) => {
          const here = has && score >= c.score && (i === CAMPS.length - 1 || score < CAMPS[i + 1].score);
          const reached = has && score >= c.score;
          return (
            <span key={c.level} className="absolute top-0 -translate-x-1/2 text-center" style={{ left: pct(c.x, W) }}>
              <span className={cn("block text-[13px] leading-tight font-semibold", here ? "text-flame" : reached ? "text-hero-foreground" : "text-hero-muted")}>{c.level}</span>
              <span className="mt-0.5 block text-[10px] leading-none text-hero-muted tabular-nums">{c.score.toFixed(1)}</span>
            </span>
          );
        })}
      </div>
    </div>
  );
}
