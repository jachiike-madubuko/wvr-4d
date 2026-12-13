# Weavr 3D Student Blocks (`src/world/`) — Drop-In Integration Specification

> **Source Repository:** `jachiike-madubuko/wvr-4d` (branch: `main`)  
> **Target Host:** Weavr web app (`Next.js 16` + `React 19` + `TypeScript` + `Tailwind CSS`)  
> **Target Surface:** Anonymous Student Capability Path (`/s/[token]`, inside `src/components/student-path/BlockFlip.tsx`)  
> **External Dependencies Added:** `three` + `@types/three` ONLY (zero `@react-three/fiber`, zero `@react-three/drei`, zero physics libraries, zero external `.glb`/CDN assets)

---

## 1. What Is Ready in `wvr-4d`

The entire portable 3D world engine lives cleanly under `src/world/` and has already been hardened for direct drop-in inside Next.js 16 App Router:

- **Next.js 16 Client Boundaries:** All 9 React client component files under `src/world/` start with `"use client";`.
- **Container-Scoped Positioning:** All canvas, HUD, drawer, modal, and fallback layers use `absolute` inside `StudentWorldView`'s `relative h-full w-full overflow-hidden` root — safe to mount inside Weavr's `relative h-[calc(100dvh-64px)] w-full overflow-hidden` container under Weavr's navbar.
- **Zero Host DOM Pollution:** `document.body.dataset.state` is only touched when `standalone === true` and cleaned up on unmount.
- **Duplicate-Header & Activity-Overlay Hooks:** Supports `hideTopBar={true}` and `renderBlockOverlay(...)` so Weavr keeps its own navbar and all 10 production block activity renderers inside `BlockFlip.tsx`.
- **11-Stop Demo-Deck Parity:** `isBlockUnlocked` implements Weavr's exact `blocks[0]?.demo === true` unlock rule (stops `0..5` unlocked immediately; `6..10` gated sequentially), and `WorldCanvas` dynamically scales spline Z-depth by `Math.max(1, (blocks.length - 1) / 4)` so 11-stop trails keep ~11-unit spacing.
- **Shared-Tablet Student Switch Safety:** Changing `student.id` resets active/target stops and closes open modals; changing `avatar` or `inventory` updates avatar base colors (`face`, `hair`, `shirt`, `ringColor`) and 3D procedural gear across 7 named mounts in-place (`< 1ms`) with zero leftover gear or colors.
- **Kid-Facing UI Rules:** Zero raw standard codes (`2.G.A.3`, `RF.2.3`, etc.) rendered to students, zero Unicode emojis, zero forbidden copy terms, and lazy `<iframe>` mounting only when a video hook is open.

---

## 2. Step-by-Step Copy-In Guide

### Step 1: Copy `src/world/` into the Weavr Repo
Copy the entire `src/world/` directory from `jachiike-madubuko/wvr-4d` (`main`) into Weavr (for example, `src/components/student-path/world/` or `src/world/`):

```text
src/world/
├── index.ts                         # Public barrel exports
├── types.ts                         # StudentWorldProps, WorldBlock, WorldBlockCompletion, Inventory types, FACE tokens
├── world.css                        # Self-contained .font-display + 3 animation keyframes + reduced-motion rules
├── StudentWorldView.tsx             # ("use client") Top-level drop-in component
├── WorldCanvas.tsx                  # ("use client") Plain Three.js 3D engine + ResizeObserver + Focus Lock
├── LessonOverlay.tsx                # ("use client") Default 2D card modal (skipped when renderBlockOverlay is provided)
├── InventoryDrawer.tsx              # ("use client") 5-slot Trophy Bag slide-over with live 180° 3D avatar preview
├── Blocks2DFallback.tsx             # ("use client") Standalone 2D fallback (host routes via onRequest2DFallback)
├── biomes.ts                        # Declarative BIOMES registry (space, bugs, sports) + mapPackIdToBiome()
├── inventory.ts                     # Weavr 8-item / 5-slot collectible catalog + equip invariants
├── logic.ts                         # Pure gating (isBlockUnlocked), telemetry builder, copy/emoji guards
├── logic.test.ts                    # Node unit tests (8/8 passing via tsx --test)
├── audio.ts                         # SSR-safe procedural WebAudio feedback cues
├── fixtures.ts                      # Grade labels (GRADE_LABELS) + standalone demo fixtures
├── blocks/
│   ├── registry.ts                  # Optional pluggable block renderer registry
│   ├── VideoHookActivity.tsx        # ("use client") Built-in lazy YouTube + canvas Story Reel (90% gate)
│   └── ProblemAnswerActivity.tsx    # ("use client") Built-in Q&A activity
├── components/
│   ├── CollectibleSvg.tsx           # ("use client") 2D vector collectible icons synced 1:1 with 3D gear
│   └── PadlockIcon.tsx              # ("use client") Inline SVG padlock (#d4d4d8 / #3f3f46)
└── scene/
    ├── avatar.ts                    # Procedural 3D avatar + 7 gear mounts + syncAvatarGear + syncAvatarAppearance
    ├── biomeBuilders.ts             # Space, Bugs (micro-grass), Sports (soccer/basketball) builders
    ├── materials.ts                 # CanvasTexture generators + ResourceTracker GPU disposal
    └── waypoints.ts                 # Stop 1 Video Portal + sequential padlock beacons + burst particles
```

