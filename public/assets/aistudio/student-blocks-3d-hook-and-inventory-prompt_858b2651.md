# Google AI Studio Prompts — Video Hook & Equippable 3D Avatar Inventory

> **How to use:** Paste **Prompt 1** into your existing Google AI Studio 3D Student Blocks project, verify Stop 1's Video Hook works, then paste **Prompt 2** to add the live Equippable 5-Slot Trophy Bag & 3D Avatar Gear. (Splitting into two focused passes prevents AI Studio from dropping details.)  
> **Companion Spec:** [student-blocks-3d-hook-and-inventory-spec.md](student-blocks-3d-hook-and-inventory-spec.md)

---

## Prompt 1 — Add the Video Hook at Lesson Start (`Stop 1 · video.story`)

Copy and paste this into Google AI Studio first:

````markdown
Upgrade Stop 1 (`id: "hook"`, `kind: "video.story"`) in our existing `src/world/` 3D Student Blocks app so the **Video Hook at the start of the lesson** feels unmistakable, playable, and 100% faithful to Weavr's `BlockFlip.tsx` — without breaking the 3 biomes, spline movement, or 2D fallback.

### Strict Rules
- Keep plain `three` ONLY (no `@react-three/fiber`, no external `.glb` files).
- **NO EMOJI ANYWHERE** (use geometric text `▸` or drawn SVG triangle, `↺ 15s`, `✓`, `✦ ★ ✧ ●`).
- **NO FORBIDDEN STUDENT COPY** (never use `galaxy map`, `ready to travel`, `travel`, `adjacent`, `non-adjacent`, or `not next to`).
- **LAZY IFRAME INVARIANT:** Mount ZERO `<iframe>` elements while exploring the 3D world. Only mount `<iframe data-testid="hook-video-frame" />` after the student opens the Stop 1 modal.

### 1. Update `src/world/types.ts` & `src/world/fixtures.ts`
- Add optional fields to `WorldBlock`:
  - `videoId?: string;`
  - `videoSrc?: string;`
  - `storyFrames?: { atSec: number; caption: string }[];`
- On Stop 1 (`id: "hook"`) in `fixtures.ts`:
  - **Space (`space`)**: set `dur: 186`, `videoId: "W_B2UZ_ZoxU"`, `videoSrc: "https://www.youtube-nocookie.com/embed/W_B2UZ_ZoxU?rel=0&modestbranding=1"`, and 3 `storyFrames` captions (`0s`: `"Sunrise hits the solar panels on Station Luna."`, `62s`: `"One panel cracked — Sunny needs equal parts to balance power."`, `124s`: `"Complete each stop along the walkway to restore the station."`).
  - **Bugs (`bugs`)** and **Sports (`sports`)**: set `dur: 60`, `videoSrc: undefined`, and 3 biome-matched `storyFrames` captions (`0s`, `20s`, `40s`) for both Grade 2 and Grade 3 so they launch straight into the animated Story Reel player.

