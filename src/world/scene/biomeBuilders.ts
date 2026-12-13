import * as THREE from "three";
import type { BiomeConfig, BiomeId } from "../types";
import {
  createLunarGroundTextures,
  createMeadowGroundTextures,
  createSkyDomeTexture,
  createTurfFieldTextures,
  type ResourceTracker,
} from "./materials";

export interface AmbientCuriosityProp {
  id: string;
  group: THREE.Group;
  hitProxy: THREE.Mesh;
  kind:
    | "radar"
    | "crystal"
    | "rover"
    | "ladybug"
    | "dewdrop"
    | "firefly"
    | "cone"
    | "flag"
    | "hoop";
  activeTimer: number;
  baseY: number;
  baseRotY: number;
  accentPart: THREE.Object3D;
}

export interface BuiltBiomeEnvironment {
  group: THREE.Group;
  ambientProps: AmbientCuriosityProp[];
  interactables: THREE.Object3D[];
  update: (elapsed: number, dt: number, reducedMotion: boolean) => void;
}

function createRibbonPathGeometry(
  curve: THREE.CatmullRomCurve3,
  halfWidth: number,
  segments: number,
  yOffset: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  const side = new THREE.Vector3();

  for (let i = 0; i <= segments; i += 1) {
    const u = i / segments;
    const pt = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u).normalize();
    side.crossVectors(tangent, up).normalize();

    const lx = pt.x - side.x * halfWidth;
    const ly = pt.y + yOffset;
    const lz = pt.z - side.z * halfWidth;

    const rx = pt.x + side.x * halfWidth;
    const ry = pt.y + yOffset;
    const rz = pt.z + side.z * halfWidth;

    positions.push(lx, ly, lz, rx, ry, rz);
    uvs.push(0, u * 12, 1, u * 12);

    if (i < segments) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function createSkyDome(
  config: BiomeConfig,
  tracker: ResourceTracker,
  maxAnisotropy: number,
): THREE.Mesh {
  const skyGeo = tracker.trackGeo(new THREE.SphereGeometry(135, 24, 18));
  const skyTex = createSkyDomeTexture(
    config.skyTopHex,
    config.skyBottomHex,
    config.fogHex,
    tracker,
    maxAnisotropy,
  );
  const skyMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      map: skyTex,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
    }),
  );
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  mesh.renderOrder = -10;
  return mesh;
}

function getPropAnchor(
  curve: THREE.CatmullRomCurve3,
  u: number,
  sideSign: -1 | 1,
  lateralDist: number,
): { pos: THREE.Vector3; rotY: number } {
  const pt = curve.getPointAt(u);
  const tangent = curve.getTangentAt(u).normalize();
  const right = new THREE.Vector3().crossVectors(tangent, new THREE.Vector3(0, 1, 0)).normalize();
  const pos = pt.clone().addScaledVector(right, sideSign * lateralDist);
  const rotY = Math.atan2(-right.x * sideSign, -right.z * sideSign);
  return { pos, rotY };
}

function addCuriosityHitProxy(
  propGroup: THREE.Group,
  propId: string,
  radius: number,
  height: number,
  tracker: ResourceTracker,
): THREE.Mesh {
  const hitGeo = tracker.trackGeo(new THREE.CylinderGeometry(radius, radius, height, 8));
  const hitMat = tracker.trackMat(new THREE.MeshBasicMaterial({ visible: false }));
  const hit = new THREE.Mesh(hitGeo, hitMat);
  hit.position.y = height * 0.5;
  hit.userData = { interactKind: "ambient_prop", propId };
  propGroup.add(hit);
  return hit;
}

/**
 * BIOME A: SPACE — Station Luna Orbital Walkway
 */
