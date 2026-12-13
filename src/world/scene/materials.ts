import * as THREE from "three";
import { FACE, type BlockRole } from "../types";

/**
 * Tracks procedural geometries, materials, and textures for a biome/scene
 * so switching biomes or unmounting leaks zero GPU resources.
 */
export class ResourceTracker {
  private geometries = new Set<THREE.BufferGeometry>();
  private materials = new Set<THREE.Material>();
  private textures = new Set<THREE.Texture>();

  trackGeo<T extends THREE.BufferGeometry>(geo: T): T {
    this.geometries.add(geo);
    return geo;
  }

  trackMat<T extends THREE.Material>(mat: T): T {
    this.materials.add(mat);
    return mat;
  }

  trackTex<T extends THREE.Texture>(tex: T): T {
    this.textures.add(tex);
    return tex;
  }

  disposeAll(): void {
    this.geometries.forEach((g) => g.dispose());
    this.materials.forEach((m) => m.dispose());
    this.textures.forEach((t) => t.dispose());
    this.geometries.clear();
    this.materials.clear();
    this.textures.clear();
  }
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  tracker: ResourceTracker,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, Math.max(1, maxAnisotropy));
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tracker.trackTex(tex);
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  tracker: ResourceTracker,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  if (repeatX > 1 || repeatY > 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tracker.trackTex(tex);
}

/**
 * Sky dome vertical gradient texture matched to the biome's horizon fog.
 */
export function createSkyDomeTexture(
  topHex: string,
  bottomHex: string,
  horizonHex: string,
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0.0, topHex);
  grad.addColorStop(0.42, bottomHex);
  grad.addColorStop(0.54, horizonHex);
  grad.addColorStop(1.0, horizonHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * Soft radial contact shadow disc for grounding actors and props.
 */
export function createContactShadowTexture(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, "rgba(0, 0, 0, 0.65)");
  grad.addColorStop(0.55, "rgba(0, 0, 0, 0.28)");
  grad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * Lunar regolith albedo + subtle crater bump map for Space biome.
 */
export function createLunarGroundTextures(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  cCtx.fillStyle = "#1c263b";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  // Subtle surface grain & craters (deterministic pseudo-random)
  let seed = 42;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 420; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 1 + rand() * 3.5;
    const bright = rand() > 0.5;
    cCtx.fillStyle = bright ? "rgba(130, 165, 220, 0.08)" : "rgba(8, 14, 28, 0.16)";
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();
  }

  for (let i = 0; i < 24; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 14 + rand() * 34;

    const grad = cCtx.createRadialGradient(x, y, r * 0.15, x, y, r);
    grad.addColorStop(0, "rgba(10, 15, 30, 0.45)");
    grad.addColorStop(0.78, "rgba(24, 34, 56, 0.25)");
    grad.addColorStop(0.92, "rgba(110, 148, 204, 0.26)");
    grad.addColorStop(1, "rgba(28, 38, 59, 0)");
    cCtx.fillStyle = grad;
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const bGrad = bCtx.createRadialGradient(x, y, r * 0.1, x, y, r);
    bGrad.addColorStop(0, "#383838");
    bGrad.addColorStop(0.75, "#606060");
    bGrad.addColorStop(0.92, "#b8b8b8");
    bGrad.addColorStop(1, "#808080");
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(x, y, r, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeColorTexture(colorCanvas, tracker, maxAnisotropy, 10, 10),
    bumpMap: finalizeDataTexture(bumpCanvas, tracker, 10, 10),
  };
}

/**
 * Warm mossy meadow floor texture for Bugs biome.
 */
export function createMeadowGroundTextures(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  cCtx.fillStyle = "#4d7c2e";
  cCtx.fillRect(0, 0, size, size);
  bCtx.fillStyle = "#7c7c7c";
  bCtx.fillRect(0, 0, size, size);

  let seed = 109;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  for (let i = 0; i < 900; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 2 + rand() * 8;
    const palette = [
      "rgba(104, 168, 58, 0.35)",
      "rgba(58, 104, 34, 0.35)",
      "rgba(162, 206, 92, 0.24)",
      "rgba(118, 92, 58, 0.18)",
    ];
    cCtx.fillStyle = palette[Math.floor(rand() * palette.length)];
    cCtx.beginPath();
    cCtx.arc(x, y, r, 0, Math.PI * 2);
    cCtx.fill();

    const gVal = Math.floor(96 + rand() * 64);
    bCtx.fillStyle = `rgb(${gVal},${gVal},${gVal})`;
    bCtx.beginPath();
    bCtx.arc(x, y, r * 0.7, 0, Math.PI * 2);
    bCtx.fill();
  }

  return {
    map: finalizeColorTexture(colorCanvas, tracker, maxAnisotropy, 12, 12),
    bumpMap: finalizeDataTexture(bumpCanvas, tracker, 12, 12),
  };
}

/**
 * Striped sunlit championship turf with crisp white pitch markings for Sports biome.
 */
export function createTurfFieldTextures(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  const size = 512;
  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d")!;

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d")!;

  // Alternating mowed stripes
  const stripeCount = 8;
  const stripeH = size / stripeCount;
  for (let i = 0; i < stripeCount; i += 1) {
    cCtx.fillStyle = i % 2 === 0 ? "#2f8f46" : "#3aa654";
    cCtx.fillRect(0, i * stripeH, size, stripeH);
  }

  bCtx.fillStyle = "#808080";
  bCtx.fillRect(0, 0, size, size);

  let seed = 77;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < 1200; i += 1) {
    const x = rand() * size;
    const y = rand() * size;
    cCtx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.04)" : "rgba(10,42,18,0.06)";
    cCtx.fillRect(x, y, 2, 5);
    const v = 112 + Math.floor(rand() * 34);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(x, y, 2, 4);
  }

  // Crisp subtle horizontal yardline chalk ticks
  cCtx.fillStyle = "rgba(255, 255, 255, 0.28)";
  cCtx.fillRect(0, size * 0.5 - 2, size, 4);

  return {
    map: finalizeColorTexture(colorCanvas, tracker, maxAnisotropy, 6, 8),
    bumpMap: finalizeDataTexture(bumpCanvas, tracker, 6, 8),
  };
}

