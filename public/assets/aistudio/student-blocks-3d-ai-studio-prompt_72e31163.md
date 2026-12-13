# Google AI Studio Build Prompt — Weavr 3D Student Blocks World

> **How to use:** Copy everything inside the **Master Prompt** code block below and paste it directly into **Google AI Studio (Build)**.  
> **Companion Spec:** [student-blocks-3d-world-spec.md](student-blocks-3d-world-spec.md)  
> **Target Output:** A runnable React + TypeScript + Tailwind + plain `three` prototype designed to embed cleanly into Weavr's `/s/[token]` student deck (`BlockFlip.tsx`).

---

## 1. Master Prompt (Copy & Paste into Google AI Studio)

````markdown
Build a production-clean, embeddable **3D Interactive Student Blocks World** prototype for **Weavr** (a K–6 educational app for Grade 2–4 students).

### 1. Product Vision (Read Carefully)
Today, students complete a sequential deck of 5 lesson blocks (`Start` -> `Check` -> `Try` -> `Try` -> `Next`) as flat 2D cards. Your job is to wrap that exact lesson progression in a **focused, progressive, exploratory 3D world** personalized to the child's interest:
- **The 3D world is the navigational shell between lessons**, NOT a distracting open-world game.
- All lesson stops sit sequentially along a smooth curved 3D spline rail (`THREE.CatmullRomCurve3`).
- Completing a lesson unlocks the next gate and glides/walks/dribbles the student's procedural 3D avatar smoothly along the path (`~1.5s`) to the next station.
- **Pop-out 2D lesson cards:** Clicking or arriving at an unlocked station softly dims/pauses the 3D world and pops out a crisp, accessible **2D DOM lesson card** (never put text inputs, drawing canvases, or quizzes inside 3D WebGL meshes).
- **Focus + Bounded Exploration:** Students cannot wander off the path. Between stops they can gently look around by dragging (`clamp yaw ±25 deg`, `clamp pitch ±12 deg`, smooth spring return on advance) and tap 2–3 passive ambient curiosity props per segment (e.g., spinning satellite ping, waving ladybug, wobbling training cone) with zero popups, zero timers, and zero coins/XP grind.

### 2. Strict Technical & Weavr Guardrails (Non-Negotiable)
- **Stack:** React 19 + TypeScript + Vite + Tailwind CSS + **plain `three` (`three` + `@types/three`) ONLY**.
- **STRICT BANS:**
  - Do NOT install or use `@react-three/fiber`, `@react-three/drei`, `cannon-es`, `rapier`, or any external `.glb` / `.gltf` / `.hdr` / CDN texture or image URLs. Build 100% procedural Three.js geometries + `CanvasTexture` decals so it boots reliably offline and ports cleanly into Next.js 16 / React 19.
  - **NO EMOJI ANYWHERE** in code, labels, buttons, or 3D decals. Use geometric marks (`✦ ★ ✧ ●`, `✓`, `✕`) and an inline SVG padlock (`#d4d4d8` body/shackle, `#3f3f46` keyhole).
  - **NO AI CHAT / NO TUTOR BOT:** Never add a chatbot, AI helper, or automated remediation dialog talking to the child.
  - **FIRST NAME ONLY:** Show only the student's first name (`Cosmo`). Never show last names, emails, logins, or passwords.
  - **FORBIDDEN STUDENT COPY:** Never use the words `galaxy map`, `ready to travel`, `travel`, `adjacent`, `non-adjacent`, or `not next to` anywhere in student-facing UI text. Use `move`, `head to`, `next stop`, `trail`, or `world`.
  - **ZERO EXTERNAL API CALLS / ZERO SECRETS:** 100% client-side with seeded fixture data.

### 3. Exact 6-File Modular Architecture (Built for Future Embedding)
Keep all 3D world code cleanly isolated under `src/world/` so it can be copied directly into Weavr's existing Next.js app later:

