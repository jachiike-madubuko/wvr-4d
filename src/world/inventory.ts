import type {
  BlockSubject,
  CollectibleSlot,
  EquipChangeEvent,
  EquippedLoadout,
  InventoryItemRecord,
} from "./types";

export const SLOTS = ["head", "back", "body", "feet", "hands"] as const;

export const SLOT_LABEL: Record<CollectibleSlot, string> = {
  head: "Head",
  back: "Back (capes)",
  body: "Body",
  feet: "Feet",
  hands: "Hands",
};

export interface CollectibleVariantMeta {
  variant: string;
  label: string;
  primaryHex: string;
  trimHex: string;
  mnemonic: string;
}

export interface CollectibleCatalogItem {
  itemId: string;
  name: string;
  slot: CollectibleSlot;
  primaryHex: string;
  trimHex: string;
  mnemonic: string;
  variants?: readonly CollectibleVariantMeta[];
}

export interface CollectibleTileEntry {
  key: string;
  itemId: string;
  variant: string;
  slot: CollectibleSlot;
  displayName: string;
  primaryHex: string;
  trimHex: string;
  mnemonic: string;
}

/**
 * Exact Weavr 8-item / 5-slot collectible catalog.
 * Synced 1:1 across 2D Trophy Bag SVGs and 3D procedural avatar mounts.
 */
export const COLLECTIBLE_CATALOG: readonly CollectibleCatalogItem[] = [
  {
    itemId: "helmet_01",
    name: "Number Helmet",
    slot: "head",
    primaryHex: "#1d4ed8",
    trimHex: "#38bdf8",
    mnemonic: "Mastered 10s addition",
  },
  {
    itemId: "visor_comeback",
    name: "Comeback Visor",
    slot: "head",
    primaryHex: "#38bdf8",
    trimHex: "#fbbf24",
    mnemonic: "Kept going after 3 misses",
  },
  {
    itemId: "cape_social",
    name: "Social Cape",
    slot: "back",
    primaryHex: "#dc2626",
    trimHex: "#fca5a5",
    mnemonic: "Put spaceflight events in order",
    variants: [
      {
        variant: "red",
        label: "Red",
        primaryHex: "#dc2626",
        trimHex: "#fca5a5",
        mnemonic: "Put spaceflight events in order",
      },
      {
        variant: "gold",
        label: "Gold",
        primaryHex: "#d97706",
        trimHex: "#fde047",
        mnemonic: "Matched landmarks to their countries",
      },
      {
        variant: "teal",
        label: "Teal",
        primaryHex: "#0d9488",
        trimHex: "#5eead4",
        mnemonic: "Put a day of school in time order",
      },
    ],
  },
  {
    itemId: "badge_science",
    name: "Planet Badge",
    slot: "body",
    primaryHex: "#38bdf8",
    trimHex: "#fde047",
    mnemonic: "Matched the planets to their names",
  },
  {
    itemId: "star_traveler",
    name: "Traveler Star",
    slot: "body",
    primaryHex: "#fbbf24",
    trimHex: "#fef08a",
    mnemonic: "Traveled to a new galaxy",
  },
  {
    itemId: "boots_streak",
    name: "Streak Boots",
    slot: "feet",
    primaryHex: "#f97316",
    trimHex: "#fde047",
    mnemonic: "Answered 3 in a row on the first try",
  },
  {
    itemId: "gloves_ela",
    name: "Word Gloves",
    slot: "hands",
    primaryHex: "#8b5cf6",
    trimHex: "#ddd6fe",
    mnemonic: "Mastered sight words",
  },
  {
    itemId: "brush_art",
    name: "Art Brush",
    slot: "hands",
    primaryHex: "#f59e0b",
    trimHex: "#ec4899",
    mnemonic: "Filled the planet with the right colors",
  },
];

export function itemKey(itemId: string, variant = ""): string {
  return `${itemId}:${variant}`;
}

/**
 * Flattened list of all 10 variant-keyed collectible tiles across the 5 slots.
 */
export const COLLECTIBLE_TILES: readonly CollectibleTileEntry[] = COLLECTIBLE_CATALOG.flatMap(
  (item) => {
    if (item.variants && item.variants.length > 0) {
      return item.variants.map((v) => ({
        key: itemKey(item.itemId, v.variant),
        itemId: item.itemId,
        variant: v.variant,
        slot: item.slot,
        displayName: `${item.name} · ${v.label}`,
        primaryHex: v.primaryHex,
        trimHex: v.trimHex,
        mnemonic: v.mnemonic,
      }));
    }
    return [
      {
        key: itemKey(item.itemId, ""),
        itemId: item.itemId,
        variant: "",
        slot: item.slot,
        displayName: item.name,
        primaryHex: item.primaryHex,
        trimHex: item.trimHex,
        mnemonic: item.mnemonic,
      },
    ];
  },
);

export function getCollectibleTile(
  itemId: string,
  variant = "",
): CollectibleTileEntry | undefined {
  return COLLECTIBLE_TILES.find((t) => t.itemId === itemId && t.variant === variant);
}

/**
 * Initial Cosmo seed: 5 owned collectibles (3 equipped, 2 ready to swap immediately).
 * The remaining 5 collectibles unlock one per completed block (Stops 1..5) during the demo.
 */
