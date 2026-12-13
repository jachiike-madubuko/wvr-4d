import { useCallback, useEffect, useMemo, useState } from "react";
import {
  buildEquipChangeEvent,
  composeLessonDeck,
  DEMO_AVATAR,
  DEMO_STUDENT,
  INITIAL_INVENTORY,
  StudentWorldView,
  type BiomeId,
  type EquippedLoadout,
  type GradeLevel,
  type InventoryItemRecord,
  type SportsBallMode,
  type WorldAvatarAppearance,
  type WorldBlock,
  type WorldBlockCompletion,
  type WorldStudent,
} from "./world";

interface EmbedPayload {
  student?: WorldStudent;
  avatar?: WorldAvatarAppearance;
  biome?: BiomeId;
  lessonTitle?: string;
  blocks?: WorldBlock[];
  completedIds?: string[];
  inventory?: InventoryItemRecord[];
}

export default function App() {
  const isEmbedMode = useMemo(() => {
    if (typeof window === "undefined") return false;
    return new URLSearchParams(window.location.search).get("embed") === "1";
  }, []);

  const [biome, setBiome] = useState<BiomeId>("space");
  const [grade, setGrade] = useState<GradeLevel>("2");
  const [sportsBallMode, setSportsBallMode] = useState<SportsBallMode>("soccer");
  const [inventory, setInventory] = useState<InventoryItemRecord[]>(() => [
    ...INITIAL_INVENTORY,
  ]);

  // Keep completion progress cleanly scoped per grade level so switching biomes
  // preserves progress on the locked academic core!
  const [completedByGrade, setCompletedByGrade] = useState<Record<GradeLevel, string[]>>({
    "2": [],
    "3": [],
    "4": [],
  });

  // Optional host-injected state for ?embed=1 iframe preview
  const [embedOverrides, setEmbedOverrides] = useState<EmbedPayload | null>(null);

  useEffect(() => {
    if (!isEmbedMode) return;
    const onMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; payload?: EmbedPayload } | null;
      if (!data || data.type !== "WEAVR_WORLD_INIT" || !data.payload) return;
      setEmbedOverrides(data.payload);
      if (data.payload.biome) setBiome(data.payload.biome);
      if (data.payload.inventory) setInventory(data.payload.inventory);
      if (data.payload.completedIds) {
        setCompletedByGrade((prev) => ({
          ...prev,
          [grade]: data.payload!.completedIds!,
        }));
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [isEmbedMode, grade]);

  const composedDeck = useMemo(
    () => composeLessonDeck(grade, biome),
    [grade, biome],
  );

  const student = embedOverrides?.student ?? DEMO_STUDENT;
  const avatar = embedOverrides?.avatar ?? DEMO_AVATAR;
  const lessonTitle = embedOverrides?.lessonTitle ?? composedDeck.lessonTitle;
  const blocks = embedOverrides?.blocks ?? composedDeck.blocks;
  const completedIds = completedByGrade[grade];

  const handleBlockComplete = useCallback(
    (event: WorldBlockCompletion) => {
      setCompletedByGrade((prev) => ({
        ...prev,
        [grade]: event.completedBlockIds,
      }));
      if (isEmbedMode && window.parent !== window) {
        window.parent.postMessage(
          { type: "WEAVR_BLOCK_COMPLETE", payload: event },
          "*",
        );
      }
    },
    [grade, isEmbedMode],
  );

  const handleEquipChange = useCallback(
    (nextLoadout: EquippedLoadout, nextInventory: InventoryItemRecord[]) => {
      setInventory(nextInventory);
      if (isEmbedMode && window.parent !== window) {
        window.parent.postMessage(buildEquipChangeEvent(nextLoadout), "*");
      }
    },
    [isEmbedMode],
  );

  const handleRequest2DFallback = useCallback(() => {
    if (isEmbedMode && window.parent !== window) {
      window.parent.postMessage({ type: "WEAVR_REQUEST_2D_FALLBACK" }, "*");
    }
  }, [isEmbedMode]);

  const handleResetProgress = useCallback(() => {
    setCompletedByGrade((prev) => ({
      ...prev,
      [grade]: [],
    }));
  }, [grade]);

  return (
    <div className="h-screen w-screen overflow-hidden">
      <StudentWorldView
        student={student}
        avatar={avatar}
        biome={biome}
        sportsBallMode={sportsBallMode}
        grade={grade}
        lessonTitle={lessonTitle}
        blocks={blocks}
        completedIds={completedIds}
        inventory={inventory}
        onBlockComplete={handleBlockComplete}
        onEquipChange={handleEquipChange}
        onRequest2DFallback={handleRequest2DFallback}
        standalone={!isEmbedMode}
        onBiomeChange={setBiome}
        onGradeChange={setGrade}
        onSportsBallModeChange={setSportsBallMode}
        onResetProgress={handleResetProgress}
      />
    </div>
  );
}