> **Note:** Keep `src/world/fixtures.ts` in place because `StudentWorldView.tsx` imports `GRADE_LABELS` from it (used only when `standalone` title/header is visible). When `standalone={false}` and `hideTopBar={true}`, no demo fixtures or demo controls are rendered.

### Step 2: Verify Host Dependencies
Ensure Weavr's `package.json` includes plain `three` and `@types/three`:

```bash
npm install three
npm install -D @types/three
```

Do **not** install `@react-three/fiber` or `@react-three/drei`.

### Step 3: Import the Self-Contained World Stylesheet
Import `world.css` once in Weavr's global stylesheet (e.g. `src/app/globals.css`):

```css
@import "../world/world.css";
```

`world.css` contains only `.font-display`, `.animate-weavr-burst`, `.animate-weavr-shake`, `.animate-weavr-card`, their `@keyframes`, and `@media (prefers-reduced-motion: reduce)` — zero global `html`/`body` resets.

---

## 3. Wiring Into `BlockFlip.tsx` (`/s/[token]`)

### 3.1 Dynamic Client Import (Recommended for Next.js 16)
Mount `StudentWorldView` dynamically with SSR disabled so Three.js never evaluates during server rendering:

```tsx
"use client";

import dynamic from "next/dynamic";
import { mapPackIdToBiome } from "@/world/biomes";
import type {
  EquippedLoadout,
  InventoryItemRecord,
  WorldBlock,
  WorldBlockCompletion,
} from "@/world/types";

const StudentWorldView = dynamic(
  () => import("@/world/StudentWorldView").then((m) => m.StudentWorldView),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-full w-full items-center justify-center bg-black text-sm text-slate-300">
        Loading 3D world...
      </div>
    ),
  },
);
```

### 3.2 Host Container & Prop Mapping
Mount inside the sized container directly below Weavr's navbar:

```tsx
<div className="relative h-[calc(100dvh-64px)] w-full overflow-hidden">
  <StudentWorldView
    student={{ id: student.id, firstName: student.firstName }}
    avatar={{
      face: look.face,
      hair: look.hair,
      shirt: look.shirt,
      ringColor: PACK_COLORS[packId] ?? "#38bdf8",
    }}
    biome={mapPackIdToBiome(packId)}
    lessonTitle={lessonTitle}
    blocks={worldBlocks}
    completedIds={completedBlockIds}
    inventory={studentInventory}
    standalone={false}
    hideTopBar={true}
    onBlockComplete={handleWorldBlockComplete}
    onEquipChange={handleWorldEquipChange}
    onRequest2DFallback={() => setViewMode("blocks")}
    renderBlockOverlay={({ block, stopIndex, onComplete, onClose }) => (
      <div className="absolute inset-0 z-40 flex items-center justify-center bg-black/70 p-4">
        {/* Render Weavr's native BlockFlip activity card for `block` here.
            When the student finishes the card, call `onComplete(completionEvent)`
            to close the overlay, trigger the 3D stop unlock burst, and glide
            the avatar to the next stop. */}
      </div>
    )}
  />
</div>
```

### 3.3 Exact Data Adapters

#### A. `WorldBlockCompletion` → `POST /api/student-path/[token]/session`
When `onBlockComplete(event)` fires, forward it 1:1 to Weavr's existing session endpoint:

```ts
async function handleWorldBlockComplete(event: WorldBlockCompletion) {
  setCompletedBlockIds(event.completedBlockIds);

  await fetch(`/api/student-path/${token}/session`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      studentId: student.id,
      completedBlockIds: event.completedBlockIds,
      blockMs: { [event.blockId]: event.dwellMs },
      blockEvents: [
        {
          blockId: event.blockId,
          subject: event.subject,
          attempts: event.attempts,
          durationSec: event.durationSec,
          errorLog: event.errorLog,
        },
      ],
    }),
  });
}
```

> **Important when using `renderBlockOverlay`:** Your host card should construct a `WorldBlockCompletion` object (you can reuse `buildCompletionEvent` exported from `@/world/logic`) and pass it to the `onComplete(event)` callback provided by `renderBlockOverlay`. Calling `onComplete(event)` automatically closes the overlay, triggers the 3D celebration burst at `stopIndex`, invokes `onBlockComplete(event)`, and smoothly glides the avatar to `stopIndex + 1`.

