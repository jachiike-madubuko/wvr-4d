import assert from "node:assert/strict";
import test from "node:test";
import { BIOMES, mapPackIdToBiome } from "./biomes";
import { composeLessonDeck, DEMO_STUDENT } from "./fixtures";
import {
  buildEquipChangeEvent,
  COLLECTIBLE_TILES,
  countEquippedSlots,
  formatClock,
  INITIAL_INVENTORY,
  loadoutFromInventory,
  SLOT_LABEL,
  SLOTS,
  toggleEquipItem,
  unequipAllItems,
  unlockRewardForSubject,
} from "./inventory";
import {
  buildCompletionEvent,
  clampLookAngles,
  cubicEaseOut,
  getActiveStopIndex,
  hasEmoji,
  hasForbiddenStudentCopy,
  isBlockUnlocked,
  isChoiceCorrect,
  isShortAnswerCorrect,
  MAX_PITCH_RAD,
  MAX_YAW_RAD,
  resolveSplineU,
} from "./logic";
import type { BiomeId, BlockSubject, GradeLevel } from "./types";

test("sequential lock gating unlocks only stop 0 initially and unlocks stops strictly in order", () => {
  const { blocks } = composeLessonDeck("2", "space");
  assert.equal(isBlockUnlocked(0, [], blocks), true);
  assert.equal(isBlockUnlocked(1, [], blocks), false);
  assert.equal(isBlockUnlocked(2, ["hook"], blocks), false);
  assert.equal(isBlockUnlocked(1, ["hook"], blocks), true);
  // Skipping stop 1 must not unlock stop 2
  assert.equal(isBlockUnlocked(2, ["hook", "art"], blocks), false);
  assert.equal(isBlockUnlocked(2, ["hook", "ela"], blocks), true);
  assert.equal(getActiveStopIndex(["hook", "ela"], blocks), 2);
});

test("Weavr 11-block demo deck unlocks stops 0..5 initially and gates stops 6..10 sequentially", () => {
  const base5 = composeLessonDeck("2", "space").blocks;
  const demoDeck = Array.from({ length: 11 }, (_, idx) => {
    const template = base5[idx % base5.length];
    return {
      ...template,
      id: `stop-${idx}`,
      demo: idx < 5,
    };
  });

  // Stops 0..5 all start unlocked even with zero completions
  for (let i = 0; i <= 5; i += 1) {
    assert.equal(isBlockUnlocked(i, [], demoDeck), true, `stop ${i} should start unlocked`);
  }
  // Stops 6..10 start locked
  for (let i = 6; i <= 10; i += 1) {
    assert.equal(isBlockUnlocked(i, [], demoDeck), false, `stop ${i} should start locked`);
  }

  // Completing stop 5 unlocks stop 6 while stops 7..10 stay locked
  assert.equal(isBlockUnlocked(6, ["stop-5"], demoDeck), true);
  assert.equal(isBlockUnlocked(7, ["stop-5"], demoDeck), false);

  // Completing stop 6 unlocks stop 7; out-of-bounds stays false
  assert.equal(isBlockUnlocked(7, ["stop-5", "stop-6"], demoDeck), true);
  assert.equal(isBlockUnlocked(8, ["stop-5", "stop-6"], demoDeck), false);
  assert.equal(isBlockUnlocked(-1, [], demoDeck), false);
  assert.equal(isBlockUnlocked(11, ["stop-10"], demoDeck), false);
});

test("problem and answer evaluators validate choices and normalized short answers", () => {
  const { blocks } = composeLessonDeck("2", "space");
  const elaBlock = blocks[1];
  assert.equal(isChoiceCorrect(elaBlock, "a"), true);
  assert.equal(isChoiceCorrect(elaBlock, "b"), false);

  const scienceBlock = blocks[4];
  assert.ok(scienceBlock.expectedAnswer);
  assert.equal(isShortAnswerCorrect("  Window! ", scienceBlock.expectedAnswer), true);
  assert.equal(isShortAnswerCorrect("a cabin window", scienceBlock.expectedAnswer), true);
  assert.equal(isShortAnswerCorrect("rocket", scienceBlock.expectedAnswer), false);
});

