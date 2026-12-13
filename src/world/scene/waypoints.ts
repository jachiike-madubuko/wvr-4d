import * as THREE from "three";
import { isBlockUnlocked, resolveSplineU } from "../logic";
import { FACE, type BiomeId, type WorldBlock } from "../types";
import {
  createPadlockBadgeTexture,
  createVideoPortalScreenTexture,
  createWaypointLabelTexture,
  type ResourceTracker,
} from "./materials";

export interface WaypointNode {
  index: number;
  block: WorldBlock;
  u: number;
  position: THREE.Vector3;
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  pulseRing: THREE.Mesh;
  barrierGroup: THREE.Group;
  padlockSprite: THREE.Sprite;
  labelSprite: THREE.Sprite;
  hitProxy: THREE.Mesh;
  videoPortalScreen?: THREE.Mesh;
  videoPortalTrim?: THREE.Mesh;
  state: "completed" | "active" | "locked";
  shakeTimer: number;
}

export interface WaypointsSystem {
  group: THREE.Group;
  nodes: WaypointNode[];
  trailSegments: THREE.Mesh[];
  interactables: THREE.Object3D[];
  burstParticles: THREE.InstancedMesh;
  burstState: {
    active: boolean;
    elapsed: number;
    origin: THREE.Vector3;
    velocities: THREE.Vector3[];
    color: THREE.Color;
  };
}

const BURST_COUNT = 22;