function buildSpaceBiome(
  config: BiomeConfig,
  curve: THREE.CatmullRomCurve3,
  tracker: ResourceTracker,
  maxAnisotropy: number,
  castShadow: boolean,
): BuiltBiomeEnvironment {
  const group = new THREE.Group();
  const ambientProps: AmbientCuriosityProp[] = [];
  const interactables: THREE.Object3D[] = [];

  group.add(createSkyDome(config, tracker, maxAnisotropy));

  // 600 instanced stars across upper hemisphere
  const starGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.18, 0));
  const starMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: "#ffffff", fog: false }),
  );
  const starCount = 600;
  const starInst = new THREE.InstancedMesh(starGeo, starMat, starCount);
  const dummy = new THREE.Object3D();
  const starColor = new THREE.Color();
  const starPalette = ["#ffffff", "#bae6fd", "#ffe566", "#e0e7ff"];
  let seed = 313;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < starCount; i += 1) {
    const theta = rand() * Math.PI * 2;
    const phi = rand() * Math.PI * 0.48;
    const r = 82 + rand() * 32;
    dummy.position.set(
      r * Math.sin(phi) * Math.cos(theta),
      Math.max(4, r * Math.cos(phi)),
      r * Math.sin(phi) * Math.sin(theta) - 8,
    );
    dummy.scale.setScalar(0.55 + rand() * 1.45);
    dummy.rotation.set(rand() * 3, rand() * 3, 0);
    dummy.updateMatrix();
    starInst.setMatrixAt(i, dummy.matrix);
    starColor.set(starPalette[Math.floor(rand() * starPalette.length)]);
    starInst.setColorAt(i, starColor);
  }
  starInst.instanceMatrix.needsUpdate = true;
  if (starInst.instanceColor) starInst.instanceColor.needsUpdate = true;
  starInst.computeBoundingSphere();
  group.add(starInst);

  // Cratered lunar ground plane
  const { map: lunarMap, bumpMap: lunarBump } = createLunarGroundTextures(
    tracker,
    maxAnisotropy,
  );
  const groundGeo = tracker.trackGeo(new THREE.PlaneGeometry(180, 180));
  const groundMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: lunarMap,
      bumpMap: lunarBump,
      bumpScale: 0.25,
      roughness: 0.88,
      metalness: 0.08,
    }),
  );
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  // Elevated curved Lunar Orbital Walkway deck
  const walkwayGeo = tracker.trackGeo(createRibbonPathGeometry(curve, 1.85, 72, 0.04));
  const walkwayMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#233654",
      roughness: 0.42,
      metalness: 0.48,
    }),
  );
  const walkway = new THREE.Mesh(walkwayGeo, walkwayMat);
  walkway.receiveShadow = true;
  group.add(walkway);

  // Glowing side guide rails along walkway
  for (const offset of [-1.78, 1.78]) {
    const railPts: THREE.Vector3[] = [];
    for (let i = 0; i <= 40; i += 1) {
      const u = i / 40;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
      railPts.push(pt.clone().addScaledVector(side, offset).add(new THREE.Vector3(0, 0.08, 0)));
    }
    const railCurve = new THREE.CatmullRomCurve3(railPts);
    const railGeo = tracker.trackGeo(new THREE.TubeGeometry(railCurve, 44, 0.055, 6, false));
    const railMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#38bdf8",
        emissive: "#38bdf8",
        emissiveIntensity: 0.65,
        roughness: 0.25,
      }),
    );
    group.add(new THREE.Mesh(railGeo, railMat));
  }

  // Hero Vista Landmark 1: Giant Ringed Planet in upper sky
  const planetGroup = new THREE.Group();
  planetGroup.position.set(-20, 28, -62);
  const planetMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#60a5fa",
      emissive: "#1e3a8a",
      emissiveIntensity: 0.35,
      roughness: 0.65,
      fog: false,
    }),
  );
  const planet = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(8.5, 28, 22)),
    planetMat,
  );
  const planetRing = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(11.2, 16.5, 48)),
    tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: "#7dd3fc",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.42,
        fog: false,
      }),
    ),
  );
  planetRing.rotation.set(Math.PI * 0.42, 0.28, 0.2);
  const miniMoon = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(1.4, 16, 14)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: "#fde68a", roughness: 0.7, fog: false }),
    ),
  );
  miniMoon.position.set(14, 3.5, 2);
  planetGroup.add(planet, planetRing, miniMoon);
  group.add(planetGroup);

  // Hero Vista Landmark 2: Station Luna Habitat Dome at end of trail
  const domeGroup = new THREE.Group();
  domeGroup.position.set(0, 0, -44);
  const domeBase = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(5.6, 6.4, 1.3, 12)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.45, metalness: 0.55 }),
    ),
  );
  domeBase.position.y = 0.65;
  const domeShell = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(5.1, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.5)),
    tracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: "#bae6fd",
        emissive: "#0284c7",
        emissiveIntensity: 0.25,
        roughness: 0.16,
        metalness: 0.25,
        clearcoat: 0.9,
      }),
    ),
  );
  domeShell.position.y = 1.25;
  const spire = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.12, 0.26, 4.6, 10)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.3, metalness: 0.7 }),
    ),
  );
  spire.position.y = 7.8;
  const beaconTip = new THREE.Mesh(
    tracker.trackGeo(new THREE.SphereGeometry(0.35, 12, 12)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#ffe566",
        emissive: "#ffe566",
        emissiveIntensity: 1.4,
      }),
    ),
  );
  beaconTip.position.y = 10.2;
  // Twin solar wings
  const wingGeo = tracker.trackGeo(new THREE.BoxGeometry(5.5, 0.14, 2.2));
  const wingMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#1d4ed8",
      emissive: "#1e40af",
      emissiveIntensity: 0.35,
      roughness: 0.2,
      metalness: 0.75,
    }),
  );
  for (const s of [-1, 1]) {
    const wing = new THREE.Mesh(wingGeo, wingMat);
    wing.position.set(s * 8.2, 2.8, 0);
    wing.rotation.z = s * -0.15;
    domeGroup.add(wing);
  }
  domeGroup.add(domeBase, domeShell, spire, beaconTip);
  group.add(domeGroup);

  // Instanced lunar rocks & perimeter crater mounds (70 instances)
  const rockGeo = tracker.trackGeo(new THREE.DodecahedronGeometry(0.85, 0));
  const rockMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#475569", roughness: 0.9, metalness: 0.08 }),
  );
  const rockCount = 70;
  const rockInst = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
  const rockColor = new THREE.Color();
  for (let i = 0; i < rockCount; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const z = 28 - rand() * 76;
    const dist = 5.2 + rand() * 28;
    const scale = 0.55 + rand() * 2.1;
    dummy.position.set(side * dist + (rand() - 0.5) * 3, scale * 0.32, z);
    dummy.scale.set(scale * (0.9 + rand() * 0.35), scale * 0.62, scale);
    dummy.rotation.set(rand() * 1.2, rand() * Math.PI, rand() * 0.5);
    dummy.updateMatrix();
    rockInst.setMatrixAt(i, dummy.matrix);
    rockColor.setHSL(0.6, 0.14, 0.26 + rand() * 0.14);
    rockInst.setColorAt(i, rockColor);
  }
  rockInst.instanceMatrix.needsUpdate = true;
  if (rockInst.instanceColor) rockInst.instanceColor.needsUpdate = true;
  rockInst.computeBoundingSphere();
  group.add(rockInst);

  // Ambient Curiosity Props (2–3 per segment along the trail)
  const propSpecs: Array<{
    u: number;
    side: -1 | 1;
    kind: "radar" | "crystal" | "rover";
  }> = [
    { u: 0.16, side: -1, kind: "radar" },
    { u: 0.24, side: 1, kind: "crystal" },
    { u: 0.39, side: 1, kind: "rover" },
    { u: 0.47, side: -1, kind: "crystal" },
    { u: 0.62, side: -1, kind: "radar" },
    { u: 0.72, side: 1, kind: "rover" },
    { u: 0.85, side: 1, kind: "crystal" },
  ];

  const metalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#cbd5e1", roughness: 0.28, metalness: 0.7 }),
  );
  const darkMetalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#334155", roughness: 0.52, metalness: 0.45 }),
  );
  const crystalMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#6ec8ff",
      emissive: "#38bdf8",
      emissiveIntensity: 0.85,
      roughness: 0.15,
      metalness: 0.2,
    }),
  );
  const glowYellowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#ffe566",
      emissive: "#ffe566",
      emissiveIntensity: 1.1,
      roughness: 0.2,
    }),
  );

  propSpecs.forEach((spec, idx) => {
    const { pos, rotY } = getPropAnchor(curve, spec.u, spec.side, 3.05);
    const propGroup = new THREE.Group();
    propGroup.position.set(pos.x, 0, pos.z);
    propGroup.rotation.y = rotY;
    const propId = `space-prop-${idx}`;
    let accentPart: THREE.Object3D = propGroup;

    if (spec.kind === "radar") {
      const base = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.32, 0.45, 0.3, 10)),
        darkMetalMat,
      );
      base.position.y = 0.15;
      const mast = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.08, 0.1, 0.72, 8)),
        metalMat,
      );
      mast.position.y = 0.62;
      const dishPivot = new THREE.Group();
      dishPivot.position.y = 1.0;
      const dishPoints = [
        new THREE.Vector2(0.02, 0),
        new THREE.Vector2(0.24, 0.08),
        new THREE.Vector2(0.46, 0.26),
      ];
      const dish = new THREE.Mesh(
        tracker.trackGeo(new THREE.LatheGeometry(dishPoints, 16)),
        metalMat,
      );
      dish.rotation.x = Math.PI * 0.35;
      const feed = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.09, 10, 10)),
        glowYellowMat,
      );
      feed.position.set(0, 0.18, 0.28);
      dishPivot.add(dish, feed);
      propGroup.add(base, mast, dishPivot);
      accentPart = dishPivot;
    } else if (spec.kind === "crystal") {
      const pad = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.42, 0.56, 0.24, 6)),
        darkMetalMat,
      );
      pad.position.y = 0.12;
      const cluster = new THREE.Group();
      cluster.position.y = 0.82;
      const mainCrys = new THREE.Mesh(
        tracker.trackGeo(new THREE.OctahedronGeometry(0.34, 0)),
        crystalMat,
      );
      mainCrys.scale.set(0.8, 1.55, 0.8);
      const sideCrys = new THREE.Mesh(
        tracker.trackGeo(new THREE.OctahedronGeometry(0.2, 0)),
        crystalMat,
      );
      sideCrys.position.set(0.28, -0.1, 0.1);
      sideCrys.rotation.z = -0.4;
      const orbitRing = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(0.52, 0.028, 6, 20)),
        glowYellowMat,
      );
      orbitRing.rotation.x = Math.PI * 0.4;
      cluster.add(mainCrys, sideCrys, orbitRing);
      propGroup.add(pad, cluster);
      accentPart = cluster;
    } else {
      // Tiny Crater Rover
      const chassis = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.64, 0.24, 0.82)),
        metalMat,
      );
      chassis.position.y = 0.32;
      chassis.castShadow = castShadow;
      const wheelGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12));
      for (const wx of [-0.36, 0.36]) {
        for (const wz of [-0.26, 0.26]) {
          const w = new THREE.Mesh(wheelGeo, darkMetalMat);
          w.rotation.z = Math.PI / 2;
          w.position.set(wx, 0.14, wz);
          propGroup.add(w);
        }
      }
      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.46, 0.16);
      const neck = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.05, 0.06, 0.36, 8)),
        darkMetalMat,
      );
      neck.position.y = 0.16;
      const headBox = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.28, 0.16, 0.2)),
        metalMat,
      );
      headBox.position.y = 0.38;
      const lamp = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.065, 10, 10)),
        glowYellowMat,
      );
      lamp.position.set(0, 0.38, 0.12);
      headPivot.add(neck, headBox, lamp);
      propGroup.add(chassis, headPivot);
      accentPart = headPivot;
    }

    const hitProxy = addCuriosityHitProxy(propGroup, propId, 0.85, 1.5, tracker);
    interactables.push(hitProxy);
    group.add(propGroup);
    ambientProps.push({
      id: propId,
      group: propGroup,
      hitProxy,
      kind: spec.kind,
      activeTimer: 0,
      baseY: 0,
      baseRotY: rotY,
      accentPart,
    });
  });

  const update = (elapsed: number, dt: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      miniMoon.position.x = Math.cos(elapsed * 0.25) * 14.5;
      miniMoon.position.z = Math.sin(elapsed * 0.25) * 14.5;
      planetGroup.rotation.y = elapsed * 0.025;
    }
    for (const p of ambientProps) {
      if (p.activeTimer > 0) {
        p.activeTimer = Math.max(0, p.activeTimer - dt);
        const burst = p.activeTimer / 0.9;
        if (p.kind === "radar") {
          p.accentPart.rotation.y += dt * 7.5 * burst;
          p.accentPart.rotation.z = Math.sin(elapsed * 18) * 0.22 * burst;
        } else if (p.kind === "crystal") {
          p.accentPart.rotation.y += dt * 9.0 * burst;
          p.accentPart.position.y = 0.82 + Math.sin(burst * Math.PI) * 0.45;
        } else {
          p.accentPart.rotation.x = Math.sin(burst * Math.PI * 3) * 0.45;
          p.group.position.y = Math.sin(burst * Math.PI) * 0.16;
        }
      } else if (!reducedMotion) {
        if (p.kind === "crystal") {
          p.accentPart.rotation.y += dt * 0.8;
          p.accentPart.position.y = 0.82 + Math.sin(elapsed * 2.2) * 0.08;
        } else if (p.kind === "radar") {
          p.accentPart.rotation.y = Math.sin(elapsed * 0.7 + p.baseRotY) * 0.45;
        }
      }
    }
  };

  return { group, ambientProps, interactables, update };
}