### 2. Upgrade Stop 1 in `src/world/WorldCanvas.tsx` (3D Start Video Portal)
- Make Stop 1 (`index === 0`) visibly special at the start of the spline:
  - Keep its `#ffe566` glowing start pad, AND place a sleek floating/angled **3D cinema screen billboard** slightly behind/beside Pad 1 using a sharp `CanvasTexture` (`#1a1410` dark screen, `#ffe566` border, `"START · VIDEO HOOK"` kicker, large crisp canvas-drawn play triangle, and the hook's `title`).
  - Clicking the 3D cinema screen OR Pad 1 opens Stop 1 immediately.
  - Once Stop 1 is completed, switch the cinema screen badge to `✓` and dim its glow softly so forward attention shifts to Stop 2.

### 3. Upgrade `video.story` in `src/world/LessonOverlay.tsx`
Match Weavr's exact `BlockFlip.tsx` video hook panel inside the `#ffe566` / `#3b2500` Start card:
- **Media Viewport (`h-48 rounded-xl overflow-hidden bg-[#1a1410]`):**
  - If `activeBlock.videoSrc` exists, default to a lazy-mounted `<iframe data-testid="hook-video-frame" src={activeBlock.videoSrc} title={activeBlock.title} allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="h-full w-full border-0" />`.
  - Provide a compact 2-pill switcher right above the viewport when `videoSrc` exists (`YouTube` | `Story Reel`) so if YouTube is blocked in preview, the user can flip to the built-in Story Reel in 1 click.
  - **Built-in Playable Story Reel (`<canvas>` player, default when `videoSrc` is undefined or toggled):**
    - Draws an animated biome-colored scene (orbiting moon/panels for Space, swaying clover & dewdrop for Bugs, moving pitch/ball for Sports) with the current `storyFrames` caption synced to `watched` seconds.
    - Clicking Play/Pause starts/stops a real interval ticking `watched` up to `dur`.
- **Exact Watch Controls:**
  - Row 1: `formatClock(watched)` · clickable & keyboard-accessible `role="slider"` progress bar (`aria-label="Seek"`, `0..dur`) · `formatClock(dur)`.
  - Row 2: `"Watched {pct}%"` on left; `Play` / `Pause` + `↺ 15s` rewind button (`Math.max(0, watched - 15)`) + (in `standalone` mode only) a dashed `"Demo: 90%"` quick-jump button on right.
- **90% Completion Gate:**
  - Keep `"Start the lesson"` disabled (`opacity: 0.45`) until `watched / dur >= 0.9`.
  - On submit: fire `✦ ★ ✧ ●` burst (`550ms`), unmount the iframe, emit `WorldBlockCompletion`, and automatically glide/stroll/dribble the avatar from Stop 1 to Stop 2.

### 4. HUD Cue on Lesson Start (`src/App.tsx`)
- When `completedIds.length === 0`, style the bottom primary pill button in `#ffe566` with `#3b2500` text reading `▸ Watch Video Hook: {blocks[0].title}` so the student's very first action is unmistakable.

Verify zero TypeScript errors, zero console errors, zero `<iframe>` elements in DOM before clicking Stop 1, and clean `dispose()` on biome switches.
````

---

## Prompt 2 — Add the Equippable 5-Slot Avatar Inventory ("Trophy Bag")

After testing Prompt 1, copy and paste this into Google AI Studio:

````markdown
Add Weavr's **Equippable 5-Slot Avatar Inventory ("Trophy Bag")** to our existing `src/world/` 3D Student Blocks app, wired directly to the student's **live 3D procedural avatar** in `WorldCanvas.tsx` — zero scene reloads, zero second WebGL canvas, and strict 1-equipped-per-slot rules.

### Strict Rules
- Plain `three` ONLY (procedural primitives + `CanvasTexture`; zero `.glb`, zero `@react-three/fiber`, zero emoji, zero forbidden copy words).
- **At most ONE equipped item per slot (`head`, `back`, `body`, `feet`, `hands`).**
- Equipping/unequipping MUST update the 3D avatar in-place (`< 1ms`) without rebuilding the biome or resetting avatar position along the spline.

### 1. Create `src/world/inventory.ts` (Exact Weavr Catalog & State Helpers)
Export the exact Weavr 5-slot catalog and pure helpers:
- `SLOTS = ["head", "back", "body", "feet", "hands"] as const`
- `SLOT_LABEL`: `{ head: "Head", back: "Back (capes)", body: "Body", feet: "Feet", hands: "Hands" }`
- `COLLECTIBLE_CATALOG` (8 items):
  1. `helmet_01` — `"Number Helmet"`, slot `"head"`, mnemonic `"Mastered 10s addition"`
  2. `visor_comeback` — `"Comeback Visor"`, slot `"head"`, mnemonic `"Kept going after 3 misses"`
  3. `cape_social` — `"Social Cape"`, slot `"back"`, variants:
     - `red` (`#dc2626` / trim `#fca5a5`, `"Put spaceflight events in order"`)
     - `gold` (`#d97706` / trim `#fde047`, `"Matched landmarks to their countries"`)
     - `teal` (`#0d9488` / trim `#5eead4`, `"Put a day of school in time order"`)
  4. `badge_science` — `"Planet Badge"`, slot `"body"`, mnemonic `"Matched the planets to their names"`
  5. `star_traveler` — `"Traveler Star"`, slot `"body"`, mnemonic `"Traveled to a new galaxy"`
  6. `boots_streak` — `"Streak Boots"`, slot `"feet"`, mnemonic `"Answered 3 in a row on the first try"`
  7. `gloves_ela` — `"Word Gloves"`, slot `"hands"`, mnemonic `"Mastered sight words"`
  8. `brush_art` — `"Art Brush"`, slot `"hands"`, mnemonic `"Filled the planet with the right colors"`
- Pure state helpers:
  - `loadoutFromInventory(records)`: enforces `<= 1` equipped per slot and returns `EquippedLoadout` (`Partial<Record<CollectibleSlot, { itemId: string; variant: string }>>`).
  - `toggleEquipItem(records, itemId, variant)`: if currently equipped, unequips it; if owned & unequipped, sets `equipped: true` on `(itemId, variant)` and `equipped: false` on all other records in the same `slot`. Ignores locked items.
- Initial Cosmo seed (`INITIAL_INVENTORY`):
  - Owned & equipped: `helmet_01` (`head`), `cape_social:red` (`back`), `boots_streak` (`feet`)
  - Owned & unequipped (ready to swap immediately): `cape_social:gold` (`back`), `badge_science` (`body`)
  - Locked at start (auto-unlocked as Cosmo finishes stops in standalone demo):
    - Stop 2 (`ela`) unlocks `gloves_ela` (`hands`)
    - Stop 3 (`art`) unlocks `brush_art` (`hands`)
    - Stop 4 (`math`) unlocks `visor_comeback` (`head`)
    - Stop 5 (`science`) unlocks `star_traveler` (`body`)

### 2. Mount Live Procedural 3D Gear on the Avatar in `src/world/WorldCanvas.tsx`
- Add 7 named anchor `THREE.Group` mounts directly inside the procedural avatar hierarchy so gear moves naturally with locomotion (`hover_glide`, `micro_stroll`, `ball_dribble`):
  - `headMount` (top/front of head), `backMount` (upper back), `bodyMount` (upper-right chest), `leftFootMount` & `rightFootMount` (attached to left/right legs), `leftHandMount` & `rightHandMount` (attached to left/right arms).
- Implement `syncAvatarGear(mounts, loadout)` called whenever `loadout` changes (with proper geometry/material `dispose()` for removed gear, zero biome rebuild):
  - `helmet_01`: `#1d4ed8` blue dome cap + `#38bdf8` front brim + crisp `"10"` `CanvasTexture` decal in `#fde047`.
  - `visor_comeback`: curved translucent cyan eye visor (`#38bdf8`, `opacity: 0.78`) + `#fbbf24` gold frame trim.
  - `cape_social` (`red`/`gold`/`teal`): flowing trapezoid cape in variant main/trim colors anchored at `backMount`, gently waving (`sin(t * 5)`) when moving.
  - `badge_science`: miniature cyan planet sphere (`#38bdf8`) + tilted gold Saturn ring (`#fde047`) on `bodyMount`.
  - `star_traveler`: crisp 5-point gold star (`#fbbf24`) on `bodyMount`.
  - `boots_streak`: twin `#f97316` orange boots with `#fde047` gold cuffs on `leftFootMount` and `rightFootMount`.
  - `gloves_ela`: twin `#8b5cf6` violet gloves with `#ddd6fe` cuffs on `leftHandMount` and `rightHandMount`.
  - `brush_art`: `#f59e0b` amber paintbrush handle + `#ec4899` pink bristle tip angled outward in `rightHandMount`.
- **Live Turn-to-Face Preview (No Second Canvas):**
  - Pass `isInventoryOpen: boolean` into `WorldCanvas`.
  - While `isInventoryOpen` is `true`, smoothly lerp the avatar to face the camera (and shift camera look target slightly right so the avatar is framed cleanly on the left half of the viewport beside the open drawer!). When closed, smoothly lerp back to trail-facing orientation.

### 3. Create `src/world/InventoryDrawer.tsx` (Slide-Over Trophy Bag UI)
- Translucent dark side drawer (`fixed right-0 top-14 bottom-0 z-40 w-[370px] max-w-[92vw] bg-[#121622]/95 backdrop-blur-md border-l border-white/10`), dismissible via `✕` or `Esc`.
- Header: `"Trophy Bag"`, subtitle `"{equippedCount}/5 equipped · {ownedCount} owned · Only one per slot."`, close `✕`.
- Grouped by the 5 `SLOTS` (`Head`, `Back (capes)`, `Body`, `Feet`, `Hands`), each showing `"{owned} owned · {equipped} equipped"` (or `"none owned yet"`).
- Each tile renders:
  - Clean inline SVG icon matching the item's colors (grayscale + dimmed at `opacity: 0.5` when locked).
  - Item title (including variant, e.g. `"Social Cape · Gold"`), status pill (`Equipped` in `#58b6fa`, `Equip` in `white/10`, or `Locked` in `white/5`), and mnemonic text (shown ONLY for owned/equipped items; hidden for locked items).
  - Clicking an `owned` tile equips it immediately (replacing any other item in that slot); clicking an `equipped` tile unequips it.
  - Include a subtle `"Unequip all"` button or per-slot clear feel without clutter.

### 4. Wire Into `src/App.tsx` & Embed Contract
- Add a **`Trophy Bag`** button with an owned-count pill badge (e.g., `Trophy Bag · 5`) in the top HUD bar next to `3D World | 2D Blocks`.
- Wire lesson completion -> unlock mapping in `standalone` mode: completing Stops 2, 3, 4, or 5 unlocks the matching item if not yet owned and shows a calm toast (`"Unlocked Word Gloves — Open Trophy Bag to wear it"`).
- Log `{ type: "WEAVR_EQUIP_CHANGE", loadout, equippedCount }` inside the collapsible `"Embed Event Log"` pill whenever gear changes, and expose optional `inventory` + `onEquipChange` props on `StudentWorldProps`.

Verify:
1. Equipping `Social Cape · Gold` swaps off `Social Cape · Red` in the UI AND turns the 3D avatar's cape from red to gold immediately with zero scene reload.
2. Unequipping `Number Helmet` removes it from the 3D avatar's head immediately.
3. Completing Stop 2 (`ela`) unlocks `Word Gloves`, which can then be equipped onto the avatar's 3D hands.
4. Zero TypeScript errors, zero console errors, zero emojis, and zero forbidden words.
````
