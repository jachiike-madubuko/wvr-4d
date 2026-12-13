export { StudentWorldView } from "./StudentWorldView";
export { WorldCanvas } from "./WorldCanvas";
export { LessonOverlay } from "./LessonOverlay";
export { Blocks2DFallback } from "./Blocks2DFallback";
export { InventoryDrawer } from "./InventoryDrawer";
export { CollectibleSvg } from "./components/CollectibleSvg";
export { BIOMES, BIOME_LIST, mapPackIdToBiome } from "./biomes";
export {
  registerBlockRenderer,
  getBlockRenderer,
  listRegisteredBlockKinds,
} from "./blocks/registry";
export { ProblemAnswerActivity } from "./blocks/ProblemAnswerActivity";
export { VideoHookActivity } from "./blocks/VideoHookActivity";
export {
  SLOTS,
  SLOT_LABEL,
  COLLECTIBLE_CATALOG,
  COLLECTIBLE_TILES,
  INITIAL_INVENTORY,
  STOP_REWARD_MAP,
  loadoutFromInventory,
  toggleEquipItem,
  unequipAllItems,
  unlockRewardForSubject,
  countEquippedSlots,
  buildEquipChangeEvent,
  formatClock,
} from "./inventory";
export {
  isBlockUnlocked,
  getActiveStopIndex,
  isChoiceCorrect,
  isShortAnswerCorrect,
  buildCompletionEvent,
  clampLookAngles,
  cubicEaseOut,
  resolveSplineU,
  hasForbiddenStudentCopy,
  hasEmoji,
} from "./logic";
export { composeLessonDeck, DEMO_AVATAR, DEMO_STUDENT, GRADE_LABELS } from "./fixtures";
export * from "./types";
