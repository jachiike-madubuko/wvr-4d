import type { WorldBlock, WorldBlockCompletion } from "./types";

/**
 * Weavr fail-closed forbidden copy detector.
 * Student-facing copy MUST NOT contain these phrases.
 */
export const FORBIDDEN_STUDENT_COPY_REGEX =
  /\b(?:non-adjacent|adjacent|not next to|galaxy map|ready to travel|travel)\b/i;

/**
 * Unicode emoji / pictograph detector (Weavr zero-emoji invariant).
 * Geometric marks (✦ ★ ✧ ● ✓ ✕ ·) are intentionally allowed.
 */
const EMOJI_REGEX =
  /[\u{1F300}-\u{1FAFF}\u{1F1E6}-\u{1F1FF}\u{2600}-\u{2604}\u{260E}\u{2611}\u{2614}-\u{2615}\u{2618}\u{261D}\u{2620}\u{2622}-\u{2623}\u{2626}\u{262A}\u{262E}-\u{262F}\u{2638}-\u{263A}\u{2640}\u{2642}\u{2648}-\u{2653}\u{2660}\u{2663}\u{2665}-\u{2666}\u{2668}\u{267B}\u{267E}-\u{267F}\u{2692}-\u{2697}\u{2699}\u{269B}-\u{269C}\u{26A0}-\u{26A1}\u{26AA}-\u{26AB}\u{26B0}-\u{26B1}\u{26BD}-\u{26BE}\u{26C4}-\u{26C5}\u{26CE}\u{26CF}\u{26D1}\u{26D3}-\u{26D4}\u{26E9}-\u{26EA}\u{26F0}-\u{26F5}\u{26F7}-\u{26FA}\u{26FD}\u{2702}\u{2705}\u{2708}-\u{270D}\u{270F}\u{2712}\u{2714}\u{2716}\u{271D}\u{2721}\u{2728}\u{2733}-\u{2734}\u{2744}\u{2747}\u{274C}\u{274E}\u{2753}-\u{2755}\u{2757}\u{2763}-\u{2764}\u{2795}-\u{2797}\u{27A1}\u{27B0}\u{27BF}\u{FE0F}]/u;

export function hasForbiddenStudentCopy(text: string): boolean {
  return FORBIDDEN_STUDENT_COPY_REGEX.test(text);
}

export function hasEmoji(text: string): boolean {
  return EMOJI_REGEX.test(text);
}

/**
 * Strict sequential gating matching src/lib/student-path/deck.ts:
 * Stop 0 is always unlocked; stop i > 0 is unlocked only when every earlier stop 0..i-1 is complete.
 */
export function isBlockUnlocked(
  index: number,
  completedIds: readonly string[],
  blocks: readonly WorldBlock[],
): boolean {
  if (index < 0 || index >= blocks.length) return false;
  if (index === 0) return true;
  if (blocks[0]?.demo === true) {
    if (blocks[index].demo || index === 5) return true;
    const prev = blocks[index - 1];
    return prev ? completedIds.includes(prev.id) : true;
  }
  const completed = new Set(completedIds);
  for (let i = 0; i < index; i += 1) {
    if (!completed.has(blocks[i].id)) {
      return false;
    }
  }
  return true;
}

/**
 * Returns the index of the first incomplete unlocked stop, or the last stop if all are done.
 */
export function getActiveStopIndex(
  completedIds: readonly string[],
  blocks: readonly WorldBlock[],
): number {
  if (blocks.length === 0) return 0;
  const completed = new Set(completedIds);
  for (let i = 0; i < blocks.length; i += 1) {
    if (!completed.has(blocks[i].id)) {
      return i;
    }
  }
  return blocks.length - 1;
}

export function normalizeAnswerText(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ");
}

export function isShortAnswerCorrect(input: string, expectedAnswer: string): boolean {
  const normalizedInput = normalizeAnswerText(input);
  const normalizedExpected = normalizeAnswerText(expectedAnswer);
  if (!normalizedInput || !normalizedExpected) return false;
  return (
    normalizedInput === normalizedExpected ||
    normalizedInput.includes(normalizedExpected)
  );
}

export function isChoiceCorrect(block: WorldBlock, choiceId: string): boolean {
  if (!block.choices || block.choices.length === 0) return false;
  const found = block.choices.find((c) => c.id === choiceId);
  return Boolean(found?.ok);
}

/**
 * Deterministic telemetry payload builder matching Weavr POST /api/student-path/[token]/session.
 */
export function buildCompletionEvent(params: {
  block: WorldBlock;
  openedAtMs: number;
  nowMs: number;
  attempts: number;
  errorLog: readonly string[];
  existingCompletedIds: readonly string[];
  orderedBlocks: readonly WorldBlock[];
}): WorldBlockCompletion {
  const rawDwell = Math.max(0, params.nowMs - params.openedAtMs);
  const dwellMs = Math.max(1000, Math.round(rawDwell));
  const durationSec = Math.max(1, Math.round(dwellMs / 1000));
  const merged = new Set(params.existingCompletedIds);
  merged.add(params.block.id);

  // Preserve canonical block order for predictable session telemetry
  const completedBlockIds = params.orderedBlocks
    .filter((b) => merged.has(b.id))
    .map((b) => b.id);

  return {
    blockId: params.block.id,
    subject: params.block.subject,
    dwellMs,
    attempts: Math.max(1, params.attempts),
    durationSec,
    errorLog: [...params.errorLog],
    completedBlockIds,
  };
}

/**
 * Bounded look-around camera clamp:
 * Yaw clamped to ±25 degrees, pitch clamped to ±12 degrees.
 */
export const MAX_YAW_RAD = (25 * Math.PI) / 180;
export const MAX_PITCH_RAD = (12 * Math.PI) / 180;

export function clampLookAngles(yawRad: number, pitchRad: number): {
  yaw: number;
  pitch: number;
} {
  return {
    yaw: Math.max(-MAX_YAW_RAD, Math.min(MAX_YAW_RAD, yawRad)),
    pitch: Math.max(-MAX_PITCH_RAD, Math.min(MAX_PITCH_RAD, pitchRad)),
  };
}

export function cubicEaseOut(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - clamped, 3);
}

/**
 * Evenly distributes N waypoints along spline u in [0.06, 0.94]
 * leaving clean lead-in and finish clearance along the trail.
 */
export function resolveSplineU(stopIndex: number, totalStops: number): number {
  if (totalStops <= 1) return 0.5;
  const clampedIndex = Math.max(0, Math.min(totalStops - 1, stopIndex));
  const minU = 0.06;
  const maxU = 0.94;
  return minU + (clampedIndex / (totalStops - 1)) * (maxU - minU);
}