/**
 * Procedural soccer ball texture (clean white panel with dark pentagon grid).
 */
export function createSoccerBallTexture(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 2;
  for (let x = 0; x < 256; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }

  ctx.fillStyle = "#18181b";
  const spots = [
    [32, 32],
    [96, 32],
    [160, 32],
    [224, 32],
    [64, 92],
    [128, 92],
    [192, 92],
    [0, 92],
  ];
  spots.forEach(([cx, cy]) => {
    ctx.beginPath();
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
      const px = cx + Math.cos(a) * 14;
      const py = cy + Math.sin(a) * 14;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  });

  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * Procedural basketball texture (vibrant pebbled orange with black seam channels).
 */
export function createBasketballTexture(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#ea580c";
  ctx.fillRect(0, 0, 256, 128);

  ctx.strokeStyle = "#1c1917";
  ctx.lineWidth = 4;
  // Equator seam
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(256, 64);
  ctx.stroke();
  // Vertical rib seams
  for (const x of [64, 192]) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 128);
    ctx.stroke();
  }
  // Curved side seams
  ctx.beginPath();
  ctx.arc(128, 64, 46, 0, Math.PI * 2);
  ctx.stroke();

  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * High-DPI CanvasTexture billboard sprite for 3D waypoint station labels.
 * Zero emojis: uses clean geometric checkmarks and role palette colors.
 */