export const INITIAL_INVENTORY: readonly InventoryItemRecord[] = [
  {
    itemId: "helmet_01",
    variant: "",
    slot: "head",
    equipped: true,
    recallNote: "Mastered 10s addition",
  },
  {
    itemId: "cape_social",
    variant: "red",
    slot: "back",
    equipped: true,
    recallNote: "Put spaceflight events in order",
  },
  {
    itemId: "cape_social",
    variant: "gold",
    slot: "back",
    equipped: false,
    recallNote: "Matched landmarks to their countries",
  },
  {
    itemId: "badge_science",
    variant: "",
    slot: "body",
    equipped: false,
    recallNote: "Matched the planets to their names",
  },
  {
    itemId: "boots_streak",
    variant: "",
    slot: "feet",
    equipped: true,
    recallNote: "Answered 3 in a row on the first try",
  },
];

/**
 * Topic-related demo reward granted after EACH completed lesson block (Stops 1..5),
 * so students watch their equippable 3D + 2D Trophy Bag grow after every single stop.
 */
export const STOP_REWARD_MAP: Record<
  BlockSubject,
  { itemId: string; variant: string; slot: CollectibleSlot; topicNote: string }
> = {
  hook: {
    itemId: "cape_social",
    variant: "teal",
    slot: "back",
    topicNote: "Put the opening story moments in order",
  },
  ela: {
    itemId: "gloves_ela",
    variant: "",
    slot: "hands",
    topicNote: "Mastered reading & sight word clues",
  },
  art: {
    itemId: "brush_art",
    variant: "",
    slot: "hands",
    topicNote: "Split shapes and visual patterns cleanly",
  },
  math: {
    itemId: "visor_comeback",
    variant: "",
    slot: "head",
    topicNote: "Solved the number mission",
  },
  science: {
    itemId: "star_traveler",
    variant: "",
    slot: "body",
    topicNote: "Solved the final science discovery",
  },
};

/**
 * Pure helper: derives a strictly valid EquippedLoadout (at most 1 equipped item per slot).
 */
export function loadoutFromInventory(
  records: readonly InventoryItemRecord[],
): EquippedLoadout {
  const loadout: EquippedLoadout = {};
  for (const rec of records) {
    if (!rec.equipped) continue;
    if (loadout[rec.slot]) continue; // enforce <= 1 equipped per slot
    loadout[rec.slot] = { itemId: rec.itemId, variant: rec.variant };
  }
  return loadout;
}

/**
 * Pure helper: toggles equip state for an owned (itemId, variant).
 * - If currently equipped, unequips it (slot becomes empty).
 * - If owned & unequipped, equips it and unequips any other item in the same slot.
 * - If not owned (locked), returns records unchanged.
 */
export function toggleEquipItem(
  records: readonly InventoryItemRecord[],
  itemId: string,
  variant = "",
): InventoryItemRecord[] {
  const target = records.find((r) => r.itemId === itemId && r.variant === variant);
  if (!target) {
    return [...records];
  }

  const nextEquipped = !target.equipped;
  return records.map((rec) => {
    if (rec.itemId === itemId && rec.variant === variant) {
      return { ...rec, equipped: nextEquipped };
    }
    if (nextEquipped && rec.slot === target.slot && rec.equipped) {
      return { ...rec, equipped: false };
    }
    return rec;
  });
}

/**
 * Pure helper: unequips all owned items without removing them from inventory.
 */
export function unequipAllItems(
  records: readonly InventoryItemRecord[],
): InventoryItemRecord[] {
  return records.map((rec) => (rec.equipped ? { ...rec, equipped: false } : rec));
}

/**
 * Pure helper: unlocks the topic-related collectible reward for a completed stop subject
 * if it is not already owned. Returns both the updated inventory and the newly unlocked tile (if any).
 */
export function unlockRewardForSubject(
  records: readonly InventoryItemRecord[],
  subject: BlockSubject,
): {
  nextInventory: InventoryItemRecord[];
  unlockedTile: CollectibleTileEntry | null;
} {
  const reward = STOP_REWARD_MAP[subject];
  if (!reward) {
    return { nextInventory: [...records], unlockedTile: null };
  }

  const alreadyOwned = records.some(
    (r) => r.itemId === reward.itemId && r.variant === reward.variant,
  );
  if (alreadyOwned) {
    return { nextInventory: [...records], unlockedTile: null };
  }

  const tile = getCollectibleTile(reward.itemId, reward.variant) ?? null;
  const newRecord: InventoryItemRecord = {
    itemId: reward.itemId,
    variant: reward.variant,
    slot: reward.slot,
    equipped: false,
    recallNote: tile?.mnemonic ?? reward.topicNote,
  };

  return {
    nextInventory: [...records, newRecord],
    unlockedTile: tile,
  };
}

export function countEquippedSlots(loadout: EquippedLoadout): number {
  return SLOTS.reduce((acc, slot) => (loadout[slot] ? acc + 1 : acc), 0);
}

export function buildEquipChangeEvent(loadout: EquippedLoadout): EquipChangeEvent {
  return {
    type: "WEAVR_EQUIP_CHANGE",
    loadout,
    equippedCount: countEquippedSlots(loadout),
  };
}

/**
 * Formats seconds as M:SS for the Video Hook watch controls.
 */
export function formatClock(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? "0" : ""}${secs}`;
}
