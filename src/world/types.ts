import type { ComponentType, ReactNode } from "react";

export type BlockRole = "start" | "try" | "check" | "next";
export type BlockSubject = "hook" | "ela" | "art" | "math" | "science";
export type BiomeId = "space" | "bugs" | "sports";
export type SportsBallMode = "soccer" | "basketball";
export type GradeLevel = "2" | "3" | "4";
export type LocomotionMode = "hover_glide" | "micro_stroll" | "ball_dribble";

export type WorldBlockKind =
  | "text.question"
  | "video.story"
  | "image.draw"
  | "image.art"
  | "riddle"
  | "pbl.manipulative"
  | "text.read"
  | "text.write"
  | "game.brain"
  | "placeholder";

export interface ProblemChoice {
  id: string;
  text: string;
  ok?: boolean;
}

export interface StoryFrame {
  atSec: number;
  caption: string;
}

export interface WorldBlock {
  id: string;
  role: BlockRole;
  kind: WorldBlockKind;
  subject: BlockSubject;
  standardCode?: string;
  objective?: string;
  title: string;
  instr: string;
  cta: string;
  dur?: number;
  videoId?: string;
  videoSrc?: string;
  storyFrames?: StoryFrame[];
  passage?: string[];
  choices?: ProblemChoice[];
  /** Optional short-answer mode for standard Problem & Answer blocks */
  expectedAnswer?: string;
  answerPlaceholder?: string;
  clues?: string[];
  target?: number;
  riddle?: { clues: string[]; answer: string };
  demo?: boolean;
}

export type CollectibleSlot = "head" | "back" | "body" | "feet" | "hands";

export interface InventoryItemRecord {
  itemId: string;
  variant: string; // "" | "red" | "gold" | "teal"
  slot: CollectibleSlot;
  equipped: boolean;
  recallNote?: string;
}

export type EquippedLoadout = Partial<
  Record<CollectibleSlot, { itemId: string; variant: string }>
>;

export interface EquipChangeEvent {
  type: "WEAVR_EQUIP_CHANGE";
  loadout: EquippedLoadout;
  equippedCount: number;
}

export interface WorldStudent {
  id: string;
  /** First name ONLY (Weavr fail-closed invariant) */
  firstName: string;
}

export interface WorldAvatarEquippedSlot {
  itemId: string;
  variant: string;
}

export interface WorldAvatarAppearance {
  face: string;
  hair: string;
  shirt: string;
  ringColor: string;
  equipped?: Partial<
    Record<CollectibleSlot, WorldAvatarEquippedSlot | string>
  >;
}

export interface WorldBlockCompletion {
  blockId: string;
  subject: BlockSubject;
  dwellMs: number;
  attempts: number;
  durationSec: number;
  errorLog: string[];
  completedBlockIds: string[];
}

export interface StudentWorldProps {
  student: WorldStudent;
  avatar: WorldAvatarAppearance;
  biome: BiomeId;
  sportsBallMode?: SportsBallMode;
  grade?: GradeLevel;
  lessonTitle: string;
  blocks: WorldBlock[];
  completedIds: string[];
  inventory?: InventoryItemRecord[];
  onBlockComplete: (event: WorldBlockCompletion) => void | Promise<void>;
  onEquipChange?: (
    nextLoadout: EquippedLoadout,
    nextInventory: InventoryItemRecord[],
  ) => void;
  onBlockOpen?: (blockId: string) => void;
  onLockedTap?: (blockId: string) => void;
  onRequest2DFallback?: () => void;
  /** Hide built-in top header when embedded under Weavr's own navbar (shows floating Trophy Bag + Mute pills only) */
  hideTopBar?: boolean;
  /** Optional host renderer for active lesson block overlays (defaults to built-in LessonOverlay) */
  renderBlockOverlay?: (ctx: {
    block: WorldBlock;
    stopIndex: number;
    onComplete: (event: WorldBlockCompletion) => void;
    onClose: () => void;
  }) => ReactNode;
  /** Standalone demo preview controls (hidden when embedded in Weavr host) */
  standalone?: boolean;
  onBiomeChange?: (biome: BiomeId) => void;
  onGradeChange?: (grade: GradeLevel) => void;
  onSportsBallModeChange?: (mode: SportsBallMode) => void;
  onResetProgress?: () => void;
}

export interface BiomeConfig {
  id: BiomeId;
  label: string;
  worldSubtitle: string;
  accentHex: string;
  skyTopHex: string;
  skyBottomHex: string;
  fogHex: string;
  fogNear: number;
  fogFar: number;
  groundHex: string;
  pathHex: string;
  cameraHeight: number;
  cameraFollowDist: number;
  cameraLookAhead: number;
  locomotion: LocomotionMode;
  hemiSkyHex: string;
  hemiGroundHex: string;
  ambientLightIntensity: number;
  sunHex: string;
  sunIntensity: number;
  sunPosition: [number, number, number];
  pathControlPoints: [number, number, number][];
}

export interface RoleFaceToken {
  bg: string;
  ink: string;
  kicker: string;
  accentBorder: string;
}

export const FACE: Record<BlockRole, RoleFaceToken> = {
  start: {
    bg: "#ffe566",
    ink: "#3b2500",
    kicker: "Start",
    accentBorder: "rgba(59, 37, 0, 0.22)",
  },
  try: {
    bg: "#6ec8ff",
    ink: "#04233a",
    kicker: "Try",
    accentBorder: "rgba(4, 35, 58, 0.22)",
  },
  check: {
    bg: "#7dffb3",
    ink: "#04301a",
    kicker: "Check",
    accentBorder: "rgba(4, 48, 26, 0.22)",
  },
  next: {
    bg: "#e4a7ff",
    ink: "#2a0840",
    kicker: "Next",
    accentBorder: "rgba(42, 8, 64, 0.22)",
  },
};

export interface BlockActivityProps {
  block: WorldBlock;
  face: RoleFaceToken;
  biome: BiomeId;
  standalone: boolean;
  alreadyCompleted: boolean;
  onValidityChange: (canSubmit: boolean) => void;
  onAttemptRecorded: (isCorrect: boolean, wrongDetail?: string) => void;
  onRequestSubmit: () => void;
}

export type BlockActivityComponent = ComponentType<BlockActivityProps>;
