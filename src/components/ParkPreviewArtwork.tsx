import React, { useEffect, useRef, useState } from 'react';

export const LandingSnowCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = reducedQuery.matches;
    const onReduced = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    reducedQuery.addEventListener('change', onReduced);

    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const stars = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random() * 0.62,
      r: 0.7 + Math.random() * 1.4,
      phase: Math.random() * Math.PI * 2,
      baseAlpha: 0.25 + Math.random() * 0.5,
    }));

    const flakes = Array.from({ length: 84 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.85 + Math.random() * 2.15,
      speedY: 16 + Math.random() * 24,
      drift: (Math.random() - 0.5) * 14,
      phase: Math.random() * Math.PI * 2,
      alpha: 0.24 + Math.random() * 0.52,
    }));

    const onResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    let last = performance.now();

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      ctx.clearRect(0, 0, width, height);

      // Subtle twinkling night sky stars
      for (const s of stars) {
        const twinkle = reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(now * 0.0014 + s.phase);
        ctx.beginPath();
        ctx.arc(s.x * width, s.y * height, s.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${s.baseAlpha * twinkle})`;
        ctx.fill();
      }

      // Gentle falling snow particles
      const speedScale = reducedMotion ? 0.15 : 1;
      for (const f of flakes) {
        f.y += f.speedY * speedScale * dt;
        f.x += (f.drift + Math.sin(now * 0.001 + f.phase) * 8) * speedScale * dt;

        if (f.y > height + 6) {
          f.y = -6;
          f.x = Math.random() * width;
        }
        if (f.x > width + 6) f.x = -6;
        if (f.x < -6) f.x = width + 6;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(224, 242, 254, ${f.alpha})`;
        ctx.fill();
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      reducedQuery.removeEventListener('change', onReduced);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
      {/* Nocturnal Midnight Sky & Aurora Gradient */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_14%,rgba(251,191,36,0.14),transparent_42%),radial-gradient(circle_at_84%_18%,rgba(125,211,252,0.14),transparent_44%),radial-gradient(circle_at_50%_88%,rgba(52,211,153,0.11),transparent_48%)]" />

      {/* Subtle Full-Bleed Pine Ridge & Centerpiece Park Horizon Silhouette */}
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[34vh] w-full opacity-35"
      >
        <defs>
          <linearGradient id="bgRidge" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#0e223d" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#050814" stopOpacity="1" />
          </linearGradient>
        </defs>
        <path
          d="M0 240 L75 190 L135 225 L210 170 L280 218 L360 175 L445 220 L535 168 L620 215 L720 138 L820 215 L910 172 L995 218 L1085 166 L1165 214 L1255 174 L1340 216 L1440 182 L1440 320 L0 320 Z"
          fill="url(#bgRidge)"
        />
        <circle cx="720" cy="142" r="46" fill="#fbbf24" opacity="0.16" />
      </svg>

      {/* Animated Snowfall & Stars Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
};

export const ParkPreviewArtwork: React.FC = () => {
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, sx: 0, sy: 0 });
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reducedMotion || e.pointerType === 'touch') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (e.clientX - rect.left) / rect.width - 0.5;
    const ny = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rx: -ny * 4.5,
      ry: nx * 5.5,
      sx: -nx * 10,
      sy: -ny * 8,
    });
  };

  const resetTilt = () => {
    setTilt({ rx: 0, ry: 0, sx: 0, sy: 0 });
  };

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
      className="rf-glass-panel relative flex h-full min-h-[270px] sm:min-h-[340px] flex-col overflow-hidden rounded-[26px] p-2 sm:p-2.5 transition-transform duration-300 ease-out"
      style={{
        transform: reducedMotion
          ? undefined
          : `perspective(1100px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
      }}
    >
      <div className="relative flex-1 overflow-hidden rounded-[18px] border border-white/10 bg-[#050814]">
        <svg
          viewBox="0 0 800 500"
          className="h-full w-full object-cover transition-transform duration-300 ease-out"
          style={{
            transform: reducedMotion
              ? undefined
              : `scale(1.03) translate3d(${tilt.sx}px, ${tilt.sy}px, 0)`,
          }}
          role="img"
          aria-label="Illustration of the Snowy Midnight Christmas Park featuring a giant illuminated Christmas tree, flying Santa sleigh, Ferris wheel, toy train, campfire, and floating wish sky lanterns"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <linearGradient id="pkSky" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#040814" />
              <stop offset="55%" stopColor="#091530" />
              <stop offset="100%" stopColor="#0d1e3e" />
            </linearGradient>
            <radialGradient id="pkAurora" cx="62%" cy="28%" r="50%">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.32" />
              <stop offset="52%" stopColor="#7dd3fc" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#060b16" stopOpacity="0" />
            </radialGradient>
            <radialGradient id="pkTreeGlow" cx="50%" cy="52%" r="46%">
              <stop offset="0%" stopColor="#fbbf24" stopOpacity="0.46" />
              <stop offset="55%" stopColor="#ff5a5f" stopOpacity="0.15" />
              <stop offset="100%" stopColor="#091530" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="pkSnow" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#dbeafe" />
              <stop offset="45%" stopColor="#93c5fd" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#1e3a5f" />
            </linearGradient>
            <linearGradient id="pkPond" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#1e3a8a" stopOpacity="0.85" />
              <stop offset="50%" stopColor="#38bdf8" stopOpacity="0.55" />
              <stop offset="100%" stopColor="#1e3a8a" stopOpacity="0.85" />
            </linearGradient>
          </defs>

          {/* Midnight Sky & Soft Aurora */}
          <rect width="800" height="500" fill="url(#pkSky)" />
          <rect width="800" height="360" fill="url(#pkAurora)" />

          {/* Twinkling Stars */}
          {[
            [84, 58, 1.5],
            [148, 92, 1.1],
            [214, 46, 1.8],
            [286, 78, 1.2],
            [358, 42, 1.6],
            [442, 68, 1.4],
            [520, 44, 1.7],
            [595, 86, 1.3],
            [668, 52, 1.9],
            [734, 96, 1.4],
            [116, 148, 1.2],
            [246, 134, 1.3],
            [628, 142, 1.5],
          ].map(([cx, cy, r], idx) => (
            <circle
              key={idx}
              cx={cx}
              cy={cy}
              r={r}
              fill="#e0f2fe"
              opacity={idx % 2 === 0 ? 0.9 : 0.55}
            />
          ))}

          {/* Crescent Moon */}
          <circle cx="672" cy="86" r="24" fill="#fef08a" opacity="0.92" />
          <circle cx="682" cy="80" r="21" fill="#071126" />

          {/* Distant Pine Ridge Silhouettes */}
          <path
            d="M0 328 L52 292 L96 318 L146 276 L194 314 L250 284 L310 318 L368 292 L430 320 L495 280 L554 315 L622 278 L684 312 L746 284 L800 314 L800 500 L0 500 Z"
            fill="#0b1f33"
          />

          {/* Christmas Ferris Wheel (Left Midground) */}
          <g transform="translate(152, 248)" opacity="0.92">
            <line x1="-34" y1="88" x2="0" y2="0" stroke="#7dd3fc" strokeWidth="3" opacity="0.55" />
            <line x1="34" y1="88" x2="0" y2="0" stroke="#7dd3fc" strokeWidth="3" opacity="0.55" />
            <circle cx="0" cy="0" r="64" fill="none" stroke="#fbbf24" strokeWidth="2.5" opacity="0.82" />
            <circle cx="0" cy="0" r="54" fill="none" stroke="#7dd3fc" strokeWidth="1.2" opacity="0.5" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const gx = Math.cos(rad) * 64;
              const gy = Math.sin(rad) * 64;
              return (
                <g key={deg}>
                  <line x1="0" y1="0" x2={gx} y2={gy} stroke="#93c5fd" strokeWidth="1.1" opacity="0.45" />
                  <circle
                    cx={gx}
                    cy={gy}
                    r="4.5"
                    fill={deg % 90 === 0 ? '#ff5a5f' : '#fbbf24'}
                  />
                </g>
              );
            })}
            <circle cx="0" cy="0" r="6" fill="#fef08a" />
          </g>

          {/* Flying Santa Sleigh & Stardust Trail */}
          <g transform="translate(505, 98)">
            <path
              d="M-150 28 Q-75 18 -12 8"
              fill="none"
              stroke="#fbbf24"
              strokeWidth="2"
              strokeDasharray="4 5"
              opacity="0.72"
            />
            <path d="M-8 12 Q8 16 26 8 L30 0 L-4 2 Z" fill="#ff5a5f" />
            <path d="M-10 15 L28 15" stroke="#fbbf24" strokeWidth="2.2" />
            <circle cx="10" cy="-2" r="4" fill="#fde68a" />
            <ellipse cx="46" cy="4" rx="5.5" ry="3.2" fill="#d97706" />
            <ellipse cx="64" cy="1" rx="5.5" ry="3.2" fill="#d97706" />
            <circle cx="71" cy="0" r="1.8" fill="#ff5a5f" />
          </g>

          {/* Floating Wish Sky Lanterns */}
          <g className="rf-lantern-float">
            {[
              [268, 128, 1],
              [556, 152, 0.85],
              [314, 178, 0.72],
            ].map(([lx, ly, sc], idx) => (
              <g key={idx} transform={`translate(${lx}, ${ly}) scale(${sc})`}>
                <circle cx="0" cy="0" r="18" fill="#fbbf24" opacity="0.2" />
                <path d="M-6 -8 L6 -8 L4 6 L-4 6 Z" fill="#f59e0b" />
                <circle cx="0" cy="2" r="2.2" fill="#fef9c3" />
              </g>
            ))}
          </g>

          {/* Snowy Park Ground & Promenade */}
          <path
            d="M0 335 Q240 314 400 322 Q580 315 800 336 L800 500 L0 500 Z"
            fill="url(#pkSnow)"
          />
          <path
            d="M340 500 L376 346 L424 346 L460 500 Z"
            fill="#1e293b"
            opacity="0.72"
          />

          {/* Frozen Pond & Wooden Bridge */}
          <ellipse cx="615" cy="412" rx="108" ry="30" fill="url(#pkPond)" />
          <path
            d="M548 408 Q615 376 682 408"
            fill="none"
            stroke="#92400e"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M554 398 Q615 366 676 398"
            fill="none"
            stroke="#fbbf24"
            strokeWidth="2"
            opacity="0.82"
          />

          {/* Centerpiece Christmas Tree Aura */}
          <circle cx="400" cy="240" r="154" fill="url(#pkTreeGlow)" />

          {/* Giant Centerpiece Christmas Tree */}
          <g transform="translate(400, 114)">
            <rect x="-12" y="216" width="24" height="32" fill="#451a03" rx="3" />
            <polygon points="0,0 -44,68 44,68" fill="#0f513d" />
            <polygon points="0,34 -64,116 64,116" fill="#0d4836" />
            <polygon points="0,78 -86,172 86,172" fill="#0a3d2e" />
            <polygon points="0,126 -108,224 108,224" fill="#083327" />

            <path d="M-34 60 Q0 74 34 60" fill="none" stroke="#fbbf24" strokeWidth="2.4" opacity="0.92" />
            <path d="M-54 108 Q0 126 54 108" fill="none" stroke="#fbbf24" strokeWidth="2.6" opacity="0.92" />
            <path d="M-74 160 Q0 182 74 160" fill="none" stroke="#fbbf24" strokeWidth="2.8" opacity="0.92" />
            <path d="M-94 210 Q0 232 94 210" fill="none" stroke="#fbbf24" strokeWidth="3" opacity="0.92" />

            {[
              [-14, 42, '#ff5a5f'],
              [18, 50, '#7dd3fc'],
              [-32, 92, '#fbbf24'],
              [6, 98, '#ff5a5f'],
              [36, 94, '#34d399'],
              [-48, 144, '#7dd3fc'],
              [-12, 152, '#fbbf24'],
              [28, 148, '#ff5a5f'],
              [56, 156, '#7dd3fc'],
              [-64, 198, '#ff5a5f'],
              [-22, 206, '#34d399'],
              [22, 204, '#fbbf24'],
              [64, 196, '#ff5a5f'],
            ].map(([ox, oy, col], i) => (
              <circle key={i} cx={Number(ox)} cy={Number(oy)} r="4.8" fill={String(col)} />
            ))}

            <circle cx="0" cy="-6" r="20" fill="#fbbf24" opacity="0.32" />
            <polygon
              points="0,-20 4.5,-8.5 17,-8.5 7,-1 10.5,11 0,4 -10.5,11 -7,-1 -17,-8.5 -4.5,-8.5"
              fill="#fef08a"
            />
          </g>

          {/* Campfire & Snowman */}
          <g transform="translate(204, 412)">
            <circle cx="0" cy="-4" r="26" fill="#f97316" opacity="0.24" />
            <path d="M-8 6 Q0 -18 8 6 Z" fill="#fb923c" />
            <path d="M-4 6 Q0 -10 4 6 Z" fill="#fef08a" />
            <rect x="-12" y="5" width="24" height="5" rx="2" fill="#451a03" />
          </g>

          <g transform="translate(132, 398)">
            <circle cx="0" cy="14" r="14" fill="#e2e8f0" />
            <circle cx="0" cy="-3" r="10" fill="#f1f5f9" />
            <circle cx="0" cy="-16" r="7" fill="#f8fafc" />
            <rect x="-8" y="-23" width="16" height="3" fill="#0f172a" />
            <rect x="-5" y="-31" width="10" height="8" fill="#0f172a" />
            <rect x="-8" y="-9" width="16" height="4" rx="1.5" fill="#ff5a5f" />
          </g>

          {/* Wrapped Golden Secret Box */}
          <g transform="translate(466, 392)">
            <rect x="-11" y="-10" width="22" height="18" rx="2" fill="#fbbf24" />
            <rect x="-2" y="-10" width="4" height="18" fill="#ff5a5f" />
            <rect x="-11" y="-3" width="22" height="4" fill="#ff5a5f" />
          </g>
        </svg>

        {/* Measured Contrast Scrim Caption */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#050814]/95 via-[#050814]/65 to-transparent px-4 sm:px-5 pt-10 pb-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-medium text-[#f8fafc]">
              Centerpiece Tree Plaza &amp; South Promenade
            </span>
            <span className="font-mono-num text-[#fbbf24]">
              Interactive 3D POV · Real-Time WebGL
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
