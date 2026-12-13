import type { BiomeConfig, BiomeId } from "./types";

/**
 * Declarative Biome Registry.
 * Adding a new student interest world only requires adding a BiomeConfig row
 * and registering its environment builder — zero changes to camera, spline,
 * lock gating, or lesson overlay code.
 */
export const BIOMES: Record<BiomeId, BiomeConfig> = {
  space: {
    id: "space",
    label: "Space",
    worldSubtitle: "Station Luna Orbital Walkway",
    accentHex: "#38bdf8",
    skyTopHex: "#060b18",
    skyBottomHex: "#13294d",
    fogHex: "#0c1b36",
    fogNear: 26,
    fogFar: 92,
    groundHex: "#1c2538",
    pathHex: "#263c5e",
    cameraHeight: 1.78,
    cameraFollowDist: 5.4,
    cameraLookAhead: 7.5,
    locomotion: "hover_glide",
    hemiSkyHex: "#7dd3fc",
    hemiGroundHex: "#172033",
    ambientLightIntensity: 0.78,
    sunHex: "#fff3d6",
    sunIntensity: 1.7,
    sunPosition: [18, 28, 12],
    pathControlPoints: [
      [0, 0, 22],
      [-3.4, 0.15, 11],
      [2.8, 0.25, 0],
      [-2.6, 0.15, -11],
      [1.8, 0.2, -23],
      [0, 0.25, -34],
    ],
  },
  bugs: {
    id: "bugs",
    label: "Bugs",
    worldSubtitle: "Micro-Grass Clover Meadow",
    accentHex: "#48e29a",
    skyTopHex: "#1d8fe1",
    skyBottomHex: "#a5e3fc",
    fogHex: "#c9f2d8",
    fogNear: 24,
    fogFar: 82,
    groundHex: "#4f772d",
    pathHex: "#b08968",
    cameraHeight: 0.64,
    cameraFollowDist: 4.65,
    cameraLookAhead: 6.4,
    locomotion: "micro_stroll",
    hemiSkyHex: "#e0f7ff",
    hemiGroundHex: "#4b6e2a",
    ambientLightIntensity: 0.9,
    sunHex: "#fff7cc",
    sunIntensity: 1.9,
    sunPosition: [14, 24, 16],
    pathControlPoints: [
      [0, 0, 22],
      [3.2, 0.05, 11],
      [-2.8, 0.08, 0],
      [2.9, 0.06, -11],
      [-2.1, 0.08, -23],
      [0, 0.05, -34],
    ],
  },
  sports: {
    id: "sports",
    label: "Sports",
    worldSubtitle: "Sunlit Championship Field",
    accentHex: "#f59e0b",
    skyTopHex: "#1d74e8",
    skyBottomHex: "#7dd3fc",
    fogHex: "#bae6fd",
    fogNear: 38,
    fogFar: 118,
    groundHex: "#2e8b44",
    pathHex: "#3aa655",
    cameraHeight: 1.7,
    cameraFollowDist: 5.3,
    cameraLookAhead: 7.4,
    locomotion: "ball_dribble",
    hemiSkyHex: "#bae6fd",
    hemiGroundHex: "#2b6e38",
    ambientLightIntensity: 0.86,
    sunHex: "#fff5d6",
    sunIntensity: 1.88,
    sunPosition: [-16, 30, 14],
    pathControlPoints: [
      [0, 0, 22],
      [-2.4, 0, 11],
      [2.4, 0, 0],
      [-2.2, 0, -11],
      [2.0, 0, -23],
      [0, 0, -34],
    ],
  },
};

export const BIOME_LIST: readonly BiomeConfig[] = [
  BIOMES.space,
  BIOMES.bugs,
  BIOMES.sports,
];

/**
 * Host adapter helper mapping Weavr canonical pack IDs to 3D world biomes.
 */
export function mapPackIdToBiome(packId?: string): BiomeId {
  switch (packId) {
    case "pack_animals":
    case "pack_bugs":
      return "bugs";
    case "pack_sports":
      return "sports";
    case "pack_space":
    default:
      return "space";
  }
}
