# Weavr 3D Student Blocks — Video Hook & Equippable Avatar Inventory Spec

> **Status:** Spec v1.0 (Addon to [student-blocks-3d-world-spec.md](student-blocks-3d-world-spec.md))  
> **Companion Prompts:** [student-blocks-3d-hook-and-inventory-prompt.md](student-blocks-3d-hook-and-inventory-prompt.md)  
> **Weavr Source of Truth:** `src/components/student-path/BlockFlip.tsx` (lines 1004–1069), `src/lib/lesson/space-pins.ts`, `src/lib/collectibles/catalog.ts`, `src/components/avatars/CollectibleSvg.tsx`, `src/components/student-path/TrophyBagPanel.tsx`

---

## 1. Purpose

Close the two functional gaps from the first 3D Student Blocks prototype in Google AI Studio so the prototype matches Weavr's live `/s/[token]` experience and embeds cleanly later:
1. **Video Hook at Lesson Start (`Stop 1 · video.story`):** A real, unmistakably featured story video hook at the start of the 3D trail with lazy YouTube embedding, playable storyboard fallback, and Weavr's exact 90% watch gate.
2. **Equippable 5-Slot Avatar Inventory ("Trophy Bag"):** An interactive slide-over inventory drawer using Weavr's exact 8-item / 5-slot collectible catalog that equips and unequips procedural 3D gear directly onto the student's live 3D avatar without reloading the WebGL scene.

---

## 2. Feature A — Video Hook at Lesson Start (`video.story`)

### 2.1 Invariants
- **Lazy Iframe Only (`e2e/student-blocks.spec.ts`):** ZERO `<iframe>` elements may exist in the DOM while exploring the 3D world. Mount `<iframe data-testid="hook-video-frame" />` ONLY while the Stop 1 modal is open and `videoSrc` is active.
- **Exact Watch Gate (`BlockFlip.tsx` line 232):** The `"Start the lesson"` CTA stays disabled (`opacity: 0.45`) until `watched / dur >= 0.9` (90% watched).
- **Exact Pin Role Palette:** `Start` role uses `#ffe566` background and `#3b2500` ink (`--pin-hook` / `--pin-hook-ink`).
- **No Emoji / No Forbidden Copy:** Use geometric text mark `▸` (or inline SVG play triangle), `↺ 15s`, `✦ ★ ✧ ●`, and never use `FORBIDDEN_STUDENT_COPY_RE` terms.

### 2.2 3D World Representation (Stop 1 Start Portal)
- Stop 1 (`index === 0`, `kind === "video.story"`) renders as a distinct **Start Video Portal** rather than an ordinary ground beacon:
  - A grounded `#ffe566` glowing launch pad plus a curved/angled floating cinema screen panel (`CanvasTexture` with `#1a1410` dark frame, `#ffe566` trim, bold `"START · VIDEO HOOK"` kicker, crisp drawn geometric play triangle, and lesson title).
  - When `completedIds.length === 0`, the bottom HUD's primary gold pill reads **`▸ Watch Video Hook`** (clicking opens Stop 1 immediately since the avatar starts parked at Stop 1).
  - Once completed, the portal switches its badge to `✓`, fades its screen gently to a calm steady glow, unlocks Gate 2, and advances the avatar along the spline.

### 2.3 Video Hook Modal (`LessonOverlay.tsx` · `video.story`)
Matches `BlockFlip.tsx` lines 1004–1069:
1. **16:9 Dark Media Frame (`bg-[#1a1410] rounded-xl overflow-hidden`):**
   - **When `block.videoSrc` is provided (Space default):** Lazy-mounts:
     ```html
     <iframe
       data-testid="hook-video-frame"
       src="https://www.youtube-nocookie.com/embed/W_B2UZ_ZoxU?rel=0&modestbranding=1"
       title="Sunny on Station Luna"
       allow="autoplay; encrypted-media; picture-in-picture"
       allowFullScreen
     />
     ```
     Include a compact mode pill below/above the frame (`YouTube` | `Story Reel`) so if YouTube is blocked in a sandboxed school iframe or AI Studio preview, the user can flip to the built-in playable `<canvas>` Story Reel in one click.
   - **Built-in Playable Story Reel (`<canvas>` fallback, default for Bugs & Sports when no `videoSrc` is set):**
     - Real `Play` / `Pause` button that runs a 1-second timer advancing `watched` from `0` to `dur` while animating a 3-scene themed storyboard (`Scene 1: Setting` -> `Scene 2: Problem` -> `Scene 3: Mission`) with crisp timed kid-facing captions on the `<canvas>`.
