"use client";

import {
  Component,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ErrorInfo,
  type ReactNode,
} from "react";
import { worldAudio } from "./audio";
import { BIOME_LIST, BIOMES } from "./biomes";
import { Blocks2DFallback } from "./Blocks2DFallback";
import { PadlockIcon } from "./components/PadlockIcon";
import { GRADE_LABELS } from "./fixtures";
import {
  buildEquipChangeEvent,
  INITIAL_INVENTORY,
  loadoutFromInventory,
  toggleEquipItem,
  unequipAllItems,
  unlockRewardForSubject,
} from "./inventory";
import { InventoryDrawer } from "./InventoryDrawer";
import { LessonOverlay } from "./LessonOverlay";
import { getActiveStopIndex, isBlockUnlocked } from "./logic";
import {
  FACE,
  type EquipChangeEvent,
  type GradeLevel,
  type InventoryItemRecord,
  type SportsBallMode,
  type StudentWorldProps,
  type WorldBlockCompletion,
} from "./types";
import { WorldCanvas } from "./WorldCanvas";

interface CanvasErrorBoundaryProps {
  onError: () => void;
  children: ReactNode;
}
interface CanvasErrorBoundaryState {
  hasError: boolean;
}

class CanvasErrorBoundary extends Component<
  CanvasErrorBoundaryProps,
  CanvasErrorBoundaryState
> {
  state: CanvasErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): CanvasErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_err: Error, _info: ErrorInfo) {
    this.props.onError();
  }

  render() {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}

function WeavrCrestSvg({ accentHex }: { accentHex: string }) {
  return (
    <svg
      width="56"
      height="56"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle
        cx="32"
        cy="32"
        r="28"
        fill="#0b1324"
        stroke={accentHex}
        strokeWidth="2.5"
      />
      <path
        d="M14 40C20 26 28 24 34 32C40 40 46 36 51 22"
        stroke="#ffe566"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <circle cx="16" cy="37" r="4" fill="#ffe566" />
      <circle cx="33" cy="31" r="4.5" fill="#7dffb3" />
      <circle cx="50" cy="23" r="4.5" fill="#e4a7ff" />
    </svg>
  );
}