/**
 * BIOME B: BUGS — Shrunk-Down Micro-Grass Meadow
 */
function buildBugsBiome(
  config: BiomeConfig,
  curve: THREE.CatmullRomCurve3,
  tracker: ResourceTracker,
  maxAnisotropy: number,
  castShadow: boolean,
): BuiltBiomeEnvironment {
  const group = new THREE.Group();
  const ambientProps: AmbientCuriosityProp[] = [];
  const interactables: THREE.Object3D[] = [];

  group.add(createSkyDome(config, tracker, maxAnisotropy));

  // Mossy sunlit meadow floor
  const { map: meadowMap, bumpMap: meadowBump } = createMeadowGroundTextures(
    tracker,
    maxAnisotropy,
  );
  const ground = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(160, 160)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: meadowMap,
        bumpMap: meadowBump,
        bumpScale: 0.22,
        roughness: 0.92,
      }),
    ),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  // Warm dirt & moss winding path ribbon
  const trail = new THREE.Mesh(
    tracker.trackGeo(createRibbonPathGeometry(curve, 1.72, 72, 0.025)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#b08968",
        roughness: 0.94,
        metalness: 0.02,
      }),
    ),
  );
  trail.receiveShadow = true;
  group.add(trail);

  // 160 instanced smooth river pebbles lining both edges of the trail
  const pebbleGeo = tracker.trackGeo(new THREE.IcosahedronGeometry(0.24, 1));
  const pebbleMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#d6d3d1", roughness: 0.78 }),
  );
  const pebbleCount = 160;
  const pebbleInst = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  const dummy = new THREE.Object3D();
  const pCol = new THREE.Color();
  let seed = 821;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
  for (let i = 0; i < pebbleCount; i += 1) {
    const u = rand();
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    const { pos } = getPropAnchor(curve, u, side, 1.7 + rand() * 1.15);
    const s = 0.55 + rand() * 1.25;
    dummy.position.set(pos.x, s * 0.08, pos.z);
    dummy.scale.set(s * 1.2, s * 0.48, s);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.updateMatrix();
    pebbleInst.setMatrixAt(i, dummy.matrix);
    pCol.setHSL(0.08 + rand() * 0.04, 0.14, 0.55 + rand() * 0.22);
    pebbleInst.setColorAt(i, pCol);
  }
  pebbleInst.instanceMatrix.needsUpdate = true;
  if (pebbleInst.instanceColor) pebbleInst.instanceColor.needsUpdate = true;
  pebbleInst.computeBoundingSphere();
  group.add(pebbleInst);

  // 360 Instanced Towering Curved Grass Blades forming an emerald cathedral archway!
  // Custom tapered curved blade geometry (bottom-center pivoted at y = 0)
  const bladeGeo = new THREE.PlaneGeometry(0.46, 4.6, 1, 7);
  bladeGeo.translate(0, 2.3, 0);
  const bPos = bladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i += 1) {
    const y = bPos.getY(i);
    const t = y / 4.6;
    // Taper smoothly toward blade tip
    bPos.setX(i, bPos.getX(i) * (1 - t * 0.88));
    // Arch gracefully inward
    bPos.setZ(i, t * t * 1.45);
  }
  bladeGeo.computeVertexNormals();
  tracker.trackGeo(bladeGeo);

  const windUniform = { value: 0 };
  const grassMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#43b558",
      roughness: 0.62,
      metalness: 0.04,
      side: THREE.DoubleSide,
    }),
  );
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.vertexShader = `uniform float uWindTime;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
       float hFrac = clamp(position.y / 4.6, 0.0, 1.0);
       transformed.x += sin(uWindTime * 1.45 + instanceMatrix[3][2] * 0.28 + instanceMatrix[3][0] * 0.22) * 0.26 * hFrac * hFrac;`,
    );
  };

  const grassCount = 360;
  const grassInst = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  const gColor = new THREE.Color();
  for (let i = 0; i < grassCount; i += 1) {
    const u = rand();
    const side: -1 | 1 = i % 2 === 0 ? -1 : 1;
    // Keep center 2.5m corridor open so beacons & avatar stay crystal clear
    const lateral = 2.55 + rand() * 14.5;
    const { pos, rotY } = getPropAnchor(curve, u, side, lateral);
    const heightScale = 0.85 + rand() * 0.55;
    const widthScale = 0.82 + rand() * 0.42;
    dummy.position.set(pos.x, 0, pos.z);
    // Arch slightly inward over the trail on inner blades
    dummy.rotation.set(0, rotY + (rand() - 0.5) * 0.9, (rand() - 0.5) * 0.15);
    dummy.scale.set(widthScale, heightScale, 0.85 + rand() * 0.35);
    dummy.updateMatrix();
    grassInst.setMatrixAt(i, dummy.matrix);
    gColor.setHSL(0.28 + (rand() - 0.5) * 0.06, 0.56 + rand() * 0.16, 0.38 + rand() * 0.18);
    grassInst.setColorAt(i, gColor);
  }
  grassInst.instanceMatrix.needsUpdate = true;
  if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
  grassInst.frustumCulled = false;
  group.add(grassInst);

  // Giant Oversized Clover Umbrellas (tall landmark silhouettes framing the sky vista)
  const stemMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#2d6a4f", roughness: 0.72 }),
  );
  const leafMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#52b788", roughness: 0.55 }),
  );
  const cloverSites: Array<[number, number, number, number]> = [
    [-5.8, 0, 8, 1.15],
    [6.2, 0, -4, 1.3],
    [-6.4, 0, -18, 1.25],
    [5.8, 0, -30, 1.4],
    [0, 0, -42, 1.75],
  ];
  cloverSites.forEach(([x, y, z, scale]) => {
    const clover = new THREE.Group();
    clover.position.set(x, y, z);
    clover.scale.setScalar(scale);

    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0.3, 2.2, 0.15),
      new THREE.Vector3(-0.1, 4.4, -0.1),
    ]);
    const stem = new THREE.Mesh(
      tracker.trackGeo(new THREE.TubeGeometry(stemCurve, 12, 0.16, 8, false)),
      stemMat,
    );
    stem.castShadow = castShadow;
    clover.add(stem);

    for (let l = 0; l < 3; l += 1) {
      const ang = (l * Math.PI * 2) / 3;
      const lobe = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(1.15, 0.95, 0.14, 14)),
        leafMat,
      );
      lobe.position.set(Math.cos(ang) * 1.05 - 0.1, 4.42, Math.sin(ang) * 1.05 - 0.1);
      lobe.rotation.x = 0.08 * Math.sin(ang);
      lobe.rotation.z = -0.08 * Math.cos(ang);
      clover.add(lobe);
    }
    group.add(clover);
  });

  // Sunlit floating pollen motes (THREE.Points)
  const pollenCount = 120;
  const pollenPos = new Float32Array(pollenCount * 3);
  for (let i = 0; i < pollenCount; i += 1) {
    pollenPos[i * 3] = (rand() - 0.5) * 24;
    pollenPos[i * 3 + 1] = 0.6 + rand() * 5.2;
    pollenPos[i * 3 + 2] = 22 - rand() * 62;
  }
  const pollenGeo = tracker.trackGeo(new THREE.BufferGeometry());
  pollenGeo.setAttribute("position", new THREE.BufferAttribute(pollenPos, 3));
  const pollenPoints = new THREE.Points(
    pollenGeo,
    tracker.trackMat(
      new THREE.PointsMaterial({
        color: "#fef08a",
        size: 0.14,
        transparent: true,
        opacity: 0.78,
      }),
    ),
  );
  group.add(pollenPoints);

  // Tappable Ambient Curiosity Props (Ladybug, Shimmering Dewdrop, Firefly Lantern)
  const propSpecs: Array<{
    u: number;
    side: -1 | 1;
    kind: "ladybug" | "dewdrop" | "firefly";
  }> = [
    { u: 0.15, side: 1, kind: "ladybug" },
    { u: 0.26, side: -1, kind: "dewdrop" },
    { u: 0.41, side: -1, kind: "firefly" },
    { u: 0.52, side: 1, kind: "ladybug" },
    { u: 0.65, side: 1, kind: "dewdrop" },
    { u: 0.77, side: -1, kind: "firefly" },
  ];

  const redShellMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#ef4444", roughness: 0.22, metalness: 0.12 }),
  );
  const darkBugMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#18181b", roughness: 0.45 }),
  );
  const dewMat = tracker.trackMat(
    new THREE.MeshPhysicalMaterial({
      color: "#e0f2fe",
      emissive: "#7dd3fc",
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.05,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.78,
    }),
  );
  const fireflyGlowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#fde047",
      emissive: "#facc15",
      emissiveIntensity: 1.35,
      roughness: 0.2,
    }),
  );

  propSpecs.forEach((spec, idx) => {
    const { pos, rotY } = getPropAnchor(curve, spec.u, spec.side, 2.35);
    const propGroup = new THREE.Group();
    propGroup.position.set(pos.x, 0, pos.z);
    propGroup.rotation.y = rotY;
    const propId = `bugs-prop-${idx}`;
    let accentPart: THREE.Object3D = propGroup;

    if (spec.kind === "ladybug") {
      // Resting leaf pad
      const padLeaf = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.55, 0.5, 0.08, 14)),
        leafMat,
      );
      padLeaf.position.y = 0.06;
      const bugBody = new THREE.Group();
      bugBody.position.y = 0.14;
      const shell = new THREE.Mesh(
        tracker.trackGeo(
          new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.55),
        ),
        redShellMat,
      );
      const head = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.14, 12, 10)),
        darkBugMat,
      );
      head.position.set(0, 0.09, 0.31);
      // 4 black spots
      const spotGeo = tracker.trackGeo(new THREE.SphereGeometry(0.055, 8, 8));
      for (const [sx, sy, sz] of [
        [-0.14, 0.23, 0.08],
        [0.14, 0.23, 0.08],
        [-0.12, 0.21, -0.12],
        [0.12, 0.21, -0.12],
      ]) {
        const sp = new THREE.Mesh(spotGeo, darkBugMat);
        sp.position.set(sx, sy, sz);
        bugBody.add(sp);
      }
      // Antennae
      const antGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6));
      for (const s of [-1, 1]) {
        const ant = new THREE.Mesh(antGeo, darkBugMat);
        ant.position.set(s * 0.08, 0.22, 0.42);
        ant.rotation.set(0.55, 0, s * -0.35);
        bugBody.add(ant);
      }
      bugBody.add(shell, head);
      propGroup.add(padLeaf, bugBody);
      accentPart = bugBody;
    } else if (spec.kind === "dewdrop") {
      const cup = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.48, 0.28, 0.18, 12)),
        leafMat,
      );
      cup.position.y = 0.09;
      const drop = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.34, 18, 16)),
        dewMat,
      );
      drop.position.y = 0.42;
      drop.scale.set(1.08, 0.88, 1.08);
      propGroup.add(cup, drop);
      accentPart = drop;
    } else {
      // Hovering Firefly Lantern
      const fly = new THREE.Group();
      fly.position.y = 1.05;
      const bulb = new THREE.Mesh(
        tracker.trackGeo(new THREE.SphereGeometry(0.18, 14, 12)),
        fireflyGlowMat,
      );
      const wingGeo = tracker.trackGeo(new THREE.PlaneGeometry(0.36, 0.16));
      const wingMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          color: "#fefce8",
          transparent: true,
          opacity: 0.72,
          side: THREE.DoubleSide,
        }),
      );
      for (const s of [-1, 1]) {
        const w = new THREE.Mesh(wingGeo, wingMat);
        w.position.set(s * 0.24, 0.08, 0);
        w.rotation.y = s * 0.3;
        fly.add(w);
      }
      fly.add(bulb);
      propGroup.add(fly);
      accentPart = fly;
    }

    const hitProxy = addCuriosityHitProxy(propGroup, propId, 0.75, 1.4, tracker);
    interactables.push(hitProxy);
    group.add(propGroup);
    ambientProps.push({
      id: propId,
      group: propGroup,
      hitProxy,
      kind: spec.kind,
      activeTimer: 0,
      baseY: 0,
      baseRotY: rotY,
      accentPart,
    });
  });

  const update = (elapsed: number, dt: number, reducedMotion: boolean) => {
    if (!reducedMotion) {
      windUniform.value = elapsed;
      pollenPoints.position.y = Math.sin(elapsed * 0.6) * 0.25;
      pollenPoints.position.x = Math.cos(elapsed * 0.4) * 0.25;
    }
    for (const p of ambientProps) {
      if (p.activeTimer > 0) {
        p.activeTimer = Math.max(0, p.activeTimer - dt);
        const burst = p.activeTimer / 0.9;
        if (p.kind === "ladybug") {
          p.accentPart.position.y = 0.14 + Math.abs(Math.sin(burst * Math.PI * 2)) * 0.26;
          p.accentPart.rotation.y = Math.sin(burst * Math.PI * 6) * 0.35;
        } else if (p.kind === "dewdrop") {
          const squash = 1 + Math.sin(burst * Math.PI * 4) * 0.24 * burst;
          p.accentPart.scale.set(1.08 * squash, 0.88 / squash, 1.08 * squash);
        } else {
          const a = (1 - burst) * Math.PI * 2;
          p.accentPart.position.set(Math.sin(a) * 0.42, 1.05 + Math.sin(a * 2) * 0.25, Math.cos(a) * 0.42 - 0.42);
        }
      } else if (!reducedMotion && p.kind === "firefly") {
        p.accentPart.position.set(
          Math.sin(elapsed * 1.9 + p.baseRotY) * 0.18,
          1.05 + Math.sin(elapsed * 2.8) * 0.14,
          0,
        );
      }
    }
  };

  return { group, ambientProps, interactables, update };
}