#### B. Controlled 5-Slot `InventoryItemRecord[]` & `onEquipChange`
Pass the student's owned collectibles from Weavr's DB into `inventory`:

```ts
interface InventoryItemRecord {
  itemId: string;   // "helmet_01" | "visor_comeback" | "cape_social" | "badge_science" | "star_traveler" | "boots_streak" | "gloves_ela" | "brush_art"
  variant: string;  // "" | "red" | "gold" | "teal"
  slot: "head" | "back" | "body" | "feet" | "hands";
  equipped: boolean;
  recallNote?: string;
}
```

When the student taps an owned item in the Trophy Bag drawer, `onEquipChange(nextLoadout, nextInventory)` fires immediately. Update your React `inventory` state with `nextInventory` and persist the equipped slot change to Weavr's collectibles endpoint.

#### C. Pack ID → Biome Mapping (`mapPackIdToBiome`)
- `pack_space` → `"space"`
- `pack_animals` / `pack_bugs` → `"bugs"`
- `pack_sports` → `"sports"`
- Any unbuilt pack (`pack_cooking`, `pack_video_games`, `pack_music`, `pack_fashion`) → falls back safely to `"space"` (or host can default to 2D Blocks view until those biome rows are added to `BIOMES`).

#### D. `WorldBlock` Field Mapping
Map Weavr's deck blocks into `WorldBlock`:
- `id`, `role` (`"start" | "try" | "check" | "next"`), `kind`, `subject` (`"hook" | "ela" | "art" | "math" | "science"`), `title`, `instr`, `cta`
- `demo?: boolean` — preserve `demo: true` on Weavr's 5 demo blocks in the 11-block Space deck so `isBlockUnlocked` keeps stops `0..5` unlocked and locks `6..10` sequentially
- Optional activity fields: `dur`, `videoId`, `videoSrc`, `storyFrames`, `passage`, `choices`, `target`, `riddle`

---

## 4. Built-In Behaviors to Rely On (Do Not Re-Implement)

1. **Floating Controls When `hideTopBar={true}`:** `StudentWorldView` automatically hides its internal `<header>`, mounts only two floating top-right pills (`Trophy Bag` with owned count + `Mute`), and aligns `InventoryDrawer` flush to `top-0`.
2. **2D Fallback Handoff:** When `standalone={false}` and `onRequest2DFallback` is provided, both WebGL context loss/unavailability and any 2D toggle delegate directly to `onRequest2DFallback()` instead of trapping the student in an internal 2D grid.
3. **11-Stop Spline Scaling:** Passing an 11-block array automatically rebuilds the spline with `zScale = Math.max(1, (blocks.length - 1) / 4)` (`2.5x`) and updates trail copy to `Complete 11 sequential lesson stops`.
4. **Shared-Tablet Student Switch:** Passing a new `student.id`, `avatar`, `inventory`, and `completedIds` automatically resets `parkedStopIndex`/`targetStopIndex` to `getActiveStopIndex(completedIds, blocks)`, closes open overlays/drawers, and updates both avatar colors and 3D gear meshes in-place with zero leftover state.

---

## 5. Host Integration Verification Checklist

Before merging into Weavr's `main` branch, verify:

1. **Type-check & Next.js build:** `npx tsc --noEmit` and `npm run build` pass with zero SSR/window errors.
2. **Unit tests:** `npx tsx --test <path-to-world>/logic.test.ts` passes all 8 tests (including 11-block `demo: true` gating).
3. **Layout scoping:** On `/s/[token]`, switching to `World` mode keeps Weavr's `64px` top navbar completely unobstructed (`hideTopBar={true}`), with only the floating `Trophy Bag` + `Mute` pills inside the 3D viewport.
4. **Native `BlockFlip` overlay handoff:** Clicking an unlocked 3D stop pauses the 3D scene (Focus Lock) and renders Weavr's native `BlockFlip` activity via `renderBlockOverlay`; completing it fires `POST /api/student-path/[token]/session`, bursts the 3D pad, and glides the avatar to the next stop.
5. **11-stop Space deck:** Stops `0..5` start unlocked with clean spacing along the scaled spline; stops `6..10` show padlocks until sequentially unlocked.
6. **Trophy Bag & Student Switch:** Equipping/unequipping items swaps 3D gear live without reloading WebGL; switching students on a shared tablet resets avatar position, skin/hair/shirt colors, and equipped gear cleanly.
7. **Weavr Fail-Closed Invariants (`e2e/student-blocks.spec.ts`):**
   - Zero `<iframe>` elements in DOM while exploring the 3D world (mounts only when Stop 1 video overlay is open).
   - Zero raw standard codes (`2.G.A.3`, `RF.2.3`, etc.) in student-facing DOM.
   - Zero Unicode emojis and zero forbidden copy words (`adjacent`, `non-adjacent`, `not next to`, `galaxy map`, `travel`).
   - First name only displayed; zero auth/login prompts.