test("buildCompletionEvent produces Weavr session-compatible telemetry payload", () => {
  const { blocks } = composeLessonDeck("2", "space");
  const event = buildCompletionEvent({
    block: blocks[1],
    openedAtMs: 10000,
    nowMs: 29240,
    attempts: 2,
    errorLog: ["planet"],
    existingCompletedIds: ["hook"],
    orderedBlocks: blocks,
  });

  assert.deepEqual(event, {
    blockId: "ela",
    subject: "ela",
    dwellMs: 19240,
    attempts: 2,
    durationSec: 19,
    errorLog: ["planet"],
    completedBlockIds: ["hook", "ela"],
  });

  // Clamps sub-second dwell to minimum 1000ms
  const fastEvent = buildCompletionEvent({
    block: blocks[0],
    openedAtMs: 5000,
    nowMs: 5150,
    attempts: 1,
    errorLog: [],
    existingCompletedIds: [],
    orderedBlocks: blocks,
  });
  assert.equal(fastEvent.dwellMs, 1000);
  assert.equal(fastEvent.durationSec, 1);
});

test("camera look clamp and spline placement stay strictly bounded", () => {
  const clampedHigh = clampLookAngles(2.5, 1.5);
  assert.equal(clampedHigh.yaw, MAX_YAW_RAD);
  assert.equal(clampedHigh.pitch, MAX_PITCH_RAD);

  const clampedLow = clampLookAngles(-2.5, -1.5);
  assert.equal(clampedLow.yaw, -MAX_YAW_RAD);
  assert.equal(clampedLow.pitch, -MAX_PITCH_RAD);

  assert.equal(cubicEaseOut(0), 0);
  assert.equal(cubicEaseOut(1), 1);
  assert.ok(cubicEaseOut(0.5) > 0.5);

  const u0 = resolveSplineU(0, 5);
  const u4 = resolveSplineU(4, 5);
  assert.ok(u0 > 0 && u0 < u4 && u4 < 1);
});

test("all Grade x Biome curriculum decks uphold Video Hook & Weavr fail-closed invariants", () => {
  const grades: GradeLevel[] = ["2", "3", "4"];
  const biomes: BiomeId[] = ["space", "bugs", "sports"];

  assert.equal(hasEmoji(DEMO_STUDENT.firstName), false);
  assert.equal(hasForbiddenStudentCopy(DEMO_STUDENT.firstName), false);

  for (const grade of grades) {
    const coreIds = composeLessonDeck(grade, "space").blocks.map((b) => b.id);
    for (const biome of biomes) {
      const deck = composeLessonDeck(grade, biome);
      assert.equal(deck.blocks.length, 5, `Grade ${grade} ${biome} must have 5 stops`);
      assert.deepEqual(
        deck.blocks.map((b) => b.id),
        coreIds,
        "Academic core block IDs must stay identical across biomes",
      );

      assert.equal(hasEmoji(deck.lessonTitle), false);
      assert.equal(hasForbiddenStudentCopy(deck.lessonTitle), false);

      // Stop 1 must be a configured Video Hook
      const hook = deck.blocks[0];
      assert.equal(hook.kind, "video.story");
      assert.ok((hook.storyFrames?.length ?? 0) === 3);
      if (biome === "space") {
        assert.equal(hook.dur, 186);
        assert.equal(hook.videoId, "W_B2UZ_ZoxU");
        assert.ok(hook.videoSrc?.includes("youtube-nocookie.com/embed/W_B2UZ_ZoxU"));
      } else {
        assert.equal(hook.dur, 60);
        assert.equal(hook.videoSrc, undefined);
      }

      for (const block of deck.blocks) {
        const textFields = [
          block.title,
          block.instr,
          block.cta,
          ...(block.passage ?? []),
          ...(block.clues ?? []),
          ...(block.storyFrames?.map((f) => f.caption) ?? []),
          ...(block.choices?.map((c) => c.text) ?? []),
        ];
        for (const text of textFields) {
          assert.equal(
            hasEmoji(text),
            false,
            `Unexpected emoji in G${grade}/${biome}/${block.id}: ${text}`,
          );
          assert.equal(
            hasForbiddenStudentCopy(text),
            false,
            `Forbidden student copy in G${grade}/${biome}/${block.id}: ${text}`,
          );
        }

        if (block.kind === "video.story") {
          assert.ok((block.dur ?? 0) >= 60);
          assert.ok((block.storyFrames?.length ?? 0) >= 3);
        } else {
          const hasValidChoice = Boolean(block.choices?.some((c) => c.ok));
          const hasExpectedShort = Boolean(block.expectedAnswer?.trim());
          assert.ok(
            hasValidChoice || hasExpectedShort,
            `Stop ${grade}/${biome}/${block.id} has no valid answer`,
          );
        }
      }
    }
  }
});