2. **Watch Controls Row (Exact `BlockFlip.tsx` Parity):**
   - Elapsed clock (`formatClock(watched)` e.g. `0:00`), interactive `role="slider"` progress track (`aria-label="Seek"`, `aria-valuemin={0}`, `aria-valuemax={dur}`, `aria-valuenow={Math.round(watched)}`, click & arrow-key seekable), total clock (`formatClock(dur)`).
   - Footer metadata row: `"Watched {pct}%"` on the left; `↺ 15s` rewind button (`Math.max(0, watched - 15)`) on the right.
   - In `standalone` demo mode only: a subtle dashed `"Demo: 90%"` pill (`border-dashed`) so reviewers can jump straight to the unlock threshold without waiting.
3. **Completion & Telemetry:**
   - Enabling `"Start the lesson"` at `>= 90%` fires the `✦ ★ ✧ ●` burst (`550ms`), unmounts the `<iframe>`, emits `WorldBlockCompletion` (`blockId: "hook"`, `subject: "hook"`, `dwellMs`, `attempts: 1`), and advances the avatar to Stop 2.

### 2.4 Concrete Hook Fixture Example (`Space`)
```json
{
  "id": "hook",
  "role": "start",
  "kind": "video.story",
  "subject": "hook",
  "title": "Sunny on Station Luna",
  "instr": "Watch the story hook to launch today's mission.",
  "cta": "Start the lesson",
  "dur": 186,
  "videoId": "W_B2UZ_ZoxU",
  "videoSrc": "https://www.youtube-nocookie.com/embed/W_B2UZ_ZoxU?rel=0&modestbranding=1",
  "storyFrames": [
    { "atSec": 0, "caption": "Sunrise hits the solar panels on Station Luna." },
    { "atSec": 62, "caption": "One panel cracked — Sunny needs two equal halves to balance power." },
    { "atSec": 124, "caption": "Complete each stop along the walkway to restore the station." }
  ]
}
```

---

## 3. Feature B — Equippable 5-Slot Avatar Inventory ("Trophy Bag")

### 3.1 Exact Weavr Collectible Catalog & Visual Spec
Synced 1:1 to `src/lib/collectibles/catalog.ts` and `src/components/avatars/CollectibleSvg.tsx`:

| Slot (`SLOTS`) | `itemId` | Name | Variants | Mnemonic (shown only when owned) | Procedural 3D Mesh Spec (Plain `three`) |
|---|---|---|---|---|---|
| `head` | `helmet_01` | Number Helmet | `""` | Mastered 10s addition | Blue hemisphere dome (`#1d4ed8`) + cyan front brim torus/arc (`#38bdf8`) + `"10"` `CanvasTexture` decal in `#fde047` on forehead |
| `head` | `visor_comeback` | Comeback Visor | `""` | Kept going after 3 misses | Translucent curved cyan visor band (`#38bdf8`, `opacity: 0.78`) wrapped across eyes + thin gold frame trim (`#fbbf24`) |
| `back` | `cape_social` | Social Cape | `red`, `gold`, `teal` | `red`: Put spaceflight events in order · `gold`: Matched landmarks to their countries · `teal`: Put a day of school in time order | Trapezoid/plane cape anchored at shoulders, angled slightly back, gently fluttering (`sin(t * 5)`) during locomotion. Colors: `red` (`#dc2626`/`#fca5a5`), `gold` (`#d97706`/`#fde047`), `teal` (`#0d9488`/`#5eead4`) |
| `body` | `badge_science` | Planet Badge | `""` | Matched the planets to their names | Small cyan sphere (`#38bdf8`) + tilted gold Saturn ring (`TorusGeometry`, `#fde047`) pinned to upper-right chest |
| `body` | `star_traveler` | Traveler Star | `""` | Traveled to a new galaxy | Extruded/flat 5-point gold star (`#fbbf24`) pinned to upper-right chest |
| `feet` | `boots_streak` | Streak Boots | `""` | Answered 3 in a row on the first try | Twin bright orange boot cuffs/boxes (`#f97316`) with gold top rings (`#fde047`) mounted directly on `leftLegMount` & `rightLegMount` so they swing with locomotion |
| `hands` | `gloves_ela` | Word Gloves | `""` | Mastered sight words | Twin violet spheres/mitts (`#8b5cf6`) with lavender cuff rings (`#ddd6fe`) mounted on `leftHandMount` & `rightHandMount` |
| `hands` | `brush_art` | Art Brush | `""` | Filled the planet with the right colors | Amber handle cylinder (`#f59e0b`) + pink bristle cone (`#ec4899`) angled outward in `rightHandMount` |

