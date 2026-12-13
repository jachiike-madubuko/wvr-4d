"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { formatClock } from "../inventory";
import type { BiomeId, BlockActivityProps, StoryFrame } from "../types";

const DEFAULT_STORY_FRAMES: readonly StoryFrame[] = [
  { atSec: 0, caption: "Take a look at today's world before launching your first stop." },
  { atSec: 20, caption: "Every stop along the guided trail unlocks the next challenge." },
  { atSec: 40, caption: "Finish the story hook to step onto the trail." },
];

function drawStoryReelFrame(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  biome: BiomeId,
  sceneIdx: number,
  phase: number,
  playing: boolean,
): void {
  ctx.clearRect(0, 0, w, h);

  if (biome === "space") {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#050918");
    grad.addColorStop(0.65, "#111f3f");
    grad.addColorStop(1, "#1d2c4f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Deterministic stars
    for (let i = 0; i < 34; i += 1) {
      const sx = ((i * 73 + 29) % 100) * 0.01 * w;
      const sy = ((i * 41 + 17) % 62) * 0.01 * h;
      const twinkle = 0.45 + 0.55 * Math.sin(phase * 2.2 + i);
      ctx.fillStyle = `rgba(241, 245, 249, ${twinkle.toFixed(2)})`;
      ctx.beginPath();
      ctx.arc(sx, sy, i % 5 === 0 ? 2 : 1.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Horizon lunar ridge
    ctx.fillStyle = "#1c2a44";
    ctx.beginPath();
    ctx.moveTo(0, h);
    ctx.quadraticCurveTo(w * 0.25, h * 0.7, w * 0.52, h * 0.78);
    ctx.quadraticCurveTo(w * 0.78, h * 0.85, w, h * 0.68);
    ctx.lineTo(w, h);
    ctx.closePath();
    ctx.fill();

    // Glowing sunrise planet / Earth arc
    const px = w * (0.2 + sceneIdx * 0.14);
    const py = h * 0.32 + Math.sin(phase) * 4;
    const pGrad = ctx.createRadialGradient(px - 10, py - 10, 6, px, py, 34);
    pGrad.addColorStop(0, "#7dd3fc");
    pGrad.addColorStop(0.65, "#2563eb");
    pGrad.addColorStop(1, "#1e3a8a");
    ctx.fillStyle = pGrad;
    ctx.beginPath();
    ctx.arc(px, py, 30, 0, Math.PI * 2);
    ctx.fill();

    // Orbiting Station Luna solar panels
    const sx = w * 0.64 + Math.cos(phase * 0.7) * 14;
    const sy = h * 0.4 + Math.sin(phase * 1.1) * 7;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(Math.sin(phase * 0.5) * 0.08);
    // Solar wings
    ctx.fillStyle = sceneIdx === 1 ? "#fbbf24" : "#38bdf8";
    ctx.fillRect(-68, -10, 48, 20);
    ctx.fillRect(20, -10, 48, 20);
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2;
    ctx.strokeRect(-68, -10, 48, 20);
    ctx.strokeRect(20, -10, 48, 20);
    // Equal partition grid lines on panels
    ctx.beginPath();
    ctx.moveTo(-44, -10);
    ctx.lineTo(-44, 10);
    ctx.moveTo(44, -10);
    ctx.lineTo(44, 10);
    ctx.stroke();
    // Core module
    ctx.fillStyle = "#e2e8f0";
    ctx.beginPath();
    ctx.roundRect(-20, -16, 40, 32, 8);
    ctx.fill();
    ctx.fillStyle = "#ffe566";
    ctx.beginPath();
    ctx.arc(0, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (biome === "bugs") {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "#1d3a27");
    grad.addColorStop(0.55, "#3a6b35");
    grad.addColorStop(1, "#588b3d");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Warm morning sun glow
    const sunGrad = ctx.createRadialGradient(w * 0.82, h * 0.18, 6, w * 0.82, h * 0.18, 86);
    sunGrad.addColorStop(0, "rgba(255, 241, 168, 0.85)");
    sunGrad.addColorStop(1, "rgba(255, 241, 168, 0)");
    ctx.fillStyle = sunGrad;
    ctx.fillRect(0, 0, w, h);

    // Swaying giant grass blades
    for (let i = 0; i < 7; i += 1) {
      const bx = w * (0.08 + i * 0.14);
      const sway = Math.sin(phase * 1.4 + i) * 9;
      ctx.strokeStyle = i % 2 === 0 ? "#6fb844" : "#86cc55";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(bx, h);
      ctx.quadraticCurveTo(bx + sway * 0.6, h * 0.52, bx + sway, h * 0.18 + (i % 3) * 14);
      ctx.stroke();
    }

    // Giant clover canopy + shimmering dewdrop
    const cx = w * (0.42 + sceneIdx * 0.08);
    const cy = h * 0.45 + Math.sin(phase * 1.3) * 4;
    ctx.fillStyle = "#4d9e36";
    for (const [ox, oy] of [
      [-18, -8],
      [18, -8],
      [0, -22],
      [0, 10],
    ]) {
      ctx.beginPath();
      ctx.arc(cx + ox, cy + oy, 18, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dewdrop pearl
    ctx.fillStyle = "#bae6fd";
    ctx.beginPath();
    ctx.arc(cx + 12, cy - 10, 7 + Math.sin(phase * 2) * 1, 0, Math.PI * 2);
    ctx.fill();

    // Little red ladybug gliding along pebble path
    const lx = w * 0.24 + ((phase * 24) % (w * 0.52));
    const ly = h * 0.72 + Math.sin(phase * 3) * 3;
    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(lx, ly, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.arc(lx + 9, ly, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(lx - 3, ly - 3, 2.2, 0, Math.PI * 2);
    ctx.arc(lx + 2, ly + 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Sports stadium scene
    const sky = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    sky.addColorStop(0, "#1d4ed8");
    sky.addColorStop(1, "#60a5fa");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h * 0.55);

    // Striped sunlit turf
    const stripes = 6;
    const turfTop = h * 0.5;
    const stripeW = w / stripes;
    for (let i = 0; i < stripes; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? "#2f8f46" : "#3aa654";
      ctx.fillRect(i * stripeW, turfTop, stripeW + 1, h - turfTop);
    }

    // Crisp white midfield & chalk rings
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, turfTop);
    ctx.lineTo(w * 0.5, h);
    ctx.stroke();

    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.72, 46, 16, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Stadium crossbar silhouette
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 4;
    ctx.strokeRect(w * 0.66, turfTop - 42, 74, 42);

    // Animated soccer ball rolling along lane
    const bx = w * 0.18 + ((phase * 36 + sceneIdx * 48) % (w * 0.64));
    const by = h * 0.68 - Math.abs(Math.sin(phase * 3.4)) * 18;
    ctx.fillStyle = "rgba(0,0,0,0.28)";
    ctx.beginPath();
    ctx.ellipse(bx, h * 0.73, 14, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(bx, by, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#18181b";
    ctx.beginPath();
    ctx.arc(bx + Math.cos(phase * 4) * 5, by + Math.sin(phase * 4) * 5, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle scene badge top-left
  ctx.fillStyle = "rgba(26, 20, 16, 0.72)";
  ctx.beginPath();
  ctx.roundRect(12, 10, 92, 22, 11);
  ctx.fill();
  ctx.fillStyle = "#ffe566";
  ctx.font = "700 11px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(`SCENE ${sceneIdx + 1} / 3`, 22, 21);

  // Center play prompt badge when paused
  if (!playing) {
    ctx.fillStyle = "rgba(26, 20, 16, 0.78)";
    ctx.beginPath();
    ctx.arc(w / 2, h * 0.44, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#ffe566";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = "#ffe566";
    ctx.beginPath();
    ctx.moveTo(w / 2 - 7, h * 0.44 - 10);
    ctx.lineTo(w / 2 + 11, h * 0.44);
    ctx.lineTo(w / 2 - 7, h * 0.44 + 10);
    ctx.closePath();
    ctx.fill();
  }
}

/**
 * Pluggable Video Hook Activity (`kind: "video.story"`).
 * Faithful to Weavr's BlockFlip.tsx:
 * - Lazy-mounts <iframe data-testid="hook-video-frame" /> ONLY when open & YouTube tab active.
 * - Offers 1-click switch to the built-in animated <canvas> Story Reel fallback.
 * - Enforces Weavr's exact 90% watch gate before unlocking "Start the lesson".
 */
export function VideoHookActivity({
  block,
  face,
  biome,
  standalone,
  alreadyCompleted,
  onValidityChange,
}: BlockActivityProps) {
  const dur = Math.max(10, block.dur ?? 60);
  const hasYouTube = Boolean(block.videoSrc);
  const frames = useMemo(
    () => (block.storyFrames && block.storyFrames.length > 0 ? block.storyFrames : DEFAULT_STORY_FRAMES),
    [block.storyFrames],
  );

  const [mediaMode, setMediaMode] = useState<"youtube" | "story">(() =>
    hasYouTube ? "youtube" : "story",
  );
  const [watched, setWatched] = useState<number>(() => (alreadyCompleted ? dur : 0));
  const [isPlaying, setIsPlaying] = useState<boolean>(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const animPhaseRef = useRef<number>(0);

  // Reset when block changes
  useEffect(() => {
    setMediaMode(block.videoSrc ? "youtube" : "story");
    setWatched(alreadyCompleted ? dur : 0);
    setIsPlaying(false);
  }, [block.id, block.videoSrc, alreadyCompleted, dur]);

  // Exact Weavr 90% watch gate
  const pct = Math.min(100, Math.round((watched / dur) * 100));
  const unlocked = alreadyCompleted || watched / dur >= 0.9;

  useEffect(() => {
    onValidityChange(unlocked);
  }, [unlocked, onValidityChange]);

  // 1-second playback interval advancing `watched` when playing
  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setWatched((prev) => {
        if (prev >= dur) {
          setIsPlaying(false);
          return dur;
        }
        return Math.min(dur, prev + 1);
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [isPlaying, dur]);

  // Determine active Story Reel frame by watched timestamp
  const activeFrameIndex = useMemo(() => {
    let idx = 0;
    for (let i = 0; i < frames.length; i += 1) {
      if (watched >= frames[i].atSec) idx = i;
    }
    return idx;
  }, [frames, watched]);

  const activeCaption = frames[activeFrameIndex]?.caption ?? block.instr;

  // Render animated Story Reel <canvas>
  useEffect(() => {
    if (mediaMode !== "story") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let lastMs = performance.now();

    const draw = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      if (isPlaying) {
        animPhaseRef.current += dt * 1.4;
      }
      drawStoryReelFrame(
        ctx,
        canvas.width,
        canvas.height,
        biome,
        activeFrameIndex,
        animPhaseRef.current,
        isPlaying,
      );
      if (isPlaying) {
        rafId = requestAnimationFrame(draw);
      }
    };

    draw(performance.now());
    return () => cancelAnimationFrame(rafId);
  }, [mediaMode, biome, activeFrameIndex, isPlaying]);

  const seekFromClientX = useCallback(
    (clientX: number) => {
      const track = trackRef.current;
      if (!track) return;
      const rect = track.getBoundingClientRect();
      const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / Math.max(1, rect.width)));
      setWatched(Math.round(ratio * dur));
    },
    [dur],
  );

  const handleTrackPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    seekFromClientX(e.clientX);
  };

  const handleTrackKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      setWatched((w) => Math.min(dur, w + 10));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      setWatched((w) => Math.max(0, w - 10));
    } else if (e.key === "Home") {
      e.preventDefault();
      setWatched(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setWatched(dur);
    }
  };

  const handleRewind15 = () => {
    setWatched((prev) => Math.max(0, prev - 15));
  };

  const handleDemoJump90 = () => {
    setWatched(Math.ceil(dur * 0.9));
    setIsPlaying(false);
  };

  return (
    <div className="flex flex-col gap-3">
      <p
        className="text-[15px] font-medium leading-snug"
        style={{ color: face.ink }}
      >
        {block.instr}
      </p>

      {/* Optional YouTube | Story Reel switcher when videoSrc is provided */}
      {hasYouTube && (
        <div
          className="flex items-center justify-between gap-2"
          role="group"
          aria-label="Video player mode"
        >
          <div
            className="inline-flex rounded-full p-0.5"
            style={{
              backgroundColor: "rgba(59, 37, 0, 0.12)",
            }}
          >
            <button
              type="button"
              onClick={() => setMediaMode("youtube")}
              className="rounded-full px-3 py-1 text-xs font-bold transition-colors"
              style={{
                backgroundColor: mediaMode === "youtube" ? face.ink : "transparent",
                color: mediaMode === "youtube" ? face.bg : face.ink,
              }}
            >
              YouTube
            </button>
            <button
              type="button"
              onClick={() => setMediaMode("story")}
              className="rounded-full px-3 py-1 text-xs font-bold transition-colors"
              style={{
                backgroundColor: mediaMode === "story" ? face.ink : "transparent",
                color: mediaMode === "story" ? face.bg : face.ink,
              }}
            >
              Story Reel
            </button>
          </div>
          <span
            className="text-[11px] font-semibold"
            style={{ color: face.ink, opacity: 0.72 }}
          >
            {mediaMode === "youtube" ? "Switch to Story Reel if blocked" : "Interactive Storyboard"}
          </span>
        </div>
      )}

      {/* 16:9 Dark Media Frame */}
      <div className="relative h-48 w-full overflow-hidden rounded-xl bg-[#1a1410] shadow-inner">
        {mediaMode === "youtube" && block.videoSrc ? (
          <iframe
            data-testid="hook-video-frame"
            src={block.videoSrc}
            title={block.title}
            allow="autoplay; encrypted-media; picture-in-picture"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <div
            className="relative h-full w-full cursor-pointer"
            onClick={() => setIsPlaying((p) => !p)}
          >
            <canvas
              ref={canvasRef}
              width={480}
              height={240}
              data-testid="story-reel-canvas"
              className="h-full w-full object-cover"
            />
            <div
              className="pointer-events-none absolute inset-x-0 bottom-0 px-3.5 py-2.5 text-xs font-semibold leading-snug text-white"
              style={{
                background:
                  "linear-gradient(180deg, rgba(26, 20, 16, 0) 0%, rgba(26, 20, 16, 0.92) 42%)",
              }}
            >
              {activeCaption}
            </div>
          </div>
        )}
      </div>

      {/* Watch Controls Row 1: Elapsed · Seek Slider · Total */}
      <div className="flex items-center gap-2.5">
        <span
          className="w-10 text-xs font-bold tabular-nums"
          style={{ color: face.ink }}
        >
          {formatClock(watched)}
        </span>

        <div
          ref={trackRef}
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={dur}
          aria-valuenow={Math.round(watched)}
          onPointerDown={handleTrackPointerDown}
          onKeyDown={handleTrackKeyDown}
          className="relative flex h-6 flex-1 cursor-pointer items-center focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <div
            className="h-2 w-full overflow-hidden rounded-full"
            style={{ backgroundColor: "rgba(59, 37, 0, 0.2)" }}
          >
            <div
              className="h-full rounded-full transition-[width] duration-150"
              style={{
                width: `${pct}%`,
                backgroundColor: face.ink,
              }}
            />
          </div>
          {/* 90% unlock threshold tick */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 h-3.5 w-0.5 -translate-y-1/2 rounded-full"
            style={{
              left: "90%",
              backgroundColor: "rgba(59, 37, 0, 0.45)",
            }}
          />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full shadow"
            style={{
              left: `${pct}%`,
              backgroundColor: face.ink,
              border: `2px solid ${face.bg}`,
            }}
          />
        </div>

        <span
          className="w-10 text-right text-xs font-bold tabular-nums"
          style={{ color: face.ink }}
        >
          {formatClock(dur)}
        </span>
      </div>

      {/* Watch Controls Row 2: Watched % · Play/Pause · Rewind 15s · Demo 90% */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            className="text-xs font-bold tabular-nums"
            style={{ color: face.ink }}
            data-testid="hook-watched-pct"
          >
            Watched {pct}%
          </span>
          {!unlocked && (
            <span
              className="text-[11px] font-semibold"
              style={{ color: face.ink, opacity: 0.72 }}
            >
              (Reach 90% to start)
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsPlaying((p) => !p)}
            className="rounded-full px-3 py-1 text-xs font-bold transition-colors"
            style={{
              backgroundColor: "rgba(59, 37, 0, 0.14)",
              color: face.ink,
            }}
          >
            {isPlaying ? "Pause" : "▸ Play"}
          </button>

          <button
            type="button"
            onClick={handleRewind15}
            className="rounded-full px-2.5 py-1 text-xs font-bold transition-colors"
            style={{
              backgroundColor: "rgba(59, 37, 0, 0.1)",
              color: face.ink,
            }}
          >
            ↺ 15s
          </button>

          {standalone && (
            <button
              type="button"
              onClick={handleDemoJump90}
              data-testid="demo-watch-90"
              className="rounded-full border border-dashed px-2.5 py-1 text-xs font-bold transition-colors hover:bg-black/10"
              style={{
                borderColor: "rgba(59, 37, 0, 0.45)",
                color: face.ink,
              }}
            >
              Demo: 90%
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