export function buildWaypointsSystem(params: {
  blocks: readonly WorldBlock[];
  completedIds: readonly string[];
  biomeId: BiomeId;
  accentHex: string;
  curve: THREE.CatmullRomCurve3;
  tracker: ResourceTracker;
  maxAnisotropy: number;
  castShadow: boolean;
}): WaypointsSystem {
  const {
    blocks,
    completedIds,
    biomeId,
    accentHex,
    curve,
    tracker,
    maxAnisotropy,
    castShadow,
  } = params;

  const group = new THREE.Group();
  const nodes: WaypointNode[] = [];
  const interactables: THREE.Object3D[] = [];
  const trailSegments: THREE.Mesh[] = [];

  const padlockTex = createPadlockBadgeTexture(tracker, maxAnisotropy);
  const padBaseGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.45, 1.65, 0.14, 24));
  const ringGeo = tracker.trackGeo(new THREE.TorusGeometry(1.52, 0.095, 10, 32));
  const pulseRingGeo = tracker.trackGeo(new THREE.RingGeometry(1.55, 1.85, 32));
  const hitGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.85, 1.85, 3.2, 12));
  const hitMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({ visible: false }),
  );

  // Build luminous spline trail segments connecting stop i -> stop i+1
  const uValues = blocks.map((_, i) => resolveSplineU(i, blocks.length));
  for (let i = 0; i < blocks.length - 1; i += 1) {
    const startU = uValues[i];
    const endU = uValues[i + 1];
    const samplePoints: THREE.Vector3[] = [];
    const segSteps = 18;
    for (let s = 0; s <= segSteps; s += 1) {
      const u = startU + (s / segSteps) * (endU - startU);
      const pt = curve.getPointAt(u);
      samplePoints.push(new THREE.Vector3(pt.x, pt.y + 0.08, pt.z));
    }
    const segCurve = new THREE.CatmullRomCurve3(samplePoints);
    const tubeGeo = tracker.trackGeo(new THREE.TubeGeometry(segCurve, 22, 0.11, 8, false));
    const tubeMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: accentHex,
        emissive: accentHex,
        emissiveIntensity: 0.15,
        roughness: 0.35,
        metalness: 0.2,
        transparent: true,
        opacity: 0.4,
      }),
    );
    const tube = new THREE.Mesh(tubeGeo, tubeMat);
    group.add(tube);
    trailSegments.push(tube);
  }

  // Build each station waypoint
  blocks.forEach((block, index) => {
    const u = uValues[index];
    const pos = curve.getPointAt(u);
    const tangent = curve.getTangentAt(u);
    const face = FACE[block.role];

    const stationGroup = new THREE.Group();
    stationGroup.position.copy(pos);

    const padColor =
      biomeId === "space"
        ? "#1e293b"
        : biomeId === "bugs"
          ? "#c8a97e"
          : "#2b6f3b";

    const padMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: padColor,
        roughness: biomeId === "space" ? 0.38 : 0.82,
        metalness: biomeId === "space" ? 0.45 : 0.05,
      }),
    );
    const padBase = new THREE.Mesh(padBaseGeo, padMat);
    padBase.position.y = 0.07;
    padBase.receiveShadow = true;
    stationGroup.add(padBase);

    // Role-colored glowing rim ring
    const ringMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: face.bg,
        emissive: face.bg,
        emissiveIntensity: 0.65,
        roughness: 0.22,
        metalness: 0.35,
      }),
    );
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI / 2;
    ringMesh.position.y = 0.16;
    stationGroup.add(ringMesh);

    // Expanding pulse ring for active unlocked stop
    const pulseMat = tracker.trackMat(
      new THREE.MeshBasicMaterial({
        color: face.bg,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      }),
    );
    const pulseRing = new THREE.Mesh(pulseRingGeo, pulseMat);
    pulseRing.rotation.x = -Math.PI / 2;
    pulseRing.position.y = 0.14;
    stationGroup.add(pulseRing);

    // Biome-specific decorative sideline markers on pad rim
    const pylonMat = tracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: face.bg,
        roughness: 0.35,
        metalness: 0.25,
      }),
    );
    const pylonGeo = tracker.trackGeo(
      biomeId === "bugs"
        ? new THREE.SphereGeometry(0.18, 12, 10)
        : new THREE.CylinderGeometry(0.08, 0.14, 0.52, 10),
    );
    for (const side of [-1, 1]) {
      const pylon = new THREE.Mesh(pylonGeo, pylonMat);
      pylon.position.set(side * 1.56, biomeId === "bugs" ? 0.18 : 0.28, 0);
      pylon.castShadow = castShadow;
      stationGroup.add(pylon);
    }

    // Biome-specific Locked Barrier Gate
    const barrierGroup = new THREE.Group();
    const angleY = Math.atan2(tangent.x, tangent.z);
    barrierGroup.rotation.y = angleY;

    if (biomeId === "space") {
      // Translucent hexagonal energy shield
      const shieldGeo = tracker.trackGeo(new THREE.CylinderGeometry(1.25, 1.25, 0.08, 6));
      const shieldMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: "#71717a",
          emissive: "#52525b",
          emissiveIntensity: 0.4,
          roughness: 0.2,
          metalness: 0.6,
          transparent: true,
          opacity: 0.42,
        }),
      );
      const shield = new THREE.Mesh(shieldGeo, shieldMat);
      shield.rotation.x = Math.PI / 2;
      shield.position.set(0, 1.1, 0);
      barrierGroup.add(shield);
    } else if (biomeId === "bugs") {
      // Crossed twig & dewdrop arch
      const twigGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.06, 0.08, 2.5, 8));
      const twigMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({ color: "#6b4f3a", roughness: 0.9 }),
      );
      const twigA = new THREE.Mesh(twigGeo, twigMat);
      twigA.position.set(0, 1.05, 0);
      twigA.rotation.z = 0.55;
      const twigB = new THREE.Mesh(twigGeo, twigMat);
      twigB.position.set(0, 1.05, 0);
      twigB.rotation.z = -0.55;
      barrierGroup.add(twigA, twigB);
    } else {
      // Crossed barrier cones & rail
      const railGeo = tracker.trackGeo(new THREE.BoxGeometry(2.4, 0.16, 0.12));
      const railMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({ color: "#a1a1aa", roughness: 0.45 }),
      );
      const rail = new THREE.Mesh(railGeo, railMat);
      rail.position.set(0, 0.85, 0);
      barrierGroup.add(rail);
    }

    const padlockMat = tracker.trackMat(
      new THREE.SpriteMaterial({
        map: padlockTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const padlockSprite = new THREE.Sprite(padlockMat);
    padlockSprite.scale.set(0.88, 0.88, 1);
    padlockSprite.position.set(0, 1.12, 0.12);
    barrierGroup.add(padlockSprite);
    stationGroup.add(barrierGroup);

    // Floating crisp CanvasTexture billboard label
    const labelTex = createWaypointLabelTexture(
      index + 1,
      block.title,
      block.role,
      "locked",
      tracker,
      maxAnisotropy,
    );
    const labelMat = tracker.trackMat(
      new THREE.SpriteMaterial({
        map: labelTex,
        transparent: true,
        depthWrite: false,
      }),
    );
    const labelSprite = new THREE.Sprite(labelMat);
    const labelY = biomeId === "bugs" ? 1.68 : 2.38;
    labelSprite.position.set(0, labelY, 0);
    labelSprite.scale.set(biomeId === "bugs" ? 2.15 : 2.65, biomeId === "bugs" ? 0.62 : 0.76, 1);
    stationGroup.add(labelSprite);

    // Stop 1 3D Start Video Portal cinema screen billboard (angled cleanly beside Pad 1)
    let videoPortalScreen: THREE.Mesh | undefined;
    let videoPortalTrim: THREE.Mesh | undefined;
    if (index === 0 && block.kind === "video.story") {
      const portalGroup = new THREE.Group();
      const angleY = Math.atan2(tangent.x, tangent.z);
      // Place slightly ahead and to the camera-right of Pad 1, angled cleanly inward toward arrival camera
      const rightDir = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
      const sideOffset = biomeId === "bugs" ? 1.85 : 2.3;
      const forwardOffset = biomeId === "bugs" ? 1.25 : 1.55;
      portalGroup.position
        .copy(rightDir)
        .multiplyScalar(sideOffset)
        .addScaledVector(tangent, forwardOffset);
      portalGroup.rotation.y = angleY + Math.PI - 0.36;

      const scale = biomeId === "bugs" ? 0.72 : 1.0;
      portalGroup.scale.setScalar(scale);

      const postGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.06, 0.09, 1.35, 10));
      const postMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: "#27272a",
          roughness: 0.4,
          metalness: 0.65,
        }),
      );
      const leftPost = new THREE.Mesh(postGeo, postMat);
      leftPost.position.set(-0.95, 0.68, 0);
      leftPost.castShadow = castShadow;
      const rightPost = new THREE.Mesh(postGeo, postMat);
      rightPost.position.set(0.95, 0.68, 0);
      rightPost.castShadow = castShadow;
      portalGroup.add(leftPost, rightPost);

      // Dark cinema cabinet bezel (#1a1410)
      const cabinetGeo = tracker.trackGeo(new THREE.BoxGeometry(2.74, 1.66, 0.14));
      const cabinetMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: "#1a1410",
          roughness: 0.48,
          metalness: 0.32,
        }),
      );
      const cabinet = new THREE.Mesh(cabinetGeo, cabinetMat);
      cabinet.position.set(0, 1.86, 0);
      cabinet.castShadow = castShadow;
      portalGroup.add(cabinet);

      // Glowing #ffe566 outer portal trim frame
      const trimGeo = tracker.trackGeo(new THREE.BoxGeometry(2.84, 1.76, 0.08));
      const trimMat = tracker.trackMat(
        new THREE.MeshStandardMaterial({
          color: "#ffe566",
          emissive: "#ffe566",
          emissiveIntensity: 0.75,
          roughness: 0.25,
          metalness: 0.3,
        }),
      );
      videoPortalTrim = new THREE.Mesh(trimGeo, trimMat);
      videoPortalTrim.position.set(0, 1.86, -0.02);
      portalGroup.add(videoPortalTrim);

      // High-DPI CanvasTexture cinema screen face
      const screenTex = createVideoPortalScreenTexture(
        block.title,
        false,
        tracker,
        maxAnisotropy,
      );
      const screenGeo = tracker.trackGeo(new THREE.PlaneGeometry(2.56, 1.52));
      const screenMat = tracker.trackMat(
        new THREE.MeshBasicMaterial({
          map: screenTex,
        }),
      );
      videoPortalScreen = new THREE.Mesh(screenGeo, screenMat);
      videoPortalScreen.position.set(0, 1.86, 0.08);
      videoPortalScreen.userData = { interactKind: "waypoint", stopIndex: 0 };
      portalGroup.add(videoPortalScreen);
      interactables.push(videoPortalScreen);

      stationGroup.add(portalGroup);
    }

    // Invisible click hit proxy
    const hitProxy = new THREE.Mesh(hitGeo, hitMat);
    hitProxy.position.y = 1.6;
    hitProxy.userData = { interactKind: "waypoint", stopIndex: index };
    stationGroup.add(hitProxy);
    interactables.push(hitProxy);

    group.add(stationGroup);
    nodes.push({
      index,
      block,
      u,
      position: pos.clone(),
      group: stationGroup,
      ringMesh,
      pulseRing,
      barrierGroup,
      padlockSprite,
      labelSprite,
      hitProxy,
      videoPortalScreen,
      videoPortalTrim,
      state: "locked",
      shakeTimer: 0,
    });
  });

  // Pre-allocated InstancedMesh for unlock star bursts (zero GC)
  const burstGeo = tracker.trackGeo(new THREE.OctahedronGeometry(0.14, 0));
  const burstMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#ffe566",
      emissive: "#ffe566",
      emissiveIntensity: 1.1,
      roughness: 0.2,
    }),
  );
  const burstParticles = new THREE.InstancedMesh(burstGeo, burstMat, BURST_COUNT);
  burstParticles.visible = false;
  burstParticles.frustumCulled = false;
  group.add(burstParticles);

  const velocities = Array.from({ length: BURST_COUNT }, (_, idx) => {
    const angle = (idx / BURST_COUNT) * Math.PI * 2;
    const speed = 2.2 + (idx % 4) * 0.65;
    return new THREE.Vector3(
      Math.cos(angle) * speed,
      2.6 + (idx % 3) * 0.9,
      Math.sin(angle) * speed,
    );
  });

  const system: WaypointsSystem = {
    group,
    nodes,
    trailSegments,
    interactables,
    burstParticles,
    burstState: {
      active: false,
      elapsed: 0,
      origin: new THREE.Vector3(),
      velocities,
      color: new THREE.Color("#ffe566"),
    },
  };

  syncWaypointsState(system, blocks, completedIds, tracker, maxAnisotropy);
  return system;
}

