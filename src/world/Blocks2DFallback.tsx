import { useState } from "react";
import { worldAudio } from "./audio";
import { PadlockIcon } from "./components/PadlockIcon";
import { isBlockUnlocked } from "./logic";
import { FACE, type WorldBlock } from "./types";

interface Blocks2DFallbackProps {
  lessonTitle: string;
  studentFirstName: string;
  blocks: readonly WorldBlock[];
  completedIds: readonly string[];
  webglReason?: string | null;
  onSelectBlock: (stopIndex: number) => void;
  onLockedTap: (blockId: string, stopIndex: number) => void;
}

/**
 * Reusable Weavr 2D Blocks Mosaic Fallback.
 * Shares exact sequential padlock gating, palette tokens, and LessonOverlay
 * with the 3D World view — accessible on low-end Chromebooks or WebGL failure.
 */
export function Blocks2DFallback({
  lessonTitle,
  studentFirstName,
  blocks,
  completedIds,
  webglReason,
  onSelectBlock,
  onLockedTap,
}: Blocks2DFallbackProps) {
  const [shakingId, setShakingId] = useState<string | null>(null);
  const completedSet = new Set(completedIds);

  const handleCardClick = (block: WorldBlock, idx: number, unlocked: boolean) => {
    if (!unlocked) {
      setShakingId(block.id);
      worldAudio.playLockedThud();
      onLockedTap(block.id, idx);
      window.setTimeout(() => {
        setShakingId((cur) => (cur === block.id ? null : cur));
      }, 500);
      return;
    }
    onSelectBlock(idx);
  };

  return (
    <main className="fixed inset-0 overflow-y-auto bg-[#070b14] px-4 pb-16 pt-24 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <div className="mb-8 flex flex-col gap-1.5">
          <p className="text-xs font-bold uppercase tracking-[0.15em] text-slate-400">
            {studentFirstName} · 2D Lesson Blocks
          </p>
          <h1 className="font-display text-3xl font-semibold text-white sm:text-4xl">
            {lessonTitle}
          </h1>
          {webglReason && (
            <p className="mt-1 text-sm text-amber-300">{webglReason}</p>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {blocks.map((block, idx) => {
            const done = completedSet.has(block.id);
            const unlocked = isBlockUnlocked(idx, completedIds, blocks);
            const face = FACE[block.role];
            const isShaking = shakingId === block.id;

            return (
              <button
                key={block.id}
                type="button"
                onClick={() => handleCardClick(block, idx, unlocked)}
                className={`group relative flex min-h-[168px] flex-col justify-between rounded-[1.35rem] p-5 text-left transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  unlocked ? "hover:-translate-y-0.5 active:scale-[0.99]" : ""
                } ${isShaking ? "animate-weavr-shake" : ""}`}
                style={{
                  backgroundColor: unlocked ? face.bg : "#18181b",
                  color: unlocked ? face.ink : "#a1a1aa",
                  border: unlocked
                    ? "1px solid rgba(255,255,255,0.2)"
                    : "1px solid rgba(255,255,255,0.1)",
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] opacity-80">
                    <span>{face.kicker}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">Stop {idx + 1}</span>
                    {block.standardCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{block.standardCode}</span>
                      </>
                    )}
                  </div>

                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold tabular-nums"
                    style={{
                      backgroundColor: unlocked ? face.ink : "#3f3f46",
                      color: unlocked ? face.bg : "#d4d4d8",
                    }}
                  >
                    {done ? "✓" : unlocked ? idx + 1 : <PadlockIcon size={16} />}
                  </span>
                </div>

                <div className="mt-4">
                  <h2 className="font-display text-2xl font-semibold leading-snug">
                    {block.title}
                  </h2>
                  <p className="mt-1.5 line-clamp-2 text-sm opacity-85">
                    {unlocked
                      ? block.instr
                      : `Complete Stop ${idx} to unlock this activity.`}
                  </p>
                </div>

                <div className="mt-4 text-xs font-bold uppercase tracking-[0.12em] opacity-75">
                  {done ? "Completed · Open to review" : unlocked ? "Ready · Open stop" : "Locked"}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </main>
  );
}