export function createWaypointLabelTexture(
  stopNumber: number,
  title: string,
  role: BlockRole,
  state: "completed" | "active" | "locked",
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext("2d")!;
  const face = FACE[role];

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Outer pill container
  const padX = 16;
  const padY = 20;
  const w = canvas.width - padX * 2;
  const h = canvas.height - padY * 2;
  const radius = h / 2;

  ctx.beginPath();
  ctx.roundRect(padX, padY, w, h, radius);
  if (state === "locked") {
    ctx.fillStyle = "rgba(24, 28, 38, 0.92)";
  } else if (state === "completed") {
    ctx.fillStyle = "rgba(14, 24, 34, 0.94)";
  } else {
    ctx.fillStyle = face.bg;
  }
  ctx.fill();

  ctx.lineWidth = state === "active" ? 5 : 3;
  ctx.strokeStyle =
    state === "locked"
      ? "rgba(212, 212, 216, 0.35)"
      : state === "completed"
        ? face.bg
        : "rgba(255, 255, 255, 0.85)";
  ctx.stroke();

  // Left circular step badge
  const circleR = 34;
  const cx = padX + 54;
  const cy = canvas.height / 2;
  ctx.beginPath();
  ctx.arc(cx, cy, circleR, 0, Math.PI * 2);
  if (state === "locked") {
    ctx.fillStyle = "#3f3f46";
  } else if (state === "completed") {
    ctx.fillStyle = face.bg;
  } else {
    ctx.fillStyle = face.ink;
  }
  ctx.fill();

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "700 32px 'Plus Jakarta Sans', system-ui, sans-serif";
  if (state === "completed") {
    ctx.fillStyle = face.ink;
    ctx.fillText("✓", cx, cy + 2);
  } else if (state === "locked") {
    // Draw crisp geometric padlock inside badge (Weavr #d4d4d8 / #3f3f46)
    ctx.strokeStyle = "#d4d4d8";
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.arc(cx, cy - 7, 9, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#d4d4d8";
    ctx.beginPath();
    ctx.roundRect(cx - 13, cy - 5, 26, 20, 4);
    ctx.fill();
    ctx.fillStyle = "#3f3f46";
    ctx.beginPath();
    ctx.arc(cx, cy + 4, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = face.bg;
    ctx.fillText(String(stopNumber), cx, cy + 2);
  }

  // Right text: kicker + title
  const textX = cx + circleR + 22;
  ctx.textAlign = "left";
  ctx.font = "700 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillStyle =
    state === "locked"
      ? "#a1a1aa"
      : state === "completed"
        ? face.bg
        : face.ink;
  const kickerText =
    state === "completed"
      ? `${face.kicker.toUpperCase()} · DONE`
      : state === "locked"
        ? `STOP ${stopNumber} · LOCKED`
        : `${face.kicker.toUpperCase()} · STOP ${stopNumber}`;
  ctx.fillText(kickerText, textX, cy - 18);

  // Truncate title gracefully to fit single line
  const maxTitleWidth = canvas.width - textX - 36;
  ctx.font = "600 28px Georgia, serif";
  ctx.fillStyle = state === "active" ? face.ink : "#f4f4f5";
  let displayTitle = title;
  while (
    displayTitle.length > 6 &&
    ctx.measureText(displayTitle).width > maxTitleWidth
  ) {
    displayTitle = `${displayTitle.slice(0, -2)}…`;
  }
  ctx.fillText(displayTitle, textX, cy + 16);

  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * Crisp circular padlock badge sprite (#d4d4d8 body/shackle, #3f3f46 keyhole)
 * mounted on locked 3D barrier gates.
 */
export function createPadlockBadgeTexture(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 160, 160);
  ctx.beginPath();
  ctx.arc(80, 80, 68, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(39, 39, 42, 0.94)";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "rgba(212, 212, 216, 0.55)";
  ctx.stroke();

  // Shackle
  ctx.strokeStyle = "#d4d4d8";
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(80, 65, 20, Math.PI, 0);
  ctx.lineTo(100, 80);
  ctx.moveTo(60, 65);
  ctx.lineTo(60, 80);
  ctx.stroke();

  // Body
  ctx.fillStyle = "#d4d4d8";
  ctx.beginPath();
  ctx.roundRect(48, 76, 64, 48, 10);
  ctx.fill();

  // Keyhole
  ctx.fillStyle = "#3f3f46";
  ctx.beginPath();
  ctx.arc(80, 96, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.roundRect(76.5, 98, 7, 15, 3);
  ctx.fill();

  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * Crisp high-DPI cinema screen CanvasTexture for Stop 1's 3D Start Video Portal.
 * Renders #1a1410 frame, #ffe566 trim, "START · VIDEO HOOK" kicker, drawn play triangle
 * (switches to checkmark on completion), and the hook's title.
 */
export function createVideoPortalScreenTexture(
  title: string,
  completed: boolean,
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 640;
  canvas.height = 380;
  const ctx = canvas.getContext("2d")!;

  // Dark cinema surface
  ctx.fillStyle = "#1a1410";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Subtle radial warm theater spotlight
  const spot = ctx.createRadialGradient(320, 175, 16, 320, 175, 290);
  spot.addColorStop(
    0,
    completed ? "rgba(72, 226, 154, 0.22)" : "rgba(255, 229, 102, 0.24)",
  );
  spot.addColorStop(1, "rgba(26, 20, 16, 0)");
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Crisp #ffe566 border frame
  ctx.strokeStyle = completed ? "rgba(255, 229, 102, 0.55)" : "#ffe566";
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.roundRect(14, 14, canvas.width - 28, canvas.height - 28, 26);
  ctx.stroke();

  // Top kicker badge
  const kicker = completed ? "START · VIDEO HOOK · DONE" : "START · VIDEO HOOK";
  ctx.font = "800 22px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = completed ? "#7dffb3" : "#ffe566";
  ctx.fillText(kicker, canvas.width / 2, 58);

  // Center play circle (or completed checkmark)
  const cx = canvas.width / 2;
  const cy = 178;
  ctx.beginPath();
  ctx.arc(cx, cy, 56, 0, Math.PI * 2);
  ctx.fillStyle = completed ? "#48e29a" : "#ffe566";
  ctx.fill();

  if (completed) {
    ctx.strokeStyle = "#04301a";
    ctx.lineWidth = 11;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(cx - 22, cy + 2);
    ctx.lineTo(cx - 6, cy + 18);
    ctx.lineTo(cx + 24, cy - 16);
    ctx.stroke();
  } else {
    ctx.fillStyle = "#3b2500";
    ctx.beginPath();
    ctx.moveTo(cx - 15, cy - 24);
    ctx.lineTo(cx + 25, cy);
    ctx.lineTo(cx - 15, cy + 24);
    ctx.closePath();
    ctx.fill();
  }

  // Hook title
  ctx.font = "700 32px Georgia, serif";
  ctx.fillStyle = "#fffbeb";
  let displayTitle = title;
  const maxW = canvas.width - 76;
  while (displayTitle.length > 8 && ctx.measureText(displayTitle).width > maxW) {
    displayTitle = `${displayTitle.slice(0, -2)}…`;
  }
  ctx.fillText(displayTitle, cx, 294);

  // Subtle bottom prompt
  ctx.font = "600 18px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.fillStyle = "rgba(255, 245, 200, 0.72)";
  ctx.fillText(
    completed ? "Replay story hook anytime" : "Click screen or pad to watch",
    cx,
    336,
  );

  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}

/**
 * Crisp "10" forehead decal CanvasTexture for the 3D Number Helmet (`helmet_01`).
 */
export function createHelmetNumberTexture(
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;

  ctx.clearRect(0, 0, 128, 128);
  ctx.beginPath();
  ctx.arc(64, 64, 54, 0, Math.PI * 2);
  ctx.fillStyle = "#1e3a8a";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#38bdf8";
  ctx.stroke();

  ctx.fillStyle = "#fde047";
  ctx.font = "800 58px 'Plus Jakarta Sans', system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("10", 64, 68);

  return finalizeColorTexture(canvas, tracker, maxAnisotropy);
}
