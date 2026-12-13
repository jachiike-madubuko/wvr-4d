import { useCallback, useEffect, useRef, useState } from "react";
import { worldAudio } from "./audio";
import { getBlockRenderer } from "./blocks/registry";
import { buildCompletionEvent } from "./logic";
import {
  FACE,
  type BiomeId,
  type WorldBlock,
  type WorldBlockCompletion,
} from "./types";

interface LessonOverlayProps {
  block: WorldBlock;
  biome: BiomeId;
  standalone: boolean;
  stopIndex: number;
  totalStops: number;
  blocks: readonly WorldBlock[];
  completedIds: readonly string[];
  onComplete: (event: WorldBlockCompletion) => void;
  onClose: () => void;
}

const BURST_MARKS: Array<{ char: string; bx: string; by: string }> = [
  { char: "✦", bx: "-96px", by: "-74px" },
  { char: "★", bx: "92px", by: "-80px" },
  { char: "✧", bx: "-114px", by: "10px" },
  { char: "●", bx: "110px", by: "18px" },
  { char: "✦", bx: "-46px", by: "-106px" },
  { char: "✧", bx: "52px", by: "-104px" },
  { char: "★", bx: "-68px", by: "78px" },
  { char: "●", bx: "74px", by: "74px" },
];

export function LessonOverlay({
  block,
  biome,
  standalone,
  stopIndex,
  totalStops,
  blocks,
  completedIds,
  onComplete,
  onClose,
}: LessonOverlayProps) {
  const face = FACE[block.role];
  const alreadyCompleted = completedIds.includes(block.id);
  const ActivityRenderer = getBlockRenderer(block.kind);

  const openedAtRef = useRef<number>(Date.now());
  const attemptsRef = useRef<number>(0);
  const errorLogRef = useRef<string[]>([]);

  const [canSubmit, setCanSubmit] = useState<boolean>(alreadyCompleted);
  const [celebrating, setCelebrating] = useState<boolean>(false);

  // Reset telemetry refs whenever a new block opens
  useEffect(() => {
    openedAtRef.current = Date.now();
    attemptsRef.current = 0;
    errorLogRef.current = [];
    setCanSubmit(completedIds.includes(block.id));
    setCelebrating(false);
  }, [block.id, completedIds]);

  // Dismiss via Esc key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !celebrating) {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose, celebrating]);

  const handleValidityChange = useCallback((valid: boolean) => {
    setCanSubmit(valid);
  }, []);

  const handleAttemptRecorded = useCallback((isCorrect: boolean, wrongDetail?: string) => {
    attemptsRef.current += 1;
    if (!isCorrect && wrongDetail) {
      errorLogRef.current.push(wrongDetail);
    }
  }, []);

  const handleSubmit = useCallback(() => {
    if (!canSubmit || celebrating) return;
    setCelebrating(true);
    worldAudio.playBlockComplete();

    const event = buildCompletionEvent({
      block,
      openedAtMs: openedAtRef.current,
      nowMs: Date.now(),
      attempts: Math.max(1, attemptsRef.current),
      errorLog: errorLogRef.current,
      existingCompletedIds: completedIds,
      orderedBlocks: blocks,
    });

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const delayMs = reducedMotion ? 60 : 540;

    window.setTimeout(() => {
      onComplete(event);
    }, delayMs);
  }, [canSubmit, celebrating, block, completedIds, blocks, onComplete]);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center p-4 sm:p-6"
      style={{ backgroundColor: "rgba(5, 8, 16, 0.76)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !celebrating) {
          onClose();
        }
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="weavr-lesson-title"
    >
      <div
        className="animate-weavr-card relative flex w-full max-w-[460px] flex-col justify-between overflow-hidden rounded-[1.35rem] p-6 shadow-2xl sm:min-h-[480px] sm:p-7"
        style={{
          backgroundColor: face.bg,
          color: face.ink,
        }}
      >
        {/* Geometric star burst celebration (zero emoji) */}
        {celebrating && (
          <div
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center"
            aria-hidden="true"
          >
            {BURST_MARKS.map((m, idx) => (
              <span
                key={idx}
                className="animate-weavr-burst absolute left-1/2 top-1/2 text-3xl font-bold"
                style={
                  {
                    color: face.ink,
                    "--bx": m.bx,
                    "--by": m.by,
                  } as React.CSSProperties
                }
              >
                {m.char}
              </span>
            ))}
          </div>
        )}

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div
              className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em]"
              style={{ color: face.ink, opacity: 0.78 }}
            >
              <span>{face.kicker}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">
                Stop {stopIndex + 1} of {totalStops}
              </span>
              {block.standardCode && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{block.standardCode}</span>
                </>
              )}
            </div>
            <h2
              id="weavr-lesson-title"
              className="font-display text-[26px] font-semibold leading-tight tracking-tight"
              style={{ color: face.ink }}
            >
              {block.title}
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-bold tabular-nums"
              style={{
                backgroundColor: face.ink,
                color: face.bg,
              }}
              aria-label={
                alreadyCompleted ? "Stop completed" : `Stop ${stopIndex + 1}`
              }
            >
              {alreadyCompleted ? "✓" : stopIndex + 1}
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close lesson card"
              className="flex h-9 w-9 items-center justify-center rounded-full text-base font-bold transition-colors hover:bg-black/10 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{ color: face.ink }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Plugged-in Activity Renderer */}
        <div className="my-5 flex-1">
          <ActivityRenderer
            block={block}
            face={face}
            biome={biome}
            standalone={standalone}
            alreadyCompleted={alreadyCompleted}
            onValidityChange={handleValidityChange}
            onAttemptRecorded={handleAttemptRecorded}
            onRequestSubmit={handleSubmit}
          />
        </div>

        {/* Footer CTA */}
        <div className="pt-2">
          <button
            type="button"
            disabled={!canSubmit || celebrating}
            onClick={handleSubmit}
            className="w-full rounded-full px-6 py-3.5 text-[15px] font-bold transition-all duration-150 active:scale-[0.99] disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: face.ink,
              color: face.bg,
              opacity: canSubmit && !celebrating ? 1 : 0.45,
            }}
          >
            {celebrating ? "✦ Saved!" : block.cta}
          </button>
        </div>
      </div>
    </div>
  );
}