/**
 * BIOME C: SPORTS — Sunlit Championship Field
 */
function buildSportsBiome(
  config: BiomeConfig,
  curve: THREE.CatmullRomCurve3,
  tracker: ResourceTracker,
  maxAnisotropy: number,
  castShadow: boolean,
): BuiltBiomeEnvironment {
  const group = new THREE.Group();
  const ambientProps: AmbientCuriosityProp[] = [];
  const interactables: THREE.Object3D[] = [];

  group.add(createSkyDome(config, tracker, maxAnisotropy));

  // Striped championship turf field
  const { map: turfMap, bumpMap: turfBump } = createTurfFieldTextures(
    tracker,
    maxAnisotropy,
  );
  const ground = new THREE.Mesh(
    tracker.trackGeo(new THREE.PlaneGeometry(180, 180)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        map: turfMap,
        bumpMap: turfBump,
        bumpScale: 0.12,
        roughness: 0.88,
      }),
    ),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  // Sweeping chalk-lined athletic lane along spline
  const lane = new THREE.Mesh(
    tracker.trackGeo(createRibbonPathGeometry(curve, 1.95, 72, 0.02)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#2c8c42",
        roughness: 0.85,
      }),
    ),
  );
  lane.receiveShadow = true;
  group.add(lane);

  const chalkMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ color: "#f8fafc" }),
  );
  for (const offset of [-1.92, 1.92]) {
    const linePts: THREE.Vector3[] = [];
    for (let i = 0; i <= 44; i += 1) {
      const u = i / 44;
      const pt = curve.getPointAt(u);
      const tan = curve.getTangentAt(u).normalize();
      const side = new THREE.Vector3().crossVectors(tan, new THREE.Vector3(0, 1, 0)).normalize();
      linePts.push(pt.clone().addScaledVector(side, offset).add(new THREE.Vector3(0, 0.04, 0)));
    }
    const lineCurve = new THREE.CatmullRomCurve3(linePts);
    const lineTube = new THREE.Mesh(
      tracker.trackGeo(new THREE.TubeGeometry(lineCurve, 44, 0.055, 5, false)),
      chalkMat,
    );
    group.add(lineTube);
  }

  // Painted center circle + perimeter stadium fence
  const midCircle = new THREE.Mesh(
    tracker.trackGeo(new THREE.RingGeometry(5.6, 5.82, 48)),
    tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.62,
      }),
    ),
  );
  midCircle.rotation.x = -Math.PI / 2;
  midCircle.position.set(0, 0.03, -2);
  group.add(midCircle);

  // Hero Vista Landmark 1: 4 Tall Composite Stadium Light Towers
  const steelMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#94a3b8", roughness: 0.38, metalness: 0.65 }),
  );
  const lampHeadMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.45, metalness: 0.5 }),
  );
  const floodGlowMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#fef9c3",
      emissive: "#fef08a",
      emissiveIntensity: 1.25,
      roughness: 0.2,
    }),
  );

  const towerPositions: Array<[number, number]> = [
    [-20, -14],
    [20, -14],
    [-22, -40],
    [22, -40],
  ];
  towerPositions.forEach(([tx, tz]) => {
    const tower = new THREE.Group();
    tower.position.set(tx, 0, tz);
    tower.lookAt(0, 0, -6);

    const pole = new THREE.Mesh(
      tracker.trackGeo(new THREE.CylinderGeometry(0.28, 0.48, 16.5, 10)),
      steelMat,
    );
    pole.position.y = 8.25;
    const basePlinth = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(1.6, 0.9, 1.6)),
      lampHeadMat,
    );
    basePlinth.position.y = 0.45;
    const bankFrame = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(4.4, 2.0, 0.45)),
      lampHeadMat,
    );
    bankFrame.position.set(0, 16.6, 0.2);
    bankFrame.rotation.x = 0.24;
    const glowPanel = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(3.9, 1.5, 0.14)),
      floodGlowMat,
    );
    glowPanel.position.set(0, 16.6, 0.45);
    glowPanel.rotation.x = 0.24;

    tower.add(basePlinth, pole, bankFrame, glowPanel);
    group.add(tower);
  });

  // Hero Vista Landmark 2: Championship Goal & Arch at end of trail
  const goalGroup = new THREE.Group();
  goalGroup.position.set(0, 0, -41);
  const postMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#f8fafc", roughness: 0.25, metalness: 0.2 }),
  );
  const leftPost = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 4.4, 12)),
    postMat,
  );
  leftPost.position.set(-4.5, 2.2, 0);
  const rightPost = leftPost.clone();
  rightPost.position.x = 4.5;
  const crossbar = new THREE.Mesh(
    tracker.trackGeo(new THREE.CylinderGeometry(0.16, 0.16, 9.3, 12)),
    postMat,
  );
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, 4.4, 0);
  const netBack = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(8.9, 4.2, 2.2)),
    tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: "#ffffff",
        wireframe: true,
        transparent: true,
        opacity: 0.38,
      }),
    ),
  );
  netBack.position.set(0, 2.15, -1.15);
  const banner = new THREE.Mesh(
    tracker.trackGeo(new THREE.BoxGeometry(7.2, 0.9, 0.24)),
    tracker.trackMat(
      new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.38 }),
    ),
  );
  banner.position.set(0, 5.2, 0);
  goalGroup.add(leftPost, rightPost, crossbar, netBack, banner);
  group.add(goalGroup);

  // Perimeter low sideline boards
  const boardMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#1d4ed8", roughness: 0.55 }),
  );
  for (const sx of [-19, 19]) {
    const board = new THREE.Mesh(
      tracker.trackGeo(new THREE.BoxGeometry(0.4, 1.1, 78)),
      boardMat,
    );
    board.position.set(sx, 0.55, -10);
    group.add(board);
  }

  // Tappable Ambient Curiosity Props (Agility Cone, Pennant Flag, Mini Hoop)
  const propSpecs: Array<{
    u: number;
    side: -1 | 1;
    kind: "cone" | "flag" | "hoop";
  }> = [
    { u: 0.16, side: -1, kind: "cone" },
    { u: 0.26, side: 1, kind: "flag" },
    { u: 0.42, side: 1, kind: "hoop" },
    { u: 0.54, side: -1, kind: "cone" },
    { u: 0.67, side: -1, kind: "flag" },
    { u: 0.82, side: 1, kind: "hoop" },
  ];

  const orangeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#f97316", roughness: 0.42 }),
  );
  const amberMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({ color: "#f59e0b", roughness: 0.35 }),
  );

  propSpecs.forEach((spec, idx) => {
    const { pos, rotY } = getPropAnchor(curve, spec.u, spec.side, 2.9);
    const propGroup = new THREE.Group();
    propGroup.position.set(pos.x, 0, pos.z);
    propGroup.rotation.y = rotY;
    const propId = `sports-prop-${idx}`;
    let accentPart: THREE.Object3D = propGroup;

    if (spec.kind === "cone") {
      const conePivot = new THREE.Group();
      const base = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(0.62, 0.08, 0.62)),
        orangeMat,
      );
      base.position.y = 0.04;
      const body = new THREE.Mesh(
        tracker.trackGeo(new THREE.ConeGeometry(0.26, 0.72, 14)),
        orangeMat,
      );
      body.position.y = 0.4;
      body.castShadow = castShadow;
      const stripe = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.145, 0.195, 0.14, 14)),
        postMat,
      );
      stripe.position.y = 0.38;
      conePivot.add(base, body, stripe);
      propGroup.add(conePivot);
      accentPart = conePivot;
    } else if (spec.kind === "flag") {
      const base = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.24, 0.3, 0.12, 10)),
        lampHeadMat,
      );
      base.position.y = 0.06;
      const pole = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 8)),
        postMat,
      );
      pole.position.y = 0.96;
      const pennantShape = new THREE.Shape();
      pennantShape.moveTo(0, 0.25);
      pennantShape.lineTo(0.85, 0);
      pennantShape.lineTo(0, -0.25);
      pennantShape.closePath();
      const pennant = new THREE.Mesh(
        tracker.trackGeo(new THREE.ShapeGeometry(pennantShape)),
        amberMat,
      );
      pennant.material.side = THREE.DoubleSide;
      pennant.position.set(0.04, 1.56, 0);
      propGroup.add(base, pole, pennant);
      accentPart = pennant;
    } else {
      // Mini Basketball Hoop
      const pole = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.07, 0.09, 2.0, 10)),
        lampHeadMat,
      );
      pole.position.set(0, 1.0, -0.25);
      const board = new THREE.Mesh(
        tracker.trackGeo(new THREE.BoxGeometry(1.15, 0.78, 0.08)),
        postMat,
      );
      board.position.set(0, 2.05, -0.18);
      const rimGroup = new THREE.Group();
      rimGroup.position.set(0, 1.82, 0.16);
      const rim = new THREE.Mesh(
        tracker.trackGeo(new THREE.TorusGeometry(0.28, 0.032, 8, 20)),
        orangeMat,
      );
      rim.rotation.x = Math.PI / 2;
      const net = new THREE.Mesh(
        tracker.trackGeo(new THREE.CylinderGeometry(0.26, 0.15, 0.38, 12, 1, true)),
        tracker.trackMat(
          new THREE.MeshBasicMaterial({
            color: "#ffffff",
            wireframe: true,
          }),
        ),
      );
      net.position.y = -0.2;
      rimGroup.add(rim, net);
      propGroup.add(pole, board, rimGroup);
      accentPart = rimGroup;
    }

    const hitProxy = addCuriosityHitProxy(propGroup, propId, 0.8, 1.9, tracker);
    interactables.push(hitProxy);
    group.add(propGroup);
    ambientProps.push({
      id: propId,
      group: propGroup,
      hitProxy,
      kind: spec.kind,
      activeTimer: 0,
      baseY: 0,
      baseRotY: rotY,
      accentPart,
    });
  });

  const update = (elapsed: number, dt: number, reducedMotion: boolean) => {
    for (const p of ambientProps) {
      if (p.activeTimer > 0) {
        p.activeTimer = Math.max(0, p.activeTimer - dt);
        const burst = p.activeTimer / 0.9;
        if (p.kind === "cone") {
          p.accentPart.rotation.z = Math.sin(burst * Math.PI * 5) * 0.34 * burst;
        } else if (p.kind === "flag") {
          p.accentPart.rotation.y = Math.sin(elapsed * 16) * 0.65 * burst;
        } else {
          const swish = 1 + Math.sin(burst * Math.PI * 4) * 0.18 * burst;
          p.accentPart.scale.set(swish, 1 / swish, swish);
        }
      } else if (!reducedMotion && p.kind === "flag") {
        p.accentPart.rotation.y = Math.sin(elapsed * 3.1 + p.baseRotY) * 0.22;
      }
    }
  };

  return { group, ambientProps, interactables, update };
}

/**
 * Pluggable Biome Builder Registry.
 * Adding a new biome requires only registering a builder function here + a BiomeConfig row.
 */
export const BIOME_BUILDERS: Record<
  BiomeId,
  (
    config: BiomeConfig,
    curve: THREE.CatmullRomCurve3,
    tracker: ResourceTracker,
    maxAnisotropy: number,
    castShadow: boolean,
  ) => BuiltBiomeEnvironment
> = {
  space: buildSpaceBiome,
  bugs: buildBugsBiome,
  sports: buildSportsBiome,
};
