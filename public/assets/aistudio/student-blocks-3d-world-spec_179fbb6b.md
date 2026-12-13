# Weavr Student Blocks — 3D Interactive World Specification

> **Status:** Spec v1.0 (Pre-Prototype)  
> **Target Surface:** Student Capability Path (`/s/[token]`, embedded inside `src/components/student-path/BlockFlip.tsx`)  
> **Prototype Host:** Google AI Studio Build (`React 19 + TypeScript + Vite + Tailwind + plain three`)  
> **Companion Prompt:** [student-blocks-3d-ai-studio-prompt.md](student-blocks-3d-ai-studio-prompt.md)  
> **Task Roadmap:** [student-blocks-3d-plan.md](../tasks/student-blocks-3d-plan.md)

---

## 1. Product Goal & Design Thesis

Turn the transition from lesson card to lesson card inside Weavr's Student Blocks deck (`/s/[token]`) into a **focused, progressive, exploratory 3D journey** set inside the student's active interest world — without turning classwork into a distracting open-world game.

### The Core Architectural Split
1. **3D World Canvas = Navigational & Atmospheric Shell Only.**  
   Renders the student's interest world, sequential lesson stations along a guided 3D spline trail, avatar locomotion between stations, padlock gating, and lightweight ambient delight.
2. **2D DOM Pop-Out = Lesson Execution Surface.**  
   Arriving at or tapping an unlocked station smoothly pauses/dims the 3D canvas and pops out the existing Weavr 2D lesson card (`Start` / `Try` / `Check` / `Next`). Reading passages, `DrawPad` canvases, YouTube hooks, multiple-choice buttons, and inputs stay crisp, accessible, and 100% reusable inside `BlockFlip.tsx`.
3. **Locked Academic Core, Swappable Biome Surface.**  
   One procedural 3D engine driven by a declarative `BiomeConfig` table proves Weavr's core thesis: the Grade 2 academic core (objective, standard, answer key, completion criteria) stays byte-identical across **Space**, **Bugs (Micro-Grass)**, and **Sports** — only the world, locomotion, and story nouns change.

---

## 2. Focus vs. Exploration Balance (Guardrails)

K–6 students on classroom Chromebooks need magic without rabbit holes. Every motion and interaction parameter is explicitly bounded:

| Dimension | Rule | Why |
|---|---|---|
| **Path Topology** | Single curved `THREE.CatmullRomCurve3` rail placing lesson waypoints `0 .. N-1` in strict sequential order | Zero getting lost, zero walking off cliffs, unmistakable forward progress |
| **Primary Movement** | 1-tap progression: clicking the active/next unlocked waypoint, clicking the primary HUD action (`Go to Stop N` / `Open Stop N`), or pressing `Space` / `Enter` glides the avatar along the spline (`1.2s–1.8s`, cubic ease-out) | Effortless on trackpads, touchscreens, and keyboards |
| **Bounded Look-Around** | Pointer drag (or `←`/`→` micro-orbit) tilts camera within **±25° yaw** and **±12° pitch**, gently spring-returning when moving to the next station | Feels spatial and alive without disorienting the child or losing sight of the path |
| **Ambient Curiosity Props** | Max **2–3 passive tappable props** per segment between stations (e.g., spinning satellite ping, waving ladybug, bouncing cone/whistle). One subtle animation + soft CSS/WebAudio chime; zero popups, zero timers, zero coins/XP grind | Rewards brief curiosity without competing with the lesson |
| **Lesson Focus Lock** | Opening any lesson card immediately pauses heavy 3D ticks (or drops to gentle idle) and dims canvas with `rgba(0,0,0,0.68)` + `backdrop-filter: blur(3px)` | 100% cognitive focus on the lesson activity |
| **Locked Waypoint Feedback** | Tapping a locked station never moves the avatar; padlock shakes (`500ms`), status hint points to the current unlocked stop, and camera gently nudges toward the active stop | Enforces sequential pacing calmly |
| **Reduced Motion & 2D Escape Hatch** | `prefers-reduced-motion: reduce` snaps instantly between stations; header always exposes a 1-click **2D Blocks** switch (and auto-falls back if WebGL fails) | Classroom accessibility + low-end Chromebook resilience |

---

## 3. Non-Negotiable Weavr Fail-Closed Invariants

Any prototype built in Google AI Studio or embedded into Weavr MUST enforce every invariant below:

1. **First Name Only (`AGENTS.md` #1):** Student identity contains ONLY `{ id, firstName }`. Zero last names, emails, login forms, password inputs, or student photos.
2. **Anonymous Capability Path (`AGENTS.md` #2):** No auth prompts, sign-in screens, or session storage of PII.
3. **Zero Secret Keys or External API Calls (`AGENTS.md` #3):** Pure client-side rendering; zero `NEXT_PUBLIC_*` secrets, zero live LLM API calls.
4. **Zero AI Chat / Automated Remediation (`AGENTS.md` #4):** No chatbot, mascot tutor, or AI hint dialogue talking to the child inside the 3D world or lesson modal.
5. **Sequential Lock Gating (`src/lib/student-path/deck.ts`):** Upcoming lesson stops remain locked until earlier stops complete (`isBlockUnlocked`).
6. **Zero Emoji Anywhere (`weaver-design`):** Never render Unicode emoji in UI, 3D decals, or copy. Use typographic star burst marks (`✦ ★ ✧ ●`), geometric shapes, and the inline SVG padlock (`#d4d4d8` body/shackle, `#3f3f46` keyhole).
7. **Forbidden Student Copy (`src/lib/switch-requests/model.ts`):** Student-facing text MUST NOT match:
   ```ts
   /\b(?:non-adjacent|adjacent|not next to|galaxy map|ready to travel|travel)\b/i
   ```
   Use `"move"`, `"head to"`, `"next stop"`, `"world"`, `"trail"`, or `"path"` instead.
8. **Lazy Media Embeds (`e2e/student-blocks.spec.ts`):** Never mount `<iframe>` elements until the student opens a video hook block.

---

## 4. Visual & Brand Tokens (Synced to Live Codebase)

Source of truth: `src/app/globals.css`, `src/lib/blocks/library.ts`, `src/lib/room/types.ts`, and `weaver-design`.

### Pin Role Palette (`FACE`)
Every 3D waypoint beacon, gate ring, and pop-out lesson card uses the exact 4-role palette:

| Role | Kicker | Background (`bg`) | Ink (`ink`) | Meaning |
|---|---|---|---|---|
| `start` | `Start` | `#ffe566` (`--pin-hook`) | `#3b2500` (`--pin-hook-ink`) | Story hook, video intro, reading passage |
| `try` | `Try` | `#6ec8ff` (`--pin-try`) | `#04233a` (`--pin-try-ink`) | Practice, `DrawPad`, manipulatives, riddles |
| `check` | `Check` | `#7dffb3` (`--pin-check`) | `#04301a` (`--pin-check-ink`) | Formative checks, multiple-choice, written check |
| `next` | `Next` | `#e4a7ff` (`--pin-next`) | `#2a0840` (`--pin-next-ink`) | Creative synthesis, art studio, matching games |

### Supporting UI Tokens
- **Student Backdrop:** `#000000` (`--student-bg`), HUD surface `#121622` / `rgba(6, 12, 24, 0.88)` with `1px solid rgba(255,255,255,0.12)`
- **Locked Veil & Padlock:** `#3f3f46` (`--student-lock`), padlock fill `#d4d4d8`, keyhole `#3f3f46`
- **Signals:** Mint `#48e29a`, Blue `#58b6fa`, Coral `#f87171`
- **Radii:** Cards `1.35rem` (`--radius-pin`), Panels `1.5rem`, Pills `999px`
- **Easing:** `cubic-bezier(0.22, 1, 0.36, 1)` (`--ease-pin`)
- **Typography:** Display serif (`Fraunces`, fallback `Georgia, "Newsreader", serif`) for kid-facing titles and lesson text; `Plus Jakarta Sans` (fallback system sans) for chrome and HUD pills. Kickers are `10px–11px` uppercase bold (`0.14em–0.16em`); titles and buttons use Sentence case.

---

## 5. Embeddable TypeScript Contract (`StudentWorldProps`)

Designed to drop directly into `src/components/student-path/BlockFlip.tsx` (Phase 3) with zero translation layer. Types mirror `src/lib/student-path/deck.ts`, `src/lib/lesson/space-pins.ts`, `src/lib/avatars/look.ts`, and `src/lib/collectibles/catalog.ts`.

```ts
export type BlockRole = "start" | "try" | "check" | "next";
export type BlockSubject = "hook" | "ela" | "art" | "math" | "science";
export type BiomeId = "space" | "bugs" | "sports";

export interface WorldBlock {
  id: string;
  role: BlockRole;
  kind:
    | "video.story"
    | "text.question"
    | "image.draw"
    | "image.art"
    | "riddle"
    | "pbl.manipulative"
    | "text.read"
    | "text.write"
    | "game.brain"
    | "placeholder";
  subject: BlockSubject;
  title: string;
  instr: string;
  cta: string;
  dur?: number;
  videoSrc?: string;
  choices?: { id: string; text: string; ok?: boolean }[];
  passage?: string[];
  target?: number; // for pbl.manipulative (default 10 for Grade 2, e.g. 24 for Grade 3)
  riddle?: { clues: string[]; answer: string };
  demo?: boolean;
}

export interface WorldStudent {
  id: string;
  firstName: string; // First name ONLY (fail-closed)
}

export interface WorldAvatarAppearance {
  face: string;      // matches nodeLook(seed).face
  hair: string;      // matches nodeLook(seed).hair
  shirt: string;     // matches nodeLook(seed).shirt
  ringColor: string; // matches PACK_COLORS[packId]
  equipped?: Partial<Record<"head" | "back" | "body" | "feet" | "hands", { itemId: string; variant: string }>>;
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
  lessonTitle: string;
  blocks: WorldBlock[];
  completedIds: string[];
  /** Called when a student finishes a pop-out activity; maps 1:1 to POST /api/student-path/[token]/session */
  onBlockComplete: (event: WorldBlockCompletion) => void | Promise<void>;
  /** Optional host hook when a lesson opens or a locked stop is tapped */
  onBlockOpen?: (blockId: string) => void;
  onLockedTap?: (blockId: string) => void;
  /** Lets host toggle back to 2D mosaic grid inside /s/[token] */
  onRequest2DFallback?: () => void;
  /** True only in AI Studio standalone mode (shows demo biome switcher & student preview) */
  standalone?: boolean;
}
```

### PackId → BiomeId Mapping (Future Host Adapter)
Weavr's canonical DB packs (`src/lib/switch-requests/model.ts`) map cleanly onto the engine:
- `pack_space` → `"space"`
- `pack_animals` → `"bugs"` *(backyard micro-world; can split into `pack_bugs` later if added to DB)*
- Future `pack_sports` → `"sports"`
- Fallback for unbuilt packs (`pack_cooking`, `pack_video_games`, `pack_music`, `pack_fashion`): fall back gracefully to `"space"` theme tokens or 2D Blocks view until their `BiomeConfig` row is authored.

### Optional Iframe Bridge (20-Line `postMessage` Adapter)
If the AI Studio build is ever previewed inside an `<iframe>` before direct React extraction:
- Host → World: `{ type: "WEAVR_WORLD_INIT", payload: { student, avatar, biome, lessonTitle, blocks, completedIds } }`
- World → Host: `{ type: "WEAVR_BLOCK_COMPLETE", payload: WorldBlockCompletion }`
- World → Host: `{ type: "WEAVR_REQUEST_2D_FALLBACK" }`

*(Ponytail note: validate `event.origin` on both ends when wired to a host; no custom RPC library needed.)*

---

## 6. Data-Driven Biome Architecture (`BiomeConfig`)

**One `WorldCanvas` engine renders all biomes.** Adding a new interest pack in the future means adding one data entry to `BIOMES`, never duplicating camera, spline, raycasting, or lock logic.

```ts
export interface BiomeConfig {
  id: BiomeId;
  label: string;           // e.g. "Space", "Bugs", "Sports"
  accentHex: string;       // pack accent color
  skyTopHex: string;
  skyBottomHex: string;
  fogHex: string;
  fogNear: number;
  fogFar: number;
  groundHex: string;
  pathHex: string;
  cameraHeight: number;    // e.g. 1.6 for space/sports, 0.48 for shrunk-down bugs!
  cameraFollowDist: number;
  locomotion: "hover_glide" | "micro_stroll" | "ball_dribble";
  ambientLightIntensity: number;
  sunHex: string;
  sunIntensity: number;
  pathControlPoints: [number, number, number][];
}
```

### Concrete Blueprint for the 3 Launch Biomes

#### Biome A: `space` — Station Luna Orbital Walkway (`pack_space`, `#38bdf8`)
- **Atmosphere:** Deep cosmic twilight (`#05070e` → `#0d1b38`), instanced 600-star field dome, distant ringed planet & floating lunar rocks in background, soft cyan rim lighting.
- **Path & Scale:** Elevated luminous lunar walkway curving gently between crater platforms (`cameraHeight: 1.7`).
- **Locomotion (`hover_glide`):** Student avatar hovers slightly above the walkway with gentle vertical bob (`sin(t * 3) * 0.08`) and soft cyan thruster glow rings beneath their boots; leans slightly forward during transit.
- **Station Markers:** Glowing orbital docking pads ringed in the block's `FACE[role].bg` color; locked stops display a translucent hexagonal energy barrier + padlock badge.
- **Ambient Curiosity Props (2–3/segment):** Mini radar dish that tilts and pings; floating comet crystal that spins; small rover drone that blinks its headlight.

#### Biome B: `bugs` — Shrunk-Down Micro-Grass Meadow (`pack_animals` / micro-world, `#48e29a`)
- **Atmosphere:** Warm sunlit morning sky (`#7dd3fc` → `#fef9c3`), warm ground fog (`#dcfce7`) creating magical depth of field.
- **Path & Scale (The "Honey, I Shrunk the Kids" Magic):** Low ground-hugging camera (`cameraHeight: 0.52`) looking slightly up along a winding warm pebble-and-moss trail flanked by **300+ instanced towering translucent grass blades (`3.5m–5.5m` tall)** gently swaying in the breeze, oversized clover canopies, and giant glowing morning dewdrops.
- **Locomotion (`micro_stroll`):** Student avatar walks energetically along the dirt/pebble path with rhythmic step bob (`abs(sin(t * 8)) * 0.09`) and arm/leg swing while towering grass blades part along the trail edges.
- **Station Markers:** Flat mushroom-cap / flower-petal clearings ringed in `FACE[role].bg`; locked stops have crossed dewdrop twig-arches + padlock badge.
- **Ambient Curiosity Props (2–3/segment):** Red-and-black procedural ladybug on a leaf that wiggles its antennae when tapped; giant translucent dewdrop that ripples/bounces; tiny glowing firefly lantern hovering near a clover stem.

#### Biome C: `sports` — Sunlit Championship Field (`#f59e0b` / `#48e29a`)
- **Atmosphere:** Crisp afternoon blue sky (`#38bdf8` → `#e0f2fe`), stadium light towers in the far perimeter, vibrant striped green turf with crisp white chalk lines and a painted side-court zone.
- **Path & Scale:** Sweeping chalk-lined athletic lane weaving past training cones toward a mini stadium goal/hoop zone (`cameraHeight: 1.65`).
- **Locomotion (`ball_dribble`):** Student avatar jogs down the lane while actively **dribbling a low-poly soccer ball** rolling cleanly ahead of their feet (`ball.rotation.x += speed`) — plus a compact biome sub-toggle (`Soccer` / `Basketball`) on the Sports prop bar that swaps the ball to an orange **bouncing basketball** (`ball.position.y = r + abs(sin(t * 9)) * 0.72`)!
- **Station Markers:** Glowing turf training rings / court circles in `FACE[role].bg` with numbered sideline pylons; locked stops display crossed bright barrier cones + padlock badge.
- **Ambient Curiosity Props (2–3/segment):** Mini training cone that wobbles when tapped; stadium horn/flag pennant that waves; floating mini basketball hoop that swishes its net ring.

---

## 7. Avatar & Waypoint Engineering

### Procedural Student Avatar (Zero GLB Dependency)
- Built from ~12 lightweight Three.js primitives (rounded capsule torso in `avatar.shirt`, sphere head in `avatar.face`, stylized hair cap in `avatar.hair`, dark dot eyes, subtle floating halo ring in `avatar.ringColor`, swinging arms/legs).
- Optional lightweight visual hooks for `avatar.equipped`: e.g. `head` helmet dome, `back` flowing cape triangle, `feet` glowing boots — proving future Trophy Bag integration without heavy mesh rigs.

### Waypoint State Machine
Each block `i` in `blocks[]` is placed evenly along `spline.getPointAt(u_i)` (`u_i = i / Math.max(1, N - 1)`):
1. **Completed (`completedIds.includes(block.id)`):** Soft steady role glow, crisp checkmark disc (`✓`) hovering above pad, clickable to review (or calm completed state).
2. **Active / Unlocked (`isBlockUnlocked(i, completedIds, blocks)` && !done):** Breathing highlight ring in `FACE[role].bg`, floating numbered pill (`1..N`) + title billboard (`CanvasTexture` sprite), gently bobbing beacon. Clicking either moves the avatar there first (if not already parked) and auto-opens the lesson card on arrival, OR opens immediately if already standing at that stop.
3. **Locked (`!unlocked`):** Desaturated `#3f3f46` barrier gate + `#d4d4d8/#3f3f46` padlock badge. Clicking triggers a `500ms` horizontal shake + brief HUD prompt (`"Finish Stop X first"`).
4. **Unlock Celebration:** Upon lesson completion, emit a lightweight 3D/DOM star burst (`✦ ★ ✧ ●`), shatter/fade the next station's barrier ring, and present a clear `"Move to Stop N+1"` pulse (or smoothly advance along the spline after a `550ms` beat).

---

## 8. Pop-Out Lesson Card Spec (2D DOM Layer)

Matches `BlockFlip.tsx` (`max-w-[460px]`, `min-h-[500px]`, `rounded-[1.35rem]`, filled with `FACE[block.role].bg` and `FACE[block.role].ink`):
- **Header:** Role kicker (`START`/`TRY`/`CHECK`/`NEXT`), step badge (`1..N` or `✓`), close button (`✕`).
- **Body:** Serif title + concise kid-facing instruction + activity panel:
  - `video.story`: Story scene card (lazy-loaded YouTube embed if `videoSrc` provided, or interactive storyboard scrubber in standalone demo) with watch-progress bar (`>= 90%` unlocks CTA, matching `BlockFlip.tsx`).
  - `text.question`: 3 rounded-pill choice buttons (`A`/`B`/`C`) tracking `attempts` & `errorLog`.
  - `image.draw` / `image.art`: Working HTML5 `<canvas>` `DrawPad` (pointer draw, Undo, Clear; `>= 1` stroke unlocks CTA).
  - `pbl.manipulative`: Interactive Ten-Rod / One-Cube counter targeting `block.target ?? 10` (matching `BlockFlip.tsx` lines 1180–1245; `10` for Grade 2, `24` for Grade 3).
  - `riddle`: Clues reveal (`Need a clue?`) + text input matching `isCorrectRiddle`.
  - `game.brain`: 3-pair matching tiles (`10 / 5+5`, `12 / 6+6`, `16 / 8+8`).
- **Footer:** Full-width pill CTA (`activeBlock.cta`), disabled at `opacity: 0.45` until completion criteria met. On submit, calculates `dwellMs = Math.max(1000, Date.now() - openedAt)` and invokes `onBlockComplete(WorldBlockCompletion)`.

---

## 9. Example Grade 2–3 Outputs

Concrete expected outputs for the live Grades 2–3 wedge (same 3D engine and same `WorldBlock` schema; zero extra components).

### 9.1 End-to-End 5-Stop Progression (Grade 2 vs. Grade 3)

| Stop | Role & Color | 3D World Beat | Grade 2 Pop-Out Output | Grade 3 Pop-Out Output |
|---|---|---|---|---|
| **1** | `Start` `#ffe566` | Avatar starts on Pad 1; Stops 2–5 show dimmed barrier + padlock | `video.story`: Story preview (`>= 90%` scrubber) -> burst `✦ ★ ✧ ●` -> Gate 2 opens, avatar glides/strolls/dribbles `1.5s` to Stop 2 | Same story hook framing a Grade 3 mission (e.g., *Four Equal Solar Panels*, *Four Clover Leaves*, *Four-Quarter Match*) |
| **2** | `Check` `#7dffb3` | Camera parks at Pad 2; tapping Stop 3 shakes its padlock (`500ms`) | `text.question`: Sight-word check (`"blue"` out of 3 pills); wrong pick logs `errorLog` calmly | `text.question` with 2-sentence `passage`: Main-idea / detail comprehension check (3 pills) |
| **3** | `Try` `#6ec8ff` | Avatar advances to Pad 3; 2–3 ambient props along segment respond on tap | `image.draw`: `DrawPad` with guide shape — draw 1 line to split into **2 equal halves** | `image.draw`: `DrawPad` with guide shape — draw lines to split into **4 equal fourths** |
| **4** | `Try` `#6ec8ff` | Avatar advances to Pad 4; completed Stops 1–3 show steady `✓` badges | `pbl.manipulative` (`target: 10`): Build **10** (fuel cells / dewdrops / points) with Ten Rods & One Cubes | `pbl.manipulative` (`target: 24`): Build **24** (2 ten rods + 4 one cubes) to show place value & equal groups |
| **5** | `Next` `#e4a7ff` | Avatar arrives at final clearing/arch; completion lights full trail (`5 of 5 done`) | `riddle`: 2 progressive clues + single-word guess (`window` / `dew` / `whistle`) | `riddle`: Grade 3 science/cause-and-effect riddle with 2 evidence clues (`gravity` / `pollen` / `friction`) |

### 9.2 Example `WorldBlock` Fixtures (Grade 2 Space & Grade 3 Bugs)

```json
{
  "id": "math",
  "role": "try",
  "kind": "pbl.manipulative",
  "subject": "math",
  "title": "Make Ten Fuel Cells",
  "instr": "Use ten rods and one cubes to build 10 fuel cells.",
  "cta": "That's 10",
  "target": 10
}
```

```json
{
  "id": "ela",
  "role": "check",
  "kind": "text.question",
  "subject": "ela",
  "title": "Clover Trail Report",
  "passage": [
    "Pip counted four tall clover stems shading the pebble trail before sunrise.",
    "Because each leaf caught cool mist, the beetles had four equal water bowls."
  ],
  "instr": "Why did the beetles have water on the trail?",
  "choices": [
    { "id": "a", "text": "Each clover leaf caught cool morning mist", "ok": true },
    { "id": "b", "text": "A garden hose sprayed the rocks at noon", "ok": false },
    { "id": "c", "text": "The beetles carried buckets from the pond", "ok": false }
  ],
  "cta": "Lock in my answer"
}
```

### 9.3 Example Emitted Telemetry Output (`WorldBlockCompletion` -> Host Session `POST`)

When Cosmo misses once (`"planet"`), then selects `"blue"` and submits Stop 2 after 19 seconds, the 3D world emits:

```json
{
  "blockId": "ela",
  "subject": "ela",
  "dwellMs": 19240,
  "attempts": 2,
  "durationSec": 19,
  "errorLog": ["planet"],
  "completedBlockIds": ["hook", "ela"]
}
```

In Phase 3, `BlockFlip.tsx` forwards this 1:1 to `POST /api/student-path/[token]/session`:

```json
{
  "studentId": "student-cosmo",
  "completedBlockIds": ["hook", "ela"],
  "blockMs": { "ela": 19240 },
  "blockEvents": [
    {
      "blockId": "ela",
      "subject": "ela",
      "attempts": 2,
      "durationSec": 19,
      "errorLog": ["planet"]
    }
  ]
}
```

---

## 10. Chromebook Performance & Accessibility Budget

| Constraint | Budget / Implementation |
|---|---|
| **Dependencies** | `three` + `@types/three` ONLY (zero `@react-three/fiber`, zero `@react-three/drei`, zero physics engines, zero external CDN models/fonts required to boot) |
| **Geometry Budget** | `< 40,000` triangles total; `< 40` draw calls per frame |
| **Instancing** | Grass blades, stars, pebbles, and distant clouds MUST use `THREE.InstancedMesh` |
| **Pixel Ratio** | `renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))` |
| **Cleanup** | Full `dispose()` of geometries, materials, textures, and `cancelAnimationFrame` on unmount or biome switch; handle `webglcontextlost` gracefully |
| **Fallback** | Wrap `WorldCanvas` in a WebGL capability check + ErrorBoundary that cleanly renders the **2D Blocks Mosaic** fallback with identical `blocks` & `completedIds` state |
| **Keyboard Controls** | `←` / `→` look or step focus, `Enter` / `Space` advance or open current stop, `Esc` closes lesson overlay |
| **Reduced Motion** | Honor `window.matchMedia("(prefers-reduced-motion: reduce)")` — disable idle sway/bob and teleport smoothly on advance |

---

## 11. Known Simplifications & Upgrade Paths (`ponytail:`)

- `ponytail: procedural primitives + CanvasTexture decals instead of rigged GLB characters — upgrade to lightweight glTF/GLB assets only after classroom playtesting confirms the biome loop.`
- `ponytail: spline rail + sine-wave physics (hover/stroll/dribble) instead of Rapier/Cannon physics engine — zero bundle weight and zero collision bugs; upgrade only if free-roam mini-games are ever added.`
- `ponytail: 3 launch biomes (space, bugs, sports) instead of all 6 DB packs — proves the BiomeConfig schema first; add cooking/video_games/music/fashion rows later without touching WorldCanvas.`
- `ponytail: plain three.js imperative module instead of @react-three/fiber — avoids React 19 reconciler breakage in both Google AI Studio and Weavr Next 16.`