1. `src/world/types.ts` — Export exact embed contract types:
   - `BlockRole = "start" | "try" | "check" | "next"`
   - `BlockSubject = "hook" | "ela" | "art" | "math" | "science"`
   - `BiomeId = "space" | "bugs" | "sports"`
   - `SportsBallMode = "soccer" | "basketball"`
   - `WorldBlock`: `{ id, role, kind ("video.story" | "text.question" | "image.draw" | "pbl.manipulative" | "riddle"), subject, title, instr, cta, dur?, passage?, choices?, target?, riddle?: { clues: string[]; answer: string } }`
   - `GradeLevel = "2" | "3"`
   - `WorldStudent`: `{ id: string; firstName: string }`
   - `WorldAvatarAppearance`: `{ face: string; hair: string; shirt: string; ringColor: string; equipped?: { head?: string; back?: string; feet?: string } }`
   - `WorldBlockCompletion`: `{ blockId: string; subject: BlockSubject; dwellMs: number; attempts: number; durationSec: number; errorLog: string[]; completedBlockIds: string[] }`
   - `StudentWorldProps`: `{ student, avatar, biome, sportsBallMode?, lessonTitle, blocks, completedIds, onBlockComplete, onBlockOpen?, onLockedTap?, onRequest2DFallback?, standalone? }`
   - Also export `FACE` color tokens (exact Weavr palette):
     - `start`: `{ bg: "#ffe566", ink: "#3b2500", kicker: "Start" }`
     - `try`: `{ bg: "#6ec8ff", ink: "#04233a", kicker: "Try" }`
     - `check`: `{ bg: "#7dffb3", ink: "#04301a", kicker: "Check" }`
     - `next`: `{ bg: "#e4a7ff", ink: "#2a0840", kicker: "Next" }`
   - Export `isBlockUnlocked(index: number, completedIds: string[], blocks: WorldBlock[]): boolean` (strict sequential gating: index 0 always unlocked; index `i > 0` unlocked only when every earlier block `0..i-1` is in `completedIds`).

2. `src/world/biomes.ts` — One declarative `BIOMES: Record<BiomeId, BiomeConfig>` map driving the single 3D engine:
   - **`space` (Space — Station Luna Orbital Walkway, accent `#38bdf8`)**:
     - Deep twilight sky (`#05070e` -> `#0d1b38`), `THREE.InstancedMesh` starfield (600 stars), distant ringed planet + drifting low-poly asteroids in background, elevated glowing lunar walkway curving across craters.
     - Camera height `1.75`.
     - Locomotion: `hover_glide` — avatar hovers gently above the path (`sin(t * 3) * 0.08`) with glowing cyan thruster ring beneath boots and slight forward pitch while moving.
     - Waypoint gates: glowing orbital docking rings in `FACE[role].bg`; locked stops have a translucent hexagonal energy shield + padlock badge.
     - 2–3 tappable ambient props per segment: mini radar dish (spins + blinks), floating crystal beacon (pulses), tiny crater rover (nods headlight).
   - **`bugs` (Bugs — Shrunk-Down Micro-Grass Meadow, accent `#48e29a`)**:
     - Bright morning sky (`#7dd3fc` -> `#fef9c3`), soft sunlit ground fog (`#dcfce7`), warm dirt-and-pebble trail winding between oversized mossy stones.
     - **Shrunk-down scale illusion:** Low ground-hugging camera (`cameraHeight: 0.55`) looking slightly upward through **350+ instanced towering translucent emerald grass blades (`3.5m–5.5m` tall)** swaying gently in wind waves, plus oversized clover umbrellas and shimmering morning dewdrop spheres.
     - Locomotion: `micro_stroll` — energetic walking cycle (`abs(sin(t * 9)) * 0.08` bounce + alternating arm/leg swing) along the pebble path.
     - Waypoint gates: glowing mushroom-cap / petal clearings in `FACE[role].bg`; locked stops have crossed twig-and-dewdrop arches + padlock badge.
     - 2–3 tappable ambient props per segment: red-and-black procedural ladybug on a leaf (wiggles antennae), giant shimmering dewdrop (squashes/ripples), warm firefly orb (loops once).
   - **`sports` (Sports — Sunlit Championship Field, accent `#f59e0b`)**:
     - Crisp blue afternoon sky (`#38bdf8` -> `#e0f2fe`), distant stadium light towers, vibrant striped green turf pitch with crisp white chalk lane lines and painted arc markings.
     - Camera height `1.65`.
     - Locomotion: `ball_dribble` — supports `sportsBallMode`:
       - `"soccer"` (default): avatar jogs forward dribbling a procedural black-and-white soccer ball ahead of their feet (`ball.rotation.x += delta * 9`, subtle side-to-side tap).
       - `"basketball"`: swaps ball to an orange seamed basketball that bounces rhythmically beside the avatar's hand (`y = ballRadius + Math.abs(Math.sin(t * 9.5)) * 0.72`).
     - Waypoint gates: bright turf training rings + numbered sideline pylons in `FACE[role].bg`; locked stops have crossed bright barrier cones + padlock badge.
     - 2–3 tappable ambient props per segment: training cone (wobbles), sideline pennant flag (waves faster), mini basketball hoop/goal frame (swishes net ring).