test("5-slot equippable inventory enforces <= 1 equipped per slot and unlocks topic gear after every stop", () => {
  // Initial Cosmo seed: 5 owned, 3 equipped (helmet_01, cape_social:red, boots_streak)
  assert.equal(INITIAL_INVENTORY.length, 5);
  const initialLoadout = loadoutFromInventory(INITIAL_INVENTORY);
  assert.equal(countEquippedSlots(initialLoadout), 3);
  assert.deepEqual(initialLoadout.head, { itemId: "helmet_01", variant: "" });
  assert.deepEqual(initialLoadout.back, { itemId: "cape_social", variant: "red" });
  assert.deepEqual(initialLoadout.feet, { itemId: "boots_streak", variant: "" });

  // Equipping cape_social:gold swaps off cape_social:red (never 2 in back slot)
  const swappedCape = toggleEquipItem(INITIAL_INVENTORY, "cape_social", "gold");
  const swappedLoadout = loadoutFromInventory(swappedCape);
  assert.deepEqual(swappedLoadout.back, { itemId: "cape_social", variant: "gold" });
  assert.equal(
    swappedCape.filter((r) => r.slot === "back" && r.equipped).length,
    1,
  );
  const equipEvent = buildEquipChangeEvent(swappedLoadout);
  assert.equal(equipEvent.type, "WEAVR_EQUIP_CHANGE");
  assert.equal(equipEvent.equippedCount, 3);

  // Tapping already-equipped helmet_01 unequips it
  const unequippedHelmet = toggleEquipItem(swappedCape, "helmet_01", "");
  assert.equal(loadoutFromInventory(unequippedHelmet).head, undefined);

  // Attempting to equip a locked item (gloves_ela) does nothing
  const unchangedLocked = toggleEquipItem(unequippedHelmet, "gloves_ela", "");
  assert.equal(loadoutFromInventory(unchangedLocked).hands, undefined);

  // Unequip all clears every slot without removing ownership
  const clearedAll = unequipAllItems(swappedCape);
  assert.equal(clearedAll.length, swappedCape.length);
  assert.equal(countEquippedSlots(loadoutFromInventory(clearedAll)), 0);

  // Completing all 5 stops unlocks 5 distinct topic-related equippable collectibles (5 -> 10 owned)
  let inv = [...INITIAL_INVENTORY];
  const stopSubjects: BlockSubject[] = ["hook", "ela", "art", "math", "science"];
  const unlockedKeys: string[] = [];
  for (const subj of stopSubjects) {
    const res = unlockRewardForSubject(inv, subj);
    assert.ok(res.unlockedTile, `Expected a topic reward for completing ${subj}`);
    unlockedKeys.push(res.unlockedTile.key);
    inv = res.nextInventory;
  }
  assert.equal(inv.length, 10);
  assert.equal(new Set(unlockedKeys).size, 5);

  // Newly unlocked Word Gloves can now be equipped onto hands
  const wearingGloves = toggleEquipItem(inv, "gloves_ela", "");
  assert.deepEqual(loadoutFromInventory(wearingGloves).hands, {
    itemId: "gloves_ela",
    variant: "",
  });

  // Zero emoji & zero forbidden copy across all collectible tiles & slot labels
  for (const slot of SLOTS) {
    assert.equal(hasEmoji(SLOT_LABEL[slot]), false);
    assert.equal(hasForbiddenStudentCopy(SLOT_LABEL[slot]), false);
  }
  for (const tile of COLLECTIBLE_TILES) {
    assert.equal(hasEmoji(tile.displayName), false);
    assert.equal(hasEmoji(tile.mnemonic), false);
    assert.equal(hasForbiddenStudentCopy(tile.displayName), false);
    assert.equal(hasForbiddenStudentCopy(tile.mnemonic), false);
  }

  assert.equal(formatClock(0), "0:00");
  assert.equal(formatClock(62), "1:02");
  assert.equal(formatClock(186), "3:06");
});

test("pack-to-biome host adapter maps Weavr packs deterministically", () => {
  assert.equal(mapPackIdToBiome("pack_space"), "space");
  assert.equal(mapPackIdToBiome("pack_animals"), "bugs");
  assert.equal(mapPackIdToBiome("pack_sports"), "sports");
  assert.equal(mapPackIdToBiome("pack_unknown"), "space");
  assert.ok(BIOMES.bugs.cameraHeight < 0.7);
});