/**
 * Updates visual states of all waypoint beacons, barrier gates, labels, and glowing trail segments.
 */
export function syncWaypointsState(
  system: WaypointsSystem,
  blocks: readonly WorldBlock[],
  completedIds: readonly string[],
  tracker: ResourceTracker,
  maxAnisotropy: number,
): void {
  const completedSet = new Set(completedIds);

  system.nodes.forEach((node, idx) => {
    const block = blocks[idx];
    if (!block) return;
    node.block = block;

    const done = completedSet.has(block.id);
    const unlocked = isBlockUnlocked(idx, completedIds, blocks);
    const nextState: "completed" | "active" | "locked" = done
      ? "completed"
      : unlocked
        ? "active"
        : "locked";

    const face = FACE[block.role];
    const ringMat = node.ringMesh.material as THREE.MeshStandardMaterial;

    if (nextState === "locked") {
      ringMat.color.set("#52525b");
      ringMat.emissive.set("#27272a");
      ringMat.emissiveIntensity = 0.2;
      node.barrierGroup.visible = true;
      node.pulseRing.visible = false;
    } else if (nextState === "completed") {
      ringMat.color.set(face.bg);
      ringMat.emissive.set(face.bg);
      ringMat.emissiveIntensity = 0.5;
      node.barrierGroup.visible = false;
      node.pulseRing.visible = false;
    } else {
      ringMat.color.set(face.bg);
      ringMat.emissive.set(face.bg);
      ringMat.emissiveIntensity = 0.95;
      node.barrierGroup.visible = false;
      node.pulseRing.visible = true;
    }

    // Regenerate billboard texture when state or title changes
    const prevKey = node.labelSprite.userData.labelKey as string | undefined;
    const nextKey = `${idx}|${block.title}|${block.role}|${nextState}`;
    if (prevKey !== nextKey) {
      const mat = node.labelSprite.material as THREE.SpriteMaterial;
      const oldMap = mat.map;
      mat.map = createWaypointLabelTexture(
        idx + 1,
        block.title,
        block.role,
        nextState,
        tracker,
        maxAnisotropy,
      );
      mat.needsUpdate = true;
      if (oldMap) oldMap.dispose();
      node.labelSprite.userData.labelKey = nextKey;
    }

    // Update Stop 1 Start Video Portal screen badge & glow on completion/title change
    if (node.videoPortalScreen && node.videoPortalTrim) {
      const portalDone = nextState === "completed";
      const prevPortalKey = node.videoPortalScreen.userData.portalKey as string | undefined;
      const nextPortalKey = `${block.title}|${portalDone ? "done" : "open"}`;
      if (prevPortalKey !== nextPortalKey) {
        const sMat = node.videoPortalScreen.material as THREE.MeshBasicMaterial;
        const oldMap = sMat.map;
        sMat.map = createVideoPortalScreenTexture(
          block.title,
          portalDone,
          tracker,
          maxAnisotropy,
        );
        sMat.needsUpdate = true;
        if (oldMap) oldMap.dispose();
        node.videoPortalScreen.userData.portalKey = nextPortalKey;
      }
      const trimMat = node.videoPortalTrim.material as THREE.MeshStandardMaterial;
      trimMat.emissiveIntensity = portalDone ? 0.24 : 0.85;
      trimMat.color.set(portalDone ? "#48e29a" : "#ffe566");
      trimMat.emissive.set(portalDone ? "#48e29a" : "#ffe566");
    }

    node.state = nextState;
  });

  // Light up spline trail segments behind completed stops
  system.trailSegments.forEach((seg, idx) => {
    const segMat = seg.material as THREE.MeshStandardMaterial;
    const prevBlock = blocks[idx];
    const isLit = prevBlock ? completedSet.has(prevBlock.id) : false;
    segMat.emissiveIntensity = isLit ? 0.95 : 0.14;
    segMat.opacity = isLit ? 0.92 : 0.34;
  });
}