3. `src/world/fixtures.ts` — Locked **Grades 2–3** Academic Core across all 3 biomes (exact same 5 skill objectives & answer keys per grade, interest-skinned story surface, driven by `grade: "2" | "3"`):
   - Student fixture: `{ id: "student-cosmo", firstName: "Cosmo" }`
   - Avatar fixture: `{ face: "#eabf98", hair: "#2b1d16", shirt: "#3d6cff", ringColor: "#38bdf8", equipped: { head: "helmet_01", back: "cape_social" } }`
   - **Grade 2 deck (`grade: "2"`, default)** — 5 sequential blocks per biome (`space`, `bugs`, `sports`):
     1. **`hook`** (`role: "start"`, `kind: "video.story"`, `subject: "hook"`, `dur: 60`):
        - Space: `"Sunny on Station Luna"` — `"Watch the story preview to launch today's mission."` / CTA `"Start the lesson"`
        - Bugs: `"Pip Under the Clover Canopy"` — `"Watch the story preview to start today's meadow walk."` / CTA `"Start the lesson"`
        - Sports: `"Warm-Up on Field Four"` — `"Watch the story preview to kick off today's session."` / CTA `"Start the lesson"`
     2. **`ela`** (`role: "check"`, `kind: "text.question"`, `subject: "ela"`):
        - Locked core: Identify the sight word `"blue"` from 3 choices (`a: "blue"` [ok: true], `b` & `c` themed nouns).
        - Space: `"Sight Word Signal"` — `"Sunny looked out at the blue planet. Which word is a sight word?"` (`blue` / `planet` / `window`)
        - Bugs: `"Sight Word Leaf"` — `"Pip spotted a blue beetle on the stem. Which word is a sight word?"` (`blue` / `beetle` / `clover`)
        - Sports: `"Sight Word Jersey"` — `"Maya passed to the blue jersey on the wing. Which word is a sight word?"` (`blue` / `jersey` / `whistle`)
     3. **`art`** (`role: "try"`, `kind: "image.draw"`, `subject: "art"`):
        - Locked core: Draw a line to split a shape into 2 equal halves (`>= 1` stroke unlocks CTA).
        - Space: `"Split the Moon"` — `"Draw a line to split the moon shape into 2 equal halves."` / CTA `"Save my drawing"`
        - Bugs: `"Split the Leaf"` — `"Draw a line to split the clover leaf into 2 equal halves."` / CTA `"Save my drawing"`
        - Sports: `"Split the Field"` — `"Draw a line to split the soccer pitch into 2 equal halves."` / CTA `"Save my drawing"`
     4. **`math`** (`role: "try"`, `kind: "pbl.manipulative"`, `subject: "math"`, `target: 10`):
        - Locked core: Build `10` using Ten Rods (`+10`) and One Cubes (`+1`).
        - Space: `"Make Ten Fuel Cells"` — `"Use ten rods and one cubes to build 10 fuel cells."` / CTA `"That's 10"`
        - Bugs: `"Make Ten Dewdrops"` — `"Use ten rods and one cubes to gather 10 morning dewdrops."` / CTA `"That's 10"`
        - Sports: `"Make Ten Practice Points"` — `"Use ten rods and one cubes to score 10 practice points."` / CTA `"That's 10"`
     5. **`science`** (`role: "next"`, `kind: "riddle"`, `subject: "science"`):
        - Space: `"The Floating Riddle"` — `"I have no rocket and no wings, yet astronauts look right through me to see the stars. What am I?"` (clues: `"You look through me to see the stars."`, `"Every spacecraft cabin has one."`, answer: `"window"`).
        - Bugs: `"The Dewdrop Riddle"` — `"I shine like glass on a blade of grass at sunrise, and I vanish when the noon sun warms me. What am I?"` (clues: `"I am made of tiny drops of morning water."`, `"Grass blades hold me after a cool night."`, answer: `"dew"`).
        - Sports: `"The Sideline Riddle"` — `"I have no voice of my own, yet one quick breath makes the whole field stop and listen. What am I?"` (clues: `"A referee wears me on a cord."`, `"Blow air through me to start or pause play."`, answer: `"whistle"`).
   - **Grade 3 deck (`grade: "3"`)** — reuses the exact same 5 activity renderers with Grade 3 academic rigor across all 3 biomes:
     1. **`hook`** (`video.story`): Four-part mission preview (`"Four Solar Panels on Station Luna"` / `"Four Clover Leaves on the Trail"` / `"Four Quarters on Field Four"`).
     2. **`ela`** (`text.question` with 2-sentence `passage`): Cause-and-effect reading comprehension check (3 choices; 1 correct, 2 plausible distractors).
     3. **`art`** (`image.draw`): Draw lines to split the guide shape into **4 equal fourths** (`>= 1` stroke).
     4. **`math`** (`pbl.manipulative`, `target: 24`): Build **24** (2 ten rods + 4 one cubes) to pack 24 rover batteries / 24 clover seeds / 24 team water bottles (`cta: "That's 24"`).
     5. **`science`** (`riddle`): Grade 3 force/nature riddle (`gravity` in Space, `pollen` in Bugs, `friction` in Sports; 2 clues each).