function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M11 5L6 9H3V15H6L11 19V5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      {muted ? (
        <path
          d="M16 9L21 15M21 9L16 15"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      ) : (
        <path
          d="M15.5 8.5C16.8 9.8 16.8 14.2 15.5 15.5M18.5 6C21 8.5 21 15.5 18.5 18"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}

const GRADES: readonly GradeLevel[] = ["2", "3", "4"];

export function StudentWorldView({
  student,
  avatar,
  biome,
  sportsBallMode = "soccer",
  grade = "2",
  lessonTitle,
  blocks,
  completedIds,
  inventory: controlledInventory,
  onBlockComplete,
  onEquipChange,
  onBlockOpen,
  onLockedTap,
  onRequest2DFallback,
  hideTopBar = false,
  renderBlockOverlay,
  standalone = false,
  onBiomeChange,
  onGradeChange,
  onSportsBallModeChange,
  onResetProgress,
}: StudentWorldProps) {
  const biomeConfig = BIOMES[biome];
  const autoStart = useMemo(() => {
    if (typeof window === "undefined") return true;
    const params = new URLSearchParams(window.location.search);
    return !standalone || params.get("autostart") === "1" || params.get("embed") === "1";
  }, [standalone]);

  const [showTitle, setShowTitle] = useState<boolean>(() => !autoStart);
  const [viewMode, setViewMode] = useState<"3d" | "2d">("3d");
  const [webglUnavailableReason, setWebglUnavailableReason] = useState<string | null>(null);
  const [muted, setMuted] = useState<boolean>(false);
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [isInventoryOpen, setIsInventoryOpen] = useState<boolean>(false);
  const [showingBackCape, setShowingBackCape] = useState<boolean>(false);

  const [internalInventory, setInternalInventory] = useState<InventoryItemRecord[]>(() => [
    ...INITIAL_INVENTORY,
  ]);
  const activeInventory = controlledInventory ?? internalInventory;
  const latestInventoryRef = useRef<InventoryItemRecord[]>(activeInventory);
  latestInventoryRef.current = activeInventory;

  const equippedLoadout = useMemo(
    () => loadoutFromInventory(activeInventory),
    [activeInventory],
  );

  const [parkedStopIndex, setParkedStopIndex] = useState<number>(() =>
    getActiveStopIndex(completedIds, blocks),
  );
  const [targetStopIndex, setTargetStopIndex] = useState<number>(() =>
    getActiveStopIndex(completedIds, blocks),
  );
  const [openStopIndex, setOpenStopIndex] = useState<number | null>(null);
  const [showVictoryModal, setShowVictoryModal] = useState<boolean>(false);
  const [toastState, setToastState] = useState<{
    message: string;
    kind: "locked" | "unlock";
  } | null>(null);
  const [burstTrigger, setBurstTrigger] = useState<{ stopIndex: number; nonce: number } | null>(
    null,
  );
  const [shakeTrigger, setShakeTrigger] = useState<{ stopIndex: number; nonce: number } | null>(
    null,
  );
  const [eventLogOpen, setEventLogOpen] = useState<boolean>(false);
  const [lastEvent, setLastEvent] = useState<WorldBlockCompletion | EquipChangeEvent | null>(null);
  const [sessionStats, setSessionStats] = useState({ totalAttempts: 0, totalDurationSec: 0 });

  const toastTimerRef = useRef<number | null>(null);
  const openOnArriveRef = useRef<boolean>(false);

  const activeStopIndex = useMemo(
    () => getActiveStopIndex(completedIds, blocks),
    [completedIds, blocks],
  );
  const allCompleted = blocks.length > 0 && completedIds.length >= blocks.length;
  const completedSet = useMemo(() => new Set(completedIds), [completedIds]);

  const prevStudentIdRef = useRef<string>(student.id);

  // Reset active stop & close transient modals cleanly when switching students on a shared tablet
  useEffect(() => {
    if (prevStudentIdRef.current !== student.id) {
      prevStudentIdRef.current = student.id;
      const nextStop = getActiveStopIndex(completedIds, blocks);
      setParkedStopIndex(nextStop);
      setTargetStopIndex(nextStop);
      setOpenStopIndex(null);
      setShowVictoryModal(false);
      setIsInventoryOpen(false);
      setToastState(null);
    }
  }, [student.id, completedIds, blocks]);

  // Keep parked stop aligned when grade changes or progress resets
  useEffect(() => {
    if (completedIds.length === 0) {
      setParkedStopIndex(0);
      setTargetStopIndex(0);
      setShowVictoryModal(false);
    }
  }, [completedIds.length, grade]);

  // Mirror state machine to document.body.dataset.state in standalone mode only
  useEffect(() => {
    if (!standalone) return;
    if (showTitle) {
      document.body.dataset.state = "title";
    } else if (showVictoryModal) {
      document.body.dataset.state = "gameover";
    } else if (openStopIndex !== null) {
      document.body.dataset.state = "paused";
    } else {
      document.body.dataset.state = "playing";
    }
    return () => {
      delete document.body.dataset.state;
    };
  }, [standalone, showTitle, showVictoryModal, openStopIndex]);

  const showToast = useCallback((message: string, kind: "locked" | "unlock" = "locked") => {
    setToastState({ message, kind });
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      setToastState(null);
    }, kind === "unlock" ? 4200 : 2600);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const commitInventoryChange = useCallback(
    (nextInventory: InventoryItemRecord[], logEquipEvent = true) => {
      latestInventoryRef.current = nextInventory;
      if (!controlledInventory) {
        setInternalInventory(nextInventory);
      }
      const nextLoadout = loadoutFromInventory(nextInventory);
      if (logEquipEvent) {
        setLastEvent(buildEquipChangeEvent(nextLoadout));
      }
      onEquipChange?.(nextLoadout, nextInventory);
    },
    [controlledInventory, onEquipChange],
  );

  const handleToggleEquip = useCallback(
    (itemId: string, variant: string) => {
      const nextInventory = toggleEquipItem(latestInventoryRef.current, itemId, variant);
      commitInventoryChange(nextInventory, true);
      worldAudio.playPropChime(1.06);
    },
    [commitInventoryChange],
  );

  const handleUnequipAll = useCallback(() => {
    const nextInventory = unequipAllItems(latestInventoryRef.current);
    commitInventoryChange(nextInventory, true);
    worldAudio.playPropChime(0.88);
  }, [commitInventoryChange]);

  const handleOpenTrophyBag = useCallback(() => {
    setOpenStopIndex(null);
    setMobileMenuOpen(false);
    setToastState(null);
    if (viewMode === "2d" && !webglUnavailableReason) {
      setViewMode("3d");
    }
    setShowingBackCape(false);
    setIsInventoryOpen(true);
  }, [viewMode, webglUnavailableReason]);

  const handleStartTrail = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setShowTitle(false);
    worldAudio.playStepAdvance();
  }, []);

  const handleToggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      worldAudio.setMuted(next);
      return next;
    });
  }, []);

  const handleOpenStop = useCallback(
    (idx: number) => {
      const block = blocks[idx];
      if (!block) return;
      setToastState(null);
      setMobileMenuOpen(false);
      setIsInventoryOpen(false);
      setOpenStopIndex(idx);
      onBlockOpen?.(block.id);
    },
    [blocks, onBlockOpen],
  );

  const handleLockedTap = useCallback(
    (blockId: string, stopIndex: number) => {
      setShakeTrigger({ stopIndex, nonce: Date.now() });
      const requiredStop = activeStopIndex + 1;
      showToast(`Finish Stop ${requiredStop} first to unlock Stop ${stopIndex + 1}.`, "locked");
      onLockedTap?.(blockId);
    },
    [activeStopIndex, onLockedTap, showToast],
  );

  const handleStopSelection = useCallback(
    (idx: number) => {
      const block = blocks[idx];
      if (!block) return;
      const unlocked = isBlockUnlocked(idx, completedIds, blocks);
      if (!unlocked) {
        worldAudio.playLockedThud();
        handleLockedTap(block.id, idx);
        return;
      }

      if (viewMode === "2d" || idx === parkedStopIndex) {
        handleOpenStop(idx);
      } else {
        openOnArriveRef.current = true;
        setTargetStopIndex(idx);
      }
    },
    [blocks, completedIds, viewMode, parkedStopIndex, handleOpenStop, handleLockedTap],
  );

  const handleArriveAtStop = useCallback(
    (stopIndex: number, openAfterArrive: boolean) => {
      setParkedStopIndex(stopIndex);
      setTargetStopIndex(stopIndex);
      const shouldOpen = openAfterArrive || openOnArriveRef.current;
      openOnArriveRef.current = false;
      if (shouldOpen) {
        handleOpenStop(stopIndex);
      }
    },
    [handleOpenStop],
  );

  const handlePrimaryAction = useCallback(() => {
    if (allCompleted) {
      setShowVictoryModal(true);
      return;
    }
    if (parkedStopIndex !== activeStopIndex && viewMode === "3d") {
      openOnArriveRef.current = false;
      setTargetStopIndex(activeStopIndex);
    } else {
      handleOpenStop(activeStopIndex);
    }
  }, [allCompleted, parkedStopIndex, activeStopIndex, viewMode, handleOpenStop]);

  const handleBlockComplete = useCallback(
    (event: WorldBlockCompletion) => {
      const completedIndex = blocks.findIndex((b) => b.id === event.blockId);
      setLastEvent(event);
      setSessionStats((prev) => ({
        totalAttempts: prev.totalAttempts + event.attempts,
        totalDurationSec: prev.totalDurationSec + event.durationSec,
      }));
      setOpenStopIndex(null);

      if (completedIndex >= 0) {
        setBurstTrigger({ stopIndex: completedIndex, nonce: Date.now() });
      }

      onBlockComplete(event);

      // Demo reward loop: unlock a topic-related equippable 3D collectible after each completed stop
      if (standalone) {
        const { nextInventory, unlockedTile } = unlockRewardForSubject(
          latestInventoryRef.current,
          event.subject,
        );
        if (unlockedTile) {
          commitInventoryChange(nextInventory, false);
          showToast(
            `Unlocked ${unlockedTile.displayName} — Open Trophy Bag to wear it`,
            "unlock",
          );
        }
      }

      const isNowComplete = event.completedBlockIds.length >= blocks.length;
      if (isNowComplete) {
        worldAudio.playTrailComplete();
        window.setTimeout(() => {
          setShowVictoryModal(true);
        }, 420);
      } else {
        const nextIdx = Math.min(blocks.length - 1, completedIndex + 1);
        if (nextIdx > parkedStopIndex && viewMode === "3d") {
          window.setTimeout(() => {
            openOnArriveRef.current = false;
            setTargetStopIndex(nextIdx);
          }, 320);
        } else {
          setParkedStopIndex(nextIdx);
          setTargetStopIndex(nextIdx);
        }
      }
    },
    [
      blocks,
      onBlockComplete,
      standalone,
      activeInventory,
      commitInventoryChange,
      showToast,
      parkedStopIndex,
      viewMode,
    ],
  );

  const handleWebGLUnavailable = useCallback(() => {
    setWebglUnavailableReason(
      "3D graphics are unavailable on this browser. Switched cleanly to 2D Blocks.",
    );
    if (!standalone && onRequest2DFallback) {
      onRequest2DFallback();
      return;
    }
    setViewMode("2d");
    onRequest2DFallback?.();
  }, [standalone, onRequest2DFallback]);

  // Global keyboard shortcuts: Enter/Space to start or open/advance stop
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLButtonElement
      ) {
        return;
      }

      if (showTitle && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault();
        handleStartTrail();
        return;
      }

      if (!showTitle && openStopIndex === null && !showVictoryModal) {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          handlePrimaryAction();
        } else if (e.key === "m" || e.key === "M") {
          handleToggleMute();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showTitle, openStopIndex, showVictoryModal, handleStartTrail, handlePrimaryAction, handleToggleMute]);

  const activeBlock = blocks[activeStopIndex];
  const openBlock = openStopIndex !== null ? blocks[openStopIndex] : null;
  const isMoving = targetStopIndex !== parkedStopIndex;
  const isInitialVideoHook =
    completedIds.length === 0 && blocks[0]?.kind === "video.story" && !isMoving;

  const primaryCtaLabel = allCompleted
    ? "Trail Complete · View Summary"
    : isMoving
      ? `Moving to Stop ${targetStopIndex + 1}...`
      : isInitialVideoHook
        ? `▸ Watch Video Hook: ${blocks[0].title}`
        : parkedStopIndex !== activeStopIndex && viewMode === "3d"
          ? `Move to Stop ${activeStopIndex + 1}: ${activeBlock?.title ?? ""}`
          : `Open Stop ${activeStopIndex + 1}: ${activeBlock?.title ?? ""}`;

  return (
    <div className="relative h-full w-full overflow-hidden bg-black text-white select-none">
      {/* Keep 3D World Canvas mounted while WebGL is available so 3D <-> 2D toggles are instant */}
      {!webglUnavailableReason && (
        <CanvasErrorBoundary onError={handleWebGLUnavailable}>
          <WorldCanvas
            biome={biome}
            sportsBallMode={sportsBallMode}
            avatar={avatar}
            loadout={equippedLoadout}
            blocks={blocks}
            completedIds={completedIds}
            currentStopIndex={parkedStopIndex}
            targetStopIndex={targetStopIndex}
            isModalOpen={openStopIndex !== null || showVictoryModal}
            isInventoryOpen={isInventoryOpen}
            previewSpinYaw={showingBackCape ? Math.PI : 0}
            isTitleScreen={showTitle}
            isHidden={viewMode === "2d"}
            burstTrigger={burstTrigger}
            shakeTrigger={shakeTrigger}
            onArriveAtStop={handleArriveAtStop}
            onStopClick={handleStopSelection}
            onLockedTap={handleLockedTap}
            onWebGLUnavailable={handleWebGLUnavailable}
          />
        </CanvasErrorBoundary>
      )}

      {viewMode === "2d" && (
        <Blocks2DFallback
          lessonTitle={lessonTitle}
          studentFirstName={student.firstName}
          blocks={blocks}
          completedIds={completedIds}
          webglReason={webglUnavailableReason}
          onSelectBlock={handleStopSelection}
          onLockedTap={handleLockedTap}
        />
      )}

      {/* Atmospheric Diegetic In-World Awakening Title Screen */}
      {showTitle && (
        <div
          className="absolute inset-0 z-30 flex flex-col justify-between p-6 sm:p-10"
          style={{
            background:
              "linear-gradient(105deg, rgba(6, 11, 24, 0.84) 0%, rgba(6, 11, 24, 0.56) 44%, rgba(6, 11, 24, 0.08) 100%)",
          }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <WeavrCrestSvg accentHex={biomeConfig.accentHex} />
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-300">
                  Weavr Student Blocks
                </p>
                <p className="text-sm font-semibold text-white">
                  {student.firstName} · {GRADE_LABELS[grade]}
                </p>
              </div>
            </div>
          </div>

          <div className="max-w-lg">
            <p
              className="text-xs font-bold uppercase tracking-[0.16em]"
              style={{ color: biomeConfig.accentHex }}
            >
              {biomeConfig.label} World · {biomeConfig.worldSubtitle}
            </p>
            <h1 className="font-display mt-2 text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl">
              {lessonTitle}
            </h1>
            <p className="mt-3 max-w-md text-[15px] leading-relaxed text-slate-200">
              {`Complete ${blocks.length} sequential lesson stops`} along the guided trail. Switch worlds anytime — the {GRADE_LABELS[grade]} learning core stays locked.
            </p>

            {/* Biome preview selector on title screen */}
            {standalone && onBiomeChange && (
              <div className="mt-5 flex flex-wrap items-center gap-2" role="group" aria-label="Choose interest world">
                {BIOME_LIST.map((b) => {
                  const selected = b.id === biome;
                  return (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => onBiomeChange(b.id)}
                      className="whitespace-nowrap rounded-full px-4 py-2 text-xs font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{
                        backgroundColor: selected ? b.accentHex : "rgba(15, 23, 42, 0.78)",
                        color: selected ? "#041320" : "#e2e8f0",
                        border: selected
                          ? "1px solid transparent"
                          : "1px solid rgba(255,255,255,0.16)",
                      }}
                    >
                      {b.label}
                    </button>
                  );
                })}
              </div>
            )}

            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                data-start="true"
                onClick={handleStartTrail}
                className="whitespace-nowrap rounded-full px-7 py-3.5 text-base font-bold text-[#3b2500] shadow-lg transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ backgroundColor: FACE.start.bg }}
              >
                Start Lesson Trail
              </button>
            </div>
          </div>

          <p className="text-xs font-semibold tracking-wide text-slate-300">
            Click Glowing Stops · Drag to Look · Enter to Open
          </p>
        </div>
      )}

      {/* Playing HUD Wrapper (pointer-events: none so 3D viewport stays 100% interactive) */}
      {!showTitle && (
        <div className="pointer-events-none absolute inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
          {/* Top Bar HUD (or compact floating top-right pills when hideTopBar is true) */}
          {hideTopBar ? (
            <div className="pointer-events-none flex items-center justify-end gap-2">
              <button
                type="button"
                data-testid="trophy-bag-button"
                aria-expanded={isInventoryOpen}
                onClick={() => {
                  if (isInventoryOpen) {
                    setIsInventoryOpen(false);
                  } else {
                    handleOpenTrophyBag();
                  }
                }}
                className="pointer-events-auto flex items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold shadow-lg transition-colors"
                style={{
                  backgroundColor: isInventoryOpen ? "#58b6fa" : "rgba(8, 14, 26, 0.88)",
                  color: isInventoryOpen ? "#041628" : "#ffe566",
                  border: isInventoryOpen
                    ? "1px solid #58b6fa"
                    : "1px solid rgba(255, 229, 102, 0.4)",
                }}
              >
                <span>Trophy Bag</span>
                <span
                  className="rounded-full px-1.5 py-0.2 text-[11px] font-extrabold tabular-nums"
                  style={{
                    backgroundColor: isInventoryOpen
                      ? "rgba(4, 22, 40, 0.2)"
                      : "rgba(255, 229, 102, 0.2)",
                  }}
                >
                  {activeInventory.length}
                </span>
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.currentTarget.blur();
                  handleToggleMute();
                }}
                aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
                className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full text-slate-200 shadow-lg transition-colors hover:bg-white/10"
                style={{
                  backgroundColor: "rgba(8, 14, 26, 0.88)",
                  border: "1px solid rgba(255,255,255,0.16)",
                }}
              >
                <SoundIcon muted={muted} />
              </button>
            </div>
          ) : (
          <div className="pointer-events-auto flex flex-col gap-2">
            <header
              className="flex items-center justify-between gap-2 rounded-2xl px-3 py-2 sm:px-4 sm:py-2.5"
              style={{
                backgroundColor: "rgba(8, 14, 26, 0.88)",
                border: "1px solid rgba(255, 255, 255, 0.12)",
              }}
            >
              {/* Left: Student first name, grade/biome metadata, progress, lesson title */}
              <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold text-[#041320]"
                  style={{ backgroundColor: biomeConfig.accentHex }}
                  aria-hidden="true"
                >
                  {student.firstName.slice(0, 1).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <div className="flex items-center gap-x-1.5 text-xs text-slate-300">
                    <span className="font-bold text-white">{student.firstName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="hidden sm:inline">
                      {GRADE_LABELS[grade]} · {biomeConfig.label}
                    </span>
                    <span className="sm:hidden">G{grade}</span>
                    <span aria-hidden="true">·</span>
                    <span
                      className="whitespace-nowrap font-bold tabular-nums"
                      style={{ color: allCompleted ? "#48e29a" : "#ffe566" }}
                      data-testid="progress-readout"
                    >
                      {completedIds.length} of {blocks.length} done
                    </span>
                  </div>
                  <p className="font-display hidden truncate text-sm font-semibold text-white sm:block sm:text-base">
                    {lessonTitle}
                  </p>
                </div>
              </div>

              {/* Right: Desktop controls */}
              <div className="hidden flex-wrap items-center gap-2 sm:flex">
                {standalone && onGradeChange && (
                  <div
                    className="flex items-center rounded-full p-0.5"
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                    }}
                    role="group"
                    aria-label="Grade level"
                  >
                    {GRADES.map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => onGradeChange(g)}
                        className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold transition-colors"
                        style={{
                          backgroundColor: grade === g ? "#ffffff" : "transparent",
                          color: grade === g ? "#090d16" : "#cbd5e1",
                        }}
                      >
                        G{g}
                      </button>
                    ))}
                  </div>
                )}

                {standalone && onBiomeChange && (
                  <div
                    className="flex items-center rounded-full p-0.5"
                    style={{
                      backgroundColor: "rgba(255, 255, 255, 0.08)",
                      border: "1px solid rgba(255, 255, 255, 0.1)",
                    }}
                    role="group"
                    aria-label="Interest biome"
                  >
                    {BIOME_LIST.map((b) => {
                      const active = b.id === biome;
                      return (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onBiomeChange(b.id)}
                          className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold transition-colors"
                          style={{
                            backgroundColor: active ? b.accentHex : "transparent",
                            color: active ? "#041320" : "#cbd5e1",
                          }}
                        >
                          {b.label}
                        </button>
                      );
                    })}
                  </div>
                )}

                {standalone && biome === "sports" && onSportsBallModeChange && (
                  <div
                    className="flex items-center rounded-full p-0.5"
                    style={{
                      backgroundColor: "rgba(245, 158, 11, 0.18)",
                      border: "1px solid rgba(245, 158, 11, 0.35)",
                    }}
                    role="group"
                    aria-label="Sports ball mode"
                  >
                    {(["soccer", "basketball"] as SportsBallMode[]).map((mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => onSportsBallModeChange(mode)}
                        className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold capitalize transition-colors"
                        style={{
                          backgroundColor: sportsBallMode === mode ? "#f59e0b" : "transparent",
                          color: sportsBallMode === mode ? "#1c1917" : "#fde68a",
                        }}
                      >
                        {mode}
                      </button>
                    ))}
                  </div>
                )}

                {/* Trophy Bag Equippable Inventory Trigger */}
                <button
                  type="button"
                  data-testid="trophy-bag-button"
                  aria-expanded={isInventoryOpen}
                  onClick={() => {
                    if (isInventoryOpen) {
                      setIsInventoryOpen(false);
                    } else {
                      handleOpenTrophyBag();
                    }
                  }}
                  className="flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition-colors"
                  style={{
                    backgroundColor: isInventoryOpen ? "#58b6fa" : "rgba(255, 229, 102, 0.14)",
                    color: isInventoryOpen ? "#041628" : "#ffe566",
                    border: isInventoryOpen
                      ? "1px solid #58b6fa"
                      : "1px solid rgba(255, 229, 102, 0.35)",
                  }}
                >
                  <span>Trophy Bag</span>
                  <span
                    className="rounded-full px-1.5 py-0.2 text-[11px] font-extrabold tabular-nums"
                    style={{
                      backgroundColor: isInventoryOpen
                        ? "rgba(4, 22, 40, 0.2)"
                        : "rgba(255, 229, 102, 0.2)",
                    }}
                  >
                    {activeInventory.length}
                  </span>
                </button>

                {/* 3D World | 2D Blocks Escape Hatch */}
                <div
                  className="flex items-center rounded-full p-0.5"
                  style={{
                    backgroundColor: "rgba(255, 255, 255, 0.08)",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                  }}
                  role="group"
                  aria-label="View mode"
                >
                  <button
                    type="button"
                    disabled={Boolean(webglUnavailableReason)}
                    onClick={() => setViewMode("3d")}
                    className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold transition-colors disabled:opacity-40"
                    style={{
                      backgroundColor: viewMode === "3d" ? "#ffffff" : "transparent",
                      color: viewMode === "3d" ? "#090d16" : "#cbd5e1",
                    }}
                  >
                    3D World
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsInventoryOpen(false);
                      if (!standalone && onRequest2DFallback) {
                        onRequest2DFallback();
                        return;
                      }
                      setViewMode("2d");
                      onRequest2DFallback?.();
                    }}
                    className="whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold transition-colors"
                    style={{
                      backgroundColor: viewMode === "2d" ? "#ffffff" : "transparent",
                      color: viewMode === "2d" ? "#090d16" : "#cbd5e1",
                    }}
                  >
                    2D Blocks
                  </button>
                </div>

                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.currentTarget.blur();
                    handleToggleMute();
                  }}
                  aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
                  className="flex h-8 w-8 items-center justify-center rounded-full text-slate-200 transition-colors hover:bg-white/10"
                  style={{ border: "1px solid rgba(255,255,255,0.12)" }}
                >
                  <SoundIcon muted={muted} />
                </button>
              </div>

              {/* Right: Compact Mobile Controls */}
              <div className="flex items-center gap-1.5 sm:hidden">
                <button
                  type="button"
                  onClick={() =>
                    isInventoryOpen ? setIsInventoryOpen(false) : handleOpenTrophyBag()
                  }
                  className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold tabular-nums"
                  style={{
                    backgroundColor: isInventoryOpen ? "#58b6fa" : "rgba(255, 229, 102, 0.16)",
                    color: isInventoryOpen ? "#041628" : "#ffe566",
                    border: "1px solid rgba(255, 229, 102, 0.35)",
                  }}
                >
                  Bag · {activeInventory.length}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsInventoryOpen(false);
                    if (!standalone && onRequest2DFallback && viewMode === "3d") {
                      onRequest2DFallback();
                      return;
                    }
                    setViewMode((m) => (m === "3d" ? "2d" : "3d"));
                  }}
                  className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold text-slate-100"
                  style={{
                    backgroundColor: "rgba(255,255,255,0.1)",
                    border: "1px solid rgba(255,255,255,0.14)",
                  }}
                >
                  {viewMode === "3d" ? "2D" : "3D"}
                </button>
                {standalone && (
                  <button
                    type="button"
                    aria-expanded={mobileMenuOpen}
                    onClick={() => setMobileMenuOpen((v) => !v)}
                    className="whitespace-nowrap rounded-full px-2.5 py-1.5 text-xs font-bold text-slate-950"
                    style={{ backgroundColor: biomeConfig.accentHex }}
                  >
                    {mobileMenuOpen ? "Done" : biomeConfig.label}
                  </button>
                )}
              </div>
            </header>

            {/* Collapsible Mobile World/Grade Switcher Drawer */}
            {standalone && mobileMenuOpen && (
              <div
                className="flex flex-col gap-2.5 rounded-2xl p-3 sm:hidden"
                style={{
                  backgroundColor: "rgba(8, 14, 26, 0.95)",
                  border: "1px solid rgba(255, 255, 255, 0.14)",
                }}
              >
                {onGradeChange && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-400">Grade</span>
                    <div className="flex items-center gap-1">
                      {GRADES.map((g) => (
                        <button
                          key={g}
                          type="button"
                          onClick={() => onGradeChange(g)}
                          className="rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor: grade === g ? "#ffffff" : "rgba(255,255,255,0.08)",
                            color: grade === g ? "#090d16" : "#cbd5e1",
                          }}
                        >
                          G{g}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {onBiomeChange && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-400">World</span>
                    <div className="flex items-center gap-1">
                      {BIOME_LIST.map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => onBiomeChange(b.id)}
                          className="rounded-full px-3 py-1 text-xs font-bold"
                          style={{
                            backgroundColor:
                              b.id === biome ? b.accentHex : "rgba(255,255,255,0.08)",
                            color: b.id === biome ? "#041320" : "#cbd5e1",
                          }}
                        >
                          {b.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
          )}

          {/* Toast Notification (Locked Stop or New Gear Unlocked) */}
          {toastState && (
            <div className="pointer-events-none flex justify-center">
              <div
                role="status"
                aria-live="polite"
                data-testid="world-toast"
                className="pointer-events-auto flex items-center gap-2.5 rounded-full px-4 py-2 text-sm font-semibold text-white shadow-lg"
                style={{
                  backgroundColor:
                    toastState.kind === "unlock"
                      ? "rgba(14, 30, 52, 0.96)"
                      : "rgba(24, 24, 27, 0.94)",
                  border:
                    toastState.kind === "unlock"
                      ? "1px solid rgba(255, 229, 102, 0.55)"
                      : "1px solid rgba(212, 212, 216, 0.28)",
                }}
              >
                {toastState.kind === "unlock" ? (
                  <span className="text-base font-bold text-[#ffe566]" aria-hidden="true">
                    ✦
                  </span>
                ) : (
                  <PadlockIcon size={15} />
                )}
                <span>{toastState.message}</span>
                {toastState.kind === "unlock" && !isInventoryOpen && (
                  <button
                    type="button"
                    onClick={handleOpenTrophyBag}
                    className="rounded-full px-2.5 py-0.5 text-xs font-bold text-[#3b2500]"
                    style={{ backgroundColor: "#ffe566" }}
                  >
                    Open Bag
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bottom Controls Area: Event Log (left, standalone) + Collapsible Bottom Action Dock (center) */}
          {openStopIndex === null && !showVictoryModal && (
            <div className="relative flex items-end justify-center">
              {/* Collapsible Standalone Embed Event Log */}
              {standalone && (
                <div className="pointer-events-auto absolute bottom-0 left-0 hidden flex-col items-start gap-2 md:flex">
                  {eventLogOpen && (
                    <div
                      className="w-80 rounded-2xl p-3.5 text-left shadow-xl"
                      style={{
                        backgroundColor: "rgba(8, 14, 26, 0.94)",
                        border: "1px solid rgba(255,255,255,0.14)",
                      }}
                    >
                      <div className="mb-2 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-slate-400">
                        <span>
                          {lastEvent && "type" in lastEvent
                            ? "Last WEAVR_EQUIP_CHANGE"
                            : "Last WorldBlockCompletion"}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEventLogOpen(false)}
                          className="text-slate-300 hover:text-white"
                          aria-label="Close event log"
                        >
                          ✕
                        </button>
                      </div>
                      <pre
                        data-testid="embed-event-log-json"
                        className="font-mono-code max-h-48 overflow-auto whitespace-pre-wrap text-[11px] leading-relaxed text-emerald-300"
                      >
                        {lastEvent
                          ? JSON.stringify(lastEvent, null, 2)
                          : "// Complete a stop or swap gear in\n// Trophy Bag to inspect emitted JSON."}
                      </pre>
                    </div>
                  )}
                  <button
                    type="button"
                    aria-expanded={eventLogOpen}
                    onClick={() => setEventLogOpen((v) => !v)}
                    className="whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-semibold text-slate-200 transition-colors hover:text-white"
                    style={{
                      backgroundColor: "rgba(8, 14, 26, 0.88)",
                      border: "1px solid rgba(255,255,255,0.14)",
                    }}
                  >
                    {eventLogOpen ? "Hide Event Log" : "Embed Event Log"}
                  </button>
                </div>
              )}

              {/* Bottom-Center Collapsible Action Dock */}
              {viewMode === "3d" && (
                <div className="pointer-events-auto flex flex-col items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDockCollapsed((c) => !c)}
                    className="whitespace-nowrap rounded-full px-3 py-1 text-[11px] font-semibold text-slate-300 transition-colors hover:text-white"
                    style={{
                      backgroundColor: "rgba(8, 14, 26, 0.82)",
                      border: "1px solid rgba(255, 255, 255, 0.12)",
                    }}
                  >
                    {dockCollapsed ? "▴ Show Trail Controls" : "▾ Hide Controls"}
                  </button>

                  {!dockCollapsed && (
                    <div
                      className="flex flex-col items-center gap-2.5 rounded-3xl px-4 py-3 shadow-2xl sm:px-5"
                      style={{
                        backgroundColor: "rgba(8, 14, 26, 0.9)",
                        border: "1px solid rgba(255, 255, 255, 0.14)",
                        maxWidth: "min(640px, 94vw)",
                      }}
                    >
                      <div className="flex flex-wrap items-center justify-center gap-3">
                        {/* Waypoint Step Indicators (1..5) */}
                        <div
                          className="flex items-center gap-1.5"
                          role="group"
                          aria-label="Lesson stops"
                        >
                          {blocks.map((block, idx) => {
                            const done = completedSet.has(block.id);
                            const unlocked = isBlockUnlocked(idx, completedIds, blocks);
                            const isCurrent = idx === activeStopIndex && !allCompleted;
                            const face = FACE[block.role];

                            return (
                              <button
                                key={block.id}
                                type="button"
                                onClick={() => handleStopSelection(idx)}
                                aria-label={`Stop ${idx + 1}: ${block.title}${done ? " (completed)" : unlocked ? " (unlocked)" : " (locked)"}`}
                                className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold tabular-nums transition-transform duration-150 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2"
                                style={{
                                  backgroundColor: done
                                    ? face.bg
                                    : isCurrent
                                      ? face.bg
                                      : unlocked
                                        ? "rgba(255,255,255,0.16)"
                                        : "#27272a",
                                  color: done || isCurrent ? face.ink : "#d4d4d8",
                                  border:
                                    idx === parkedStopIndex
                                      ? "2px solid #ffffff"
                                      : "1px solid rgba(255,255,255,0.14)",
                                }}
                              >
                                {done ? (
                                  "✓"
                                ) : unlocked ? (
                                  idx + 1
                                ) : (
                                  <PadlockIcon size={14} />
                                )}
                              </button>
                            );
                          })}
                        </div>

                        {/* Single High-Contrast Primary CTA */}
                        <button
                          type="button"
                          disabled={isMoving}
                          onClick={handlePrimaryAction}
                          className="max-w-[300px] truncate whitespace-nowrap rounded-full px-5 py-2.5 text-sm font-bold transition-transform duration-150 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-70 focus-visible:outline-2 focus-visible:outline-offset-2"
                          style={{
                            backgroundColor: allCompleted
                              ? "#48e29a"
                              : FACE[activeBlock?.role ?? "start"].bg,
                            color: allCompleted
                              ? "#04301a"
                              : FACE[activeBlock?.role ?? "start"].ink,
                          }}
                        >
                          {primaryCtaLabel}
                        </button>
                      </div>

                      <p className="text-[11px] font-medium text-slate-400">
                        Drag slightly to look around · Click glowing stops or press Enter
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Slide-Over 5-Slot Trophy Bag Drawer (Live 3D Turn-to-Face Preview) */}
      {!showTitle && isInventoryOpen && (
        <InventoryDrawer
          inventory={activeInventory}
          showingBack={showingBackCape}
          flushTop={hideTopBar}
          onToggleSpin={() => setShowingBackCape((b) => !b)}
          onToggleEquip={handleToggleEquip}
          onUnequipAll={handleUnequipAll}
          onClose={() => setIsInventoryOpen(false)}
        />
      )}

      {/* 2D Pop-Out Lesson Activity Modal (Host override or built-in LessonOverlay) */}
      {openBlock && openStopIndex !== null &&
        (renderBlockOverlay ? (
          renderBlockOverlay({
            block: openBlock,
            stopIndex: openStopIndex,
            onComplete: handleBlockComplete,
            onClose: () => setOpenStopIndex(null),
          })
        ) : (
          <LessonOverlay
            block={openBlock}
            biome={biome}
            standalone={standalone}
            stopIndex={openStopIndex}
            totalStops={blocks.length}
            blocks={blocks}
            completedIds={completedIds}
            onComplete={handleBlockComplete}
            onClose={() => setOpenStopIndex(null)}
          />
        ))}

      {/* Trail Complete Mastery Summary Modal */}
      {showVictoryModal && (
        <div
          className="absolute inset-0 z-40 flex items-center justify-center p-4"
          style={{ backgroundColor: "rgba(5, 8, 16, 0.78)" }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="trail-complete-title"
        >
          <div
            className="animate-weavr-card w-full max-w-[440px] rounded-[1.5rem] p-7 text-center shadow-2xl"
            style={{
              backgroundColor: "#0e1628",
              border: `1.5px solid ${biomeConfig.accentHex}`,
            }}
          >
            <p
              className="text-xs font-bold uppercase tracking-[0.16em]"
              style={{ color: "#48e29a" }}
            >
              ✦ Trail Complete ✦
            </p>
            <h2
              id="trail-complete-title"
              className="font-display mt-2 text-3xl font-semibold text-white"
            >
              Way to go, {student.firstName}!
            </h2>
            <p className="mt-2 text-sm text-slate-300">
              You finished all {blocks.length} stops on {lessonTitle}.
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2.5">
              <div
                className="rounded-2xl p-3"
                style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
              >
                <p className="text-xl font-bold tabular-nums text-emerald-300">
                  {completedIds.length}/{blocks.length}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                  Stops Done
                </p>
              </div>
              <div
                className="rounded-2xl p-3"
                style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
              >
                <p className="text-xl font-bold tabular-nums text-sky-300">
                  {Math.max(blocks.length, sessionStats.totalAttempts)}
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                  Checks
                </p>
              </div>
              <div
                className="rounded-2xl p-3"
                style={{ backgroundColor: "rgba(255,255,255,0.06)" }}
              >
                <p className="text-xl font-bold tabular-nums text-amber-300">
                  {Math.max(1, sessionStats.totalDurationSec)}s
                </p>
                <p className="mt-0.5 text-[11px] font-semibold text-slate-400">
                  Time
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
              <button
                type="button"
                onClick={() => setShowVictoryModal(false)}
                className="flex-1 rounded-full px-4 py-3 text-sm font-bold text-slate-200 transition-colors hover:bg-white/10"
                style={{ border: "1px solid rgba(255,255,255,0.18)" }}
              >
                Explore World
              </button>
              {onResetProgress && (
                <button
                  type="button"
                  data-start="true"
                  onClick={() => {
                    setShowVictoryModal(false);
                    setSessionStats({ totalAttempts: 0, totalDurationSec: 0 });
                    onResetProgress();
                  }}
                  className="flex-1 rounded-full px-4 py-3 text-sm font-bold text-[#3b2500] transition-transform active:scale-[0.98]"
                  style={{ backgroundColor: FACE.start.bg }}
                >
                  Replay Trail
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