const _burstDummy = new THREE.Object3D();

export function triggerWaypointBurst(
  system: WaypointsSystem,
  stopIndex: number,
  colorHex: string,
): void {
  const node = system.nodes[stopIndex];
  if (!node) return;
  system.burstState.active = true;
  system.burstState.elapsed = 0;
  system.burstState.origin.copy(node.position).add(new THREE.Vector3(0, 1.0, 0));
  const mat = system.burstParticles.material as THREE.MeshStandardMaterial;
  mat.color.set(colorHex);
  mat.emissive.set(colorHex);
  system.burstParticles.visible = true;
}

export function updateWaypointsAnimation(
  system: WaypointsSystem,
  elapsed: number,
  dt: number,
  reducedMotion: boolean,
): void {
  const baseLabelYOffset = 0.08;

  for (const node of system.nodes) {
    if (node.state === "active" && !reducedMotion) {
      const pulse = (elapsed * 0.9) % 1;
      node.pulseRing.scale.setScalar(1 + pulse * 0.42);
      const pMat = node.pulseRing.material as THREE.MeshBasicMaterial;
      pMat.opacity = (1 - pulse) * 0.55;
      node.labelSprite.position.y =
        (node.labelSprite.userData.baseY ?? node.labelSprite.position.y) +
        Math.sin(elapsed * 2.4 + node.index) * baseLabelYOffset;
    }

    if (node.labelSprite.userData.baseY === undefined) {
      node.labelSprite.userData.baseY = node.labelSprite.position.y;
    }

    // 500ms horizontal shake on locked tap
    if (node.shakeTimer > 0) {
      node.shakeTimer = Math.max(0, node.shakeTimer - dt);
      const decay = node.shakeTimer / 0.5;
      node.barrierGroup.position.x = Math.sin(node.shakeTimer * 44) * 0.24 * decay;
    } else if (node.barrierGroup.position.x !== 0) {
      node.barrierGroup.position.x = 0;
    }
  }

  // Update pooled 3D unlock burst particles
  if (system.burstState.active) {
    system.burstState.elapsed += dt;
    const t = system.burstState.elapsed;
    if (t >= 0.85) {
      system.burstState.active = false;
      system.burstParticles.visible = false;
    } else {
      const scale = Math.max(0.01, 1 - t / 0.85);
      for (let i = 0; i < BURST_COUNT; i += 1) {
        const v = system.burstState.velocities[i];
        _burstDummy.position.set(
          system.burstState.origin.x + v.x * t,
          system.burstState.origin.y + v.y * t - 3.6 * t * t,
          system.burstState.origin.z + v.z * t,
        );
        _burstDummy.rotation.set(t * 5 + i, t * 4, i);
        _burstDummy.scale.setScalar(scale);
        _burstDummy.updateMatrix();
        system.burstParticles.setMatrixAt(i, _burstDummy.matrix);
      }
      system.burstParticles.instanceMatrix.needsUpdate = true;
    }
  }
}