4. `src/world/WorldCanvas.tsx` — Plain Three.js 3D Engine Component:
   - Renders full-viewport WebGL canvas inside a responsive container; caps pixel ratio at `Math.min(window.devicePixelRatio, 1.5)`; keeps geometry `< 40k` tris and `< 40` draw calls.
   - Rebuilds scene cleanly when `biome` or `sportsBallMode` changes and disposes all geometries, materials, textures, and `requestAnimationFrame` handles on unmount.
   - Handles `webglcontextlost` and missing WebGL gracefully by invoking `onWebGLUnavailable` (triggers 2D Blocks fallback automatically).
   - **Procedural Student Avatar:** Rounded low-poly character colored with `avatar.face`, `avatar.hair`, `avatar.shirt`, glowing base ring in `avatar.ringColor`, optional lightweight helmet/cape accents, animated per biome locomotion.
   - **Waypoints along `THREE.CatmullRomCurve3`:**
     - Each stop displays a grounded beacon pad in `FACE[block.role].bg`, a crisp floating `CanvasTexture` label billboard (`1 · Title` or `✓ · Title`), and a glowing trail line connecting completed & unlocked segments.
     - Locked stops show a dimmed barrier gate + padlock billboard; clicking a locked stop triggers a `500ms` shake animation and fires `onLockedTap(block.id)`.
     - Clicking an unlocked stop moves the avatar smoothly along the spline (`1.2s–1.8s` cubic ease-out, or instant snap if `prefers-reduced-motion: reduce`) and opens the lesson card on arrival. If already parked at that stop, opens immediately.
   - **Camera Rig:** Smoothly follows behind and slightly above the avatar at `biome.cameraHeight`, looking forward down the spline toward the next stop; pointer drag adds bounded look offset (`yaw ±25°`, `pitch ±12°`) that springs smoothly back to `0` when moving to the next stop.
   - **Ambient Props:** Raycasted clicks on 2–3 themed props per segment play a short self-contained micro-animation (spin/wiggle/wobble/ripple) and nothing else.
   - **Focus Pause:** When `isModalOpen` is `true`, pause heavy avatar/ambient motion and keep rendering minimal so focus stays 100% on the lesson overlay.