### 3.2 Invariants & State Rules
1. **One Equipped Per Slot (`assertEquippedInvariant`):** Each of the 5 slots (`head`, `back`, `body`, `feet`, `hands`) holds `0` or `1` equipped item.
   - Tapping an `owned` (unequipped) tile equips it and automatically unequips any prior item in that same slot.
   - Tapping an already `equipped` tile unequips it (slot becomes empty).
   - Tapping a `locked` tile does nothing (non-interactive dashed card, `"Locked"` pill, mnemonic hidden).
2. **Variant Identity:** Items are keyed by `${itemId}:${variant}` (so `cape_social:red` and `cape_social:gold` appear as separate owned cape tiles in the `Back (capes)` slot, and equipping Gold swaps off Red!).
3. **Zero Scene Rebuild on Equip (Ponytail Performance Rule):**
   - The procedural 3D avatar builds 7 named anchor groups ONCE (`headMount`, `backMount`, `bodyMount`, `leftFootMount`, `rightFootMount`, `leftHandMount`, `rightHandMount`).
   - When `loadout` changes, `syncAvatarGear(mounts, loadout)` swaps/disposes ONLY the child meshes inside those anchor groups in `< 1ms` — zero WebGL context reset, zero camera jump, zero spline reset.
4. **Live 3D Turn-to-Face Preview (Zero Second WebGL Context):**
   - Opening the **Trophy Bag** slide-over drawer (`right-0`, `w-[360px] max-w-[92vw]`, translucent `#121622/95`) smoothly rotates the student's 3D avatar `180°` (lerp) to face the camera and nudges the camera focus slightly left so the child sees their live 3D avatar standing right beside the drawer putting on/taking off every piece of gear in real time! Closing the drawer smoothly turns the avatar back down the trail.
5. **Lesson Unlock Delight (Standalone Prototype Loop):**
   - **Initial Owned Seed (Cosmo):**
     - `helmet_01` (`head`, `equipped: true`)
     - `cape_social:red` (`back`, `equipped: true`)
     - `cape_social:gold` (`back`, `equipped: false`)
     - `badge_science` (`body`, `equipped: false`)
     - `boots_streak` (`feet`, `equipped: true`)
   - **Initial Locked Items (unlockable as Cosmo finishes stops in standalone demo):**
     - `gloves_ela` (`hands`) -> unlocks on completing Stop 2 (`ela`)
     - `brush_art` (`hands`) -> unlocks on completing Stop 3 (`art`)
     - `visor_comeback` (`head`) -> unlocks on completing Stop 4 (`math`)
     - `star_traveler` (`body`) -> unlocks on completing Stop 5 (`science`)
   - Unlocking an item shows a compact non-blocking toast (`"New gear unlocked: Word Gloves — Open Trophy Bag"`) and updates the Trophy Bag count badge in the top HUD (`"Trophy Bag · 6"`).

### 3.3 Embed Contract Extension (`StudentWorldProps`)
Extends [student-blocks-3d-world-spec.md](student-blocks-3d-world-spec.md#L92-L158) cleanly to match `src/lib/collectibles/catalog.ts`:

```ts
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

// Additional optional props on StudentWorldProps:
export interface StudentWorldInventoryProps {
  inventory?: InventoryItemRecord[];
  /** Called whenever a student equips/unequips an owned item; host persists or controls state */
  onEquipChange?: (nextLoadout: EquippedLoadout, nextInventory: InventoryItemRecord[]) => void;
}
```

### 3.4 Example Emitted Equip Event JSON
When Cosmo switches from `cape_social:red` to `cape_social:gold` in the Trophy Bag drawer:

```json
{
  "type": "WEAVR_EQUIP_CHANGE",
  "loadout": {
    "head": { "itemId": "helmet_01", "variant": "" },
    "back": { "itemId": "cape_social", "variant": "gold" },
    "feet": { "itemId": "boots_streak", "variant": "" }
  },
  "equippedCount": 3
}
```

---

## 4. Known Simplifications (`ponytail:`)
- `ponytail: reuse the single live 3D WorldCanvas with a 180-deg avatar turn lerp for the Trophy Bag preview instead of mounting a second Three.js preview canvas — halves GPU memory on K-6 Chromebooks.`
- `ponytail: procedural primitive gear attachments (domes, toruses, planes, cones) instead of skinned GLB accessories — zero external asset failures and < 1ms equip swap.`
- `ponytail: YouTube nocookie embed + built-in canvas Story Reel toggle instead of custom HLS/MP4 media hosting — zero backend storage or CORS friction in AI Studio.`