5. `src/world/LessonOverlay.tsx` — Weavr 2D Pop-Out Lesson Card:
   - Centered dialog (`max-w-[460px]`, `min-h-[480px]`, `rounded-[1.35rem]`) over `rgba(0,0,0,0.68)` + `backdrop-blur-[3px]`, styled in `FACE[block.role].bg` and `FACE[block.role].ink` with Georgia/Fraunces serif heading.
   - Implements all 5 working interactive activities:
     - `video.story`: Clean animated procedural story-frame preview + interactive seek/play progress scrubber (`>= 90%` watched unlocks CTA, plus a `"Fast-preview 90%"` helper button for quick demoing).
     - `text.question`: If `block.passage` is present (Grade 3), render the 2-sentence serif reading box above 3 rounded-pill choice buttons (`A`/`B`/`C`); track `attempts` and `errorLog`.
     - `image.draw`: Working HTML5 `<canvas>` DrawPad with pointer drawing, Undo, Clear, stroke count (`>= 1` stroke unlocks CTA), and a subtle faint dotted outline of the target shape (moon / clover leaf / soccer pitch) as a guide.
     - `pbl.manipulative`: Interactive Ten-Rod & One-Cube builder with live total (`Target: {block.target ?? 10}`), `+ Ten rod`, `+ One`, click-to-remove blocks.
     - `riddle`: Clue reveal button (`Need a clue?`), text input, Enter feedback, and case-insensitive substring answer match.
   - Tracks `openedAt` timestamp (`dwellMs = Math.max(1000, Date.now() - openedAt)`), fires `✦ ★ ✧ ●` star burst animation on completion (`550ms`), then calls `onComplete(WorldBlockCompletion)`.
   - Dismissible via `Esc`, close `✕` button, or dimmed backdrop click.

6. `src/App.tsx` — Standalone Shell & 2D Blocks Fallback:
   - Compact dark translucent top HUD bar (`rgba(6,12,24,0.88)`, `border-white/10`):
     - Left: Student first name (`Cosmo`), grade + biome label (`Grade 2 · Space` or `Grade 3 · Bugs`), progress (`X of 5 done`), and lesson title.
     - Right:
       - Grade toggle (`Grade 2` | `Grade 3`) + Biome switcher pills (`Space` | `Bugs` | `Sports`) + inline `Soccer | Basketball` ball toggle shown only when `Sports` is active (demo preview controls when `standalone` is true).
       - View mode toggle (`3D World` | `2D Blocks`) — clicking `2D Blocks` switches cleanly to a 2-column Weavr mosaic grid sharing the exact same `completedIds`, sequential padlocks, and `LessonOverlay`!
   - Bottom-center compact floating action bar (when no lesson modal is open):
     - Subtle waypoint step dots (`1..5`) showing done (`✓`), active (role color), and locked (`#3f3f46`).
     - Single high-contrast primary pill button: `"Open Stop N: <Title>"` (when parked at current unlocked stop) or `"Move to Stop N"` (when previous stop just finished), plus a quiet 1-line hint (`"Drag slightly to look around · Click glowing stops"`).
   - Subtle toast pill when a locked stop is tapped (`"Finish Stop X first to unlock this stop."`) — auto-dismisses in 2.5s.
   - Optional collapsible bottom-left `"Embed Event Log"` pill (only visible in `standalone` mode) showing the live JSON of the last `WorldBlockCompletion` payload emitted — proving exact readiness for Weavr's `POST /api/student-path/[token]/session`.

### 4. Concrete Example Outputs (Grades 2–3 Reference)
Match these exact shapes in your fixtures, UI flow, and `"Embed Event Log"` output:

- **Example Grade 3 `WorldBlock` (Bugs · Stop 2 `ela`):**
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
- **Example Screen Output Flow (Cosmo, Grade 2 or Grade 3):**
  1. **Boot (`0 of 5 done`):** Avatar stands at Stop 1 (`Start`, yellow `#ffe566` beacon). Stops 2–5 show dimmed barrier gates + padlocks. Tapping Stop 3 shakes its padlock and shows toast `"Finish Stop 1 first to unlock this stop."`
  2. **Stop 1 Complete -> Transit:** Submitting Stop 1 fires `✦ ★ ✧ ●` burst, unlocks Gate 2 (`Check`, mint `#7dffb3`), and smoothly moves the avatar along the spline (`1.5s`) using the biome locomotion (`hover_glide` / `micro_stroll` / `ball_dribble`).
  3. **Stop 2 Pop-Out & Telemetry:** Card pops out over dimmed/paused 3D world. If Cosmo taps one wrong option (`"planet"`) and then taps `"blue"` and submits after 19s, `"Embed Event Log"` prints this exact JSON:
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
  4. **Finish (`5 of 5 done`):** All 5 step dots show `✓`, entire spline trail glows in the biome accent, and toggling `2D Blocks` displays all 5 completed cards with identical state.

### 5. Visual Polish & Quality Bar
- Load Google Fonts `Fraunces` (600) and `Plus Jakarta Sans` (400/600/700) in `index.html` with graceful serif/sans fallbacks.
- Keep lighting warm, crisp, and joyful — avoid muddy dark grey fog in Bugs or Sports; keep Space luminous with rich navy-indigo atmosphere and vibrant role beacons.
- Keyboard support: `Enter`/`Space` advances or opens current unlocked stop, `Esc` closes active lesson card, `←`/`→` gently pans camera within bounds.
- Respect `prefers-reduced-motion: reduce`.
- Double-check before finishing: zero TypeScript errors, zero console errors, zero emojis, zero forbidden copy words, clean `dispose()` on biome switch, and smooth 60fps interaction.
````

---

## 2. Optional Follow-Up Prompts (Use After First Generation if Needed)

### Follow-Up A — Atmosphere & Locomotion Juice Pass
```markdown
Polish the 3D biome feel without adding external assets or breaking the focus guardrails:
1. In **Bugs**, make the shrunk-down perspective even more unmistakable: lower camera eye height slightly (`0.48`), curve the instanced grass blades gracefully overhead like a green cathedral archway along the edges of the dirt trail (keeping the center trail clear so beacons stay readable), and add subtle sunlit floating pollen motes (`THREE.Points`, slow drift).
2. In **Sports**, refine the ball sync so the soccer ball rolls forward proportionally to spline velocity with a gentle left-right foot tap, and in Basketball mode make the avatar's right arm pump in sync with the basketball's vertical bounce curve.
3. In **Space**, add soft pulsing ring ripples on the unlocked docking pad and gentle emissive trail segments lighting up behind the avatar as each stop completes.
4. Keep draw calls under 40, pixel ratio capped at 1.5, and verify switching biomes rapidly 10 times leaks zero WebGL contexts or animation frames.
```

### Follow-Up B — Weavr Embed-Readiness Audit Pass
```markdown
Audit `src/world/` so it can be embedded directly inside Weavr's existing Next.js 16 + React 19 `/s/[token]` page (`BlockFlip.tsx`):
1. Ensure `WorldCanvas.tsx`, `LessonOverlay.tsx`, `biomes.ts`, and `types.ts` have zero dependency on `src/App.tsx` or `fixtures.ts`.
2. Export a single embed entry component `StudentWorldView(props: StudentWorldProps)` from `src/world/index.ts` that hides the demo biome switcher and event log when `standalone` is `false`.
3. Add a lightweight 20-line `window.postMessage` bridge option (only active when `?embed=1` is in the URL) that emits `{ type: "WEAVR_BLOCK_COMPLETE", payload }` and `{ type: "WEAVR_REQUEST_2D_FALLBACK" }`.
4. Verify zero emojis, zero instances of forbidden student words (`galaxy map`, `travel`, `adjacent`), zero `<iframe>` elements mounted before opening a video block, and clean fallback to 2D Blocks if WebGL is disabled.
```
