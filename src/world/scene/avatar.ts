import * as THREE from "three";
import { getCollectibleTile } from "../inventory";
import type {
  EquippedLoadout,
  LocomotionMode,
  SportsBallMode,
  WorldAvatarAppearance,
} from "../types";
import {
  createBasketballTexture,
  createContactShadowTexture,
  createHelmetNumberTexture,
  createSoccerBallTexture,
  ResourceTracker,
} from "./materials";

export interface AvatarGearMounts {
  headMount: THREE.Group;
  backMount: THREE.Group;
  bodyMount: THREE.Group;
  leftFootMount: THREE.Group;
  rightFootMount: THREE.Group;
  leftHandMount: THREE.Group;
  rightHandMount: THREE.Group;
}

export interface ProceduralAvatarRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  leftArmPivot: THREE.Group;
  rightArmPivot: THREE.Group;
  leftLegPivot: THREE.Group;
  rightLegPivot: THREE.Group;
  mounts: AvatarGearMounts;
  gearTracker: ResourceTracker;
  thrusterRing: THREE.Mesh;
  capePivot: THREE.Group | null;
  defaultChestBadge: THREE.Mesh;
  hairCap: THREE.Mesh;
  hairCrest: THREE.Mesh;
  ballGroup: THREE.Group;
  soccerMesh: THREE.Mesh;
  basketballMesh: THREE.Mesh;
  baseHalo: THREE.Mesh;
  contactShadow: THREE.Mesh;
  faceMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
  castShadow: boolean;
}

/**
 * Builds a composite procedural 3D Student Avatar pivoted cleanly at bottom-center (y = 0)
 * with 7 named gear anchor mounts (`headMount`, `backMount`, `bodyMount`, `leftFootMount`,
 * `rightFootMount`, `leftHandMount`, `rightHandMount`) so equipping/unequipping updates
 * 3D gear in-place in < 1ms without rebuilding the biome or WebGL context.
 */
export function buildProceduralAvatar(
  appearance: WorldAvatarAppearance,
  tracker: ResourceTracker,
  maxAnisotropy: number,
  castShadow: boolean,
): ProceduralAvatarRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  // Soft radial contact shadow flush on ground
  const shadowGeo = tracker.trackGeo(new THREE.CircleGeometry(0.62, 24));
  const shadowMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      map: createContactShadowTexture(tracker, maxAnisotropy),
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    }),
  );
  const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.025;
  root.add(contactShadow);

  // Base avatar halo ring (Weavr pack accent)
  const haloGeo = tracker.trackGeo(new THREE.RingGeometry(0.46, 0.58, 32));
  const haloMat = tracker.trackMat(
    new THREE.MeshBasicMaterial({
      color: appearance.ringColor,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    }),
  );
  const baseHalo = new THREE.Mesh(haloGeo, haloMat);
  baseHalo.rotation.x = -Math.PI / 2;
  baseHalo.position.y = 0.032;
  root.add(baseHalo);

  // Hover thruster glow ring (shown during Space hover_glide)
  const thrusterGeo = tracker.trackGeo(new THREE.TorusGeometry(0.32, 0.055, 10, 24));
  const thrusterMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#38bdf8",
      emissiveIntensity: 1.4,
      roughness: 0.2,
      metalness: 0.3,
    }),
  );
  const thrusterRing = new THREE.Mesh(thrusterGeo, thrusterMat);
  thrusterRing.rotation.x = Math.PI / 2;
  thrusterRing.position.y = 0.1;
  bodyGroup.add(thrusterRing);

  // Shared PBR materials with calibrated roughness contrast
  const shirtMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: appearance.shirt,
      roughness: 0.62,
      metalness: 0.08,
    }),
  );
  const pantsMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.78,
      metalness: 0.04,
    }),
  );
  const bootMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#e2e8f0",
      roughness: 0.32,
      metalness: 0.25,
    }),
  );
  const faceMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: appearance.face,
      roughness: 0.56,
      metalness: 0.02,
    }),
  );
  const hairMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: appearance.hair,
      roughness: 0.84,
      metalness: 0.02,
    }),
  );
  const trimMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      roughness: 0.28,
      metalness: 0.45,
    }),
  );
  const eyeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#0f172a",
      roughness: 0.15,
      metalness: 0.1,
    }),
  );

  // Articulated legs + base boots + foot gear mounts
  const legGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.085, 0.24, 6, 10));
  const bootGeo = tracker.trackGeo(new THREE.BoxGeometry(0.18, 0.11, 0.26));

  const createLeg = (
    xOffset: number,
    mountName: string,
  ): { pivot: THREE.Group; footMount: THREE.Group } => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.46, 0);
    const leg = new THREE.Mesh(legGeo, pantsMat);
    leg.position.y = -0.2;
    leg.castShadow = castShadow;
    pivot.add(leg);

    const boot = new THREE.Mesh(bootGeo, bootMat);
    boot.position.set(0, -0.4, 0.035);
    boot.castShadow = castShadow;
    pivot.add(boot);

    const footMount = new THREE.Group();
    footMount.name = mountName;
    footMount.position.set(0, -0.4, 0.035);
    pivot.add(footMount);

    return { pivot, footMount };
  };

  const leftLeg = createLeg(-0.14, "leftFootMount");
  const rightLeg = createLeg(0.14, "rightFootMount");
  bodyGroup.add(leftLeg.pivot, rightLeg.pivot);

  // Torso (sculpted capsule + belt)
  const torsoGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.24, 0.34, 8, 14));
  const torso = new THREE.Mesh(torsoGeo, shirtMat);
  torso.position.y = 0.78;
  torso.castShadow = castShadow;
  bodyGroup.add(torso);

  const beltGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.245, 0.245, 0.07, 16));
  const belt = new THREE.Mesh(beltGeo, trimMat);
  belt.position.y = 0.56;
  bodyGroup.add(belt);

  // Subtle default chest emblem (dimmed/hidden when body badge/star is equipped)
  const badgeGeo = tracker.trackGeo(new THREE.CylinderGeometry(0.055, 0.055, 0.025, 12));
  const badgeMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: "#ffe566",
      emissive: "#ffe566",
      emissiveIntensity: 0.25,
      roughness: 0.28,
      metalness: 0.38,
    }),
  );
  const defaultChestBadge = new THREE.Mesh(badgeGeo, badgeMat);
  defaultChestBadge.rotation.x = Math.PI / 2;
  defaultChestBadge.position.set(-0.08, 0.85, 0.232);
  bodyGroup.add(defaultChestBadge);

  // Body mount (upper-right chest for Planet Badge / Traveler Star)
  const bodyMount = new THREE.Group();
  bodyMount.name = "bodyMount";
  bodyMount.position.set(0.095, 0.86, 0.238);
  bodyGroup.add(bodyMount);

  // Back mount (upper shoulders for Social Cape variants)
  const backMount = new THREE.Group();
  backMount.name = "backMount";
  backMount.position.set(0, 1.0, -0.22);
  bodyGroup.add(backMount);

  // Articulated arms + base hands + hand gear mounts
  const armGeo = tracker.trackGeo(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10));
  const handGeo = tracker.trackGeo(new THREE.SphereGeometry(0.072, 10, 10));

  const createArm = (
    xOffset: number,
    mountName: string,
  ): { pivot: THREE.Group; handMount: THREE.Group } => {
    const pivot = new THREE.Group();
    pivot.position.set(xOffset, 0.96, 0);
    const arm = new THREE.Mesh(armGeo, shirtMat);
    arm.position.y = -0.17;
    arm.castShadow = castShadow;
    pivot.add(arm);

    const hand = new THREE.Mesh(handGeo, faceMat);
    hand.position.y = -0.34;
    pivot.add(hand);

    const handMount = new THREE.Group();
    handMount.name = mountName;
    handMount.position.set(0, -0.34, 0);
    pivot.add(handMount);

    return { pivot, handMount };
  };

  const leftArm = createArm(-0.31, "leftHandMount");
  const rightArm = createArm(0.31, "rightHandMount");
  bodyGroup.add(leftArm.pivot, rightArm.pivot);

  // Head + stylized hair + expressive eyes + gentle smile
  const headGeo = tracker.trackGeo(new THREE.SphereGeometry(0.24, 18, 16));
  const head = new THREE.Mesh(headGeo, faceMat);
  head.position.y = 1.28;
  head.castShadow = castShadow;
  bodyGroup.add(head);

  const hairCapGeo = tracker.trackGeo(
    new THREE.SphereGeometry(0.255, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
  );
  const hairCap = new THREE.Mesh(hairCapGeo, hairMat);
  hairCap.position.y = 1.3;
  hairCap.rotation.x = -0.16;
  bodyGroup.add(hairCap);

  // Stylized front hair crest
  const crestGeo = tracker.trackGeo(new THREE.ConeGeometry(0.08, 0.16, 8));
  const crest = new THREE.Mesh(crestGeo, hairMat);
  crest.position.set(0.04, 1.54, 0.11);
  crest.rotation.set(0.45, 0, -0.22);
  bodyGroup.add(crest);

  const eyeGeo = tracker.trackGeo(new THREE.SphereGeometry(0.03, 10, 10));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.085, 1.3, 0.215);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.085, 1.3, 0.215);
  bodyGroup.add(leftEye, rightEye);

  // Friendly smile arc
  const smileGeo = tracker.trackGeo(new THREE.TorusGeometry(0.055, 0.012, 6, 12, Math.PI * 0.78));
  const smile = new THREE.Mesh(smileGeo, eyeMat);
  smile.position.set(0, 1.23, 0.218);
  smile.rotation.z = Math.PI * 1.11;
  bodyGroup.add(smile);

  // Head mount (centered on head for Number Helmet / Comeback Visor)
  const headMount = new THREE.Group();
  headMount.name = "headMount";
  headMount.position.set(0, 1.28, 0);
  bodyGroup.add(headMount);

  // Sports dribble ball container (toggled visible in Sports biome)
  const ballGroup = new THREE.Group();
  const ballRadius = 0.2;
  const ballGeo = tracker.trackGeo(new THREE.SphereGeometry(ballRadius, 18, 16));

  const soccerMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createSoccerBallTexture(tracker, maxAnisotropy),
      roughness: 0.42,
      metalness: 0.05,
    }),
  );
  const soccerMesh = new THREE.Mesh(ballGeo, soccerMat);
  soccerMesh.castShadow = castShadow;

  const basketballMat = tracker.trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: createBasketballTexture(tracker, maxAnisotropy),
      roughness: 0.58,
      metalness: 0.02,
    }),
  );
  const basketballMesh = new THREE.Mesh(ballGeo, basketballMat);
  basketballMesh.castShadow = castShadow;

  ballGroup.add(soccerMesh, basketballMesh);
  ballGroup.visible = false;
  root.add(ballGroup);

  return {
    root,
    bodyGroup,
    leftArmPivot: leftArm.pivot,
    rightArmPivot: rightArm.pivot,
    leftLegPivot: leftLeg.pivot,
    rightLegPivot: rightLeg.pivot,
    mounts: {
      headMount,
      backMount,
      bodyMount,
      leftFootMount: leftLeg.footMount,
      rightFootMount: rightLeg.footMount,
      leftHandMount: leftArm.handMount,
      rightHandMount: rightArm.handMount,
    },
    gearTracker: new ResourceTracker(),
    thrusterRing,
    capePivot: null,
    defaultChestBadge,
    hairCap,
    hairCrest: crest,
    ballGroup,
    soccerMesh,
    basketballMesh,
    baseHalo,
    contactShadow,
    faceMat,
    hairMat,
    shirtMat,
    haloMat,
    castShadow,
  };
}

/**
 * In-place avatar appearance color sync for shared-tablet student switches.
 */
export function syncAvatarAppearance(
  rig: ProceduralAvatarRig,
  appearance: WorldAvatarAppearance,
): void {
  rig.faceMat.color.set(appearance.face);
  rig.hairMat.color.set(appearance.hair);
  rig.shirtMat.color.set(appearance.shirt);
  rig.haloMat.color.set(appearance.ringColor);
}

function clearMountChildren(group: THREE.Group): void {
  while (group.children.length > 0) {
    group.remove(group.children[0]);
  }
}

function buildStarShape(outerR: number, innerR: number, points = 5): THREE.Shape {
  const shape = new THREE.Shape();
  for (let i = 0; i < points * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}

/**
 * In-place 3D procedural gear sync (< 1ms).
 * Cleanly disposes previous gear geometries/materials/textures and mounts exact 3D equivalents
 * of Weavr's 8-item / 5-slot collectible catalog onto the avatar's 7 anchor groups.
 */
export function syncAvatarGear(
  rig: ProceduralAvatarRig,
  loadout: EquippedLoadout,
  maxAnisotropy: number,
): void {
  const { mounts, gearTracker, castShadow } = rig;

  clearMountChildren(mounts.headMount);
  clearMountChildren(mounts.backMount);
  clearMountChildren(mounts.bodyMount);
  clearMountChildren(mounts.leftFootMount);
  clearMountChildren(mounts.rightFootMount);
  clearMountChildren(mounts.leftHandMount);
  clearMountChildren(mounts.rightHandMount);
  gearTracker.disposeAll();
  rig.capePivot = null;

  // 1. HEAD SLOT (`helmet_01` | `visor_comeback`)
  const headItem = loadout.head;
  const wearingHelmet = headItem?.itemId === "helmet_01";
  rig.hairCap.visible = !wearingHelmet;
  rig.hairCrest.visible = !wearingHelmet;
  if (wearingHelmet) {
    // Blue hemisphere dome (#1d4ed8) seated cleanly above eyes + cyan front brim (#38bdf8) + "10" decal
    const domeGeo = gearTracker.trackGeo(
      new THREE.SphereGeometry(0.285, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.49),
    );
    const domeMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#1d4ed8",
        roughness: 0.24,
        metalness: 0.32,
      }),
    );
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.set(0, 0.068, -0.01);
    dome.rotation.x = -0.14;
    dome.castShadow = castShadow;
    mounts.headMount.add(dome);

    // Subtle top ridge fin
    const finGeo = gearTracker.trackGeo(new THREE.BoxGeometry(0.055, 0.075, 0.24));
    const finMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#38bdf8",
        emissive: "#0284c7",
        emissiveIntensity: 0.35,
        roughness: 0.26,
        metalness: 0.4,
      }),
    );
    const fin = new THREE.Mesh(finGeo, finMat);
    fin.position.set(0, 0.34, -0.02);
    mounts.headMount.add(fin);

    // Cyan front brim arc (#38bdf8) sitting cleanly above the eyes
    const brimGeo = gearTracker.trackGeo(
      new THREE.TorusGeometry(0.268, 0.03, 10, 22, Math.PI * 0.86),
    );
    const brim = new THREE.Mesh(brimGeo, finMat);
    brim.position.set(0, 0.12, 0.04);
    brim.rotation.set(Math.PI * 0.45, 0, Math.PI * 0.07);
    mounts.headMount.add(brim);

    // Forehead "10" CanvasTexture plate
    const numTex = createHelmetNumberTexture(gearTracker, maxAnisotropy);
    const plateGeo = gearTracker.trackGeo(new THREE.CircleGeometry(0.092, 20));
    const plateMat = gearTracker.trackMat(
      new THREE.MeshBasicMaterial({
        map: numTex,
        transparent: true,
      }),
    );
    const plate = new THREE.Mesh(plateGeo, plateMat);
    plate.position.set(0, 0.215, 0.245);
    plate.rotation.x = -0.34;
    mounts.headMount.add(plate);
  } else if (headItem?.itemId === "visor_comeback") {
    // Curved translucent cyan visor band (#38bdf8, opacity 0.78) + thin gold frame trim (#fbbf24)
    const visorGeo = gearTracker.trackGeo(
      new THREE.CylinderGeometry(
        0.265,
        0.265,
        0.135,
        24,
        1,
        true,
        -Math.PI * 0.38,
        Math.PI * 0.76,
      ),
    );
    const visorMat = gearTracker.trackMat(
      new THREE.MeshPhysicalMaterial({
        color: "#38bdf8",
        emissive: "#0284c7",
        emissiveIntensity: 0.35,
        roughness: 0.12,
        metalness: 0.25,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
      }),
    );
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 0.025, 0.01);
    mounts.headMount.add(visor);

    const frameMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        emissive: "#d97706",
        emissiveIntensity: 0.28,
        roughness: 0.24,
        metalness: 0.72,
      }),
    );
    const frameArcGeo = gearTracker.trackGeo(
      new THREE.TorusGeometry(0.268, 0.015, 8, 24, Math.PI * 0.8),
    );
    const topRim = new THREE.Mesh(frameArcGeo, frameMat);
    topRim.rotation.set(Math.PI / 2, 0, Math.PI * 0.1);
    topRim.position.set(0, 0.094, 0.01);

    const bottomRim = new THREE.Mesh(frameArcGeo, frameMat);
    bottomRim.rotation.set(Math.PI / 2, 0, Math.PI * 0.1);
    bottomRim.position.set(0, -0.044, 0.01);

    // Side temple hubs
    const hubGeo = gearTracker.trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.04, 12));
    const leftHub = new THREE.Mesh(hubGeo, frameMat);
    leftHub.rotation.z = Math.PI / 2;
    leftHub.position.set(-0.255, 0.025, 0.02);
    const rightHub = new THREE.Mesh(hubGeo, frameMat);
    rightHub.rotation.z = Math.PI / 2;
    rightHub.position.set(0.255, 0.025, 0.02);

    mounts.headMount.add(topRim, bottomRim, leftHub, rightHub);
  }

  // 2. BACK SLOT (`cape_social` variants: red | gold | teal)
  const backItem = loadout.back;
  if (backItem?.itemId === "cape_social") {
    const variantMeta = getCollectibleTile("cape_social", backItem.variant || "red");
    const primaryHex = variantMeta?.primaryHex ?? "#dc2626";
    const trimHex = variantMeta?.trimHex ?? "#fca5a5";

    const capePivot = new THREE.Group();
    const capeShape = new THREE.Shape();
    capeShape.moveTo(-0.21, 0);
    capeShape.lineTo(0.21, 0);
    capeShape.lineTo(0.32, -0.64);
    capeShape.lineTo(-0.32, -0.64);
    capeShape.closePath();

    const capeGeo = gearTracker.trackGeo(
      new THREE.ExtrudeGeometry(capeShape, {
        depth: 0.026,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.01,
        bevelSegments: 2,
      }),
    );
    const capeMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: primaryHex,
        roughness: 0.56,
        metalness: 0.1,
      }),
    );
    const capeMesh = new THREE.Mesh(capeGeo, capeMat);
    capeMesh.position.z = -0.02;
    capeMesh.castShadow = castShadow;
    capePivot.add(capeMesh);

    // Matching bottom trim band & shoulder clasp bar
    const trimMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: trimHex,
        emissive: trimHex,
        emissiveIntensity: 0.22,
        roughness: 0.34,
        metalness: 0.42,
      }),
    );
    const hemGeo = gearTracker.trackGeo(new THREE.BoxGeometry(0.62, 0.06, 0.048));
    const hem = new THREE.Mesh(hemGeo, trimMat);
    hem.position.set(0, -0.61, -0.008);
    capePivot.add(hem);

    const claspGeo = gearTracker.trackGeo(new THREE.BoxGeometry(0.46, 0.055, 0.065));
    const clasp = new THREE.Mesh(claspGeo, trimMat);
    clasp.position.set(0, 0.005, 0.004);
    capePivot.add(clasp);

    capePivot.rotation.x = 0.24;
    mounts.backMount.add(capePivot);
    rig.capePivot = capePivot;
  }

  // 3. BODY SLOT (`badge_science` | `star_traveler`)
  const bodyItem = loadout.body;
  rig.defaultChestBadge.visible = !bodyItem;
  if (bodyItem?.itemId === "badge_science") {
    // Pin backing disc + cyan planet sphere (#38bdf8) + tilted gold Saturn ring (#fde047)
    const backGeo = gearTracker.trackGeo(new THREE.CylinderGeometry(0.088, 0.088, 0.02, 16));
    const backMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#0f172a",
        roughness: 0.4,
        metalness: 0.5,
      }),
    );
    const backPlate = new THREE.Mesh(backGeo, backMat);
    backPlate.rotation.x = Math.PI / 2;
    mounts.bodyMount.add(backPlate);

    const planetGeo = gearTracker.trackGeo(new THREE.SphereGeometry(0.062, 16, 14));
    const planetMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#38bdf8",
        emissive: "#0284c7",
        emissiveIntensity: 0.4,
        roughness: 0.22,
        metalness: 0.25,
      }),
    );
    const planet = new THREE.Mesh(planetGeo, planetMat);
    planet.position.z = 0.036;
    mounts.bodyMount.add(planet);

    const ringGeo = gearTracker.trackGeo(new THREE.TorusGeometry(0.095, 0.014, 8, 22));
    const ringMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#fde047",
        emissive: "#eab308",
        emissiveIntensity: 0.35,
        roughness: 0.25,
        metalness: 0.65,
      }),
    );
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.position.z = 0.038;
    ring.rotation.set(1.18, 0.32, -0.35);
    mounts.bodyMount.add(ring);
  } else if (bodyItem?.itemId === "star_traveler") {
    // Extruded beveled 5-point gold star (#fbbf24) pinned to upper-right chest
    const starShape = buildStarShape(0.105, 0.048, 5);
    const starGeo = gearTracker.trackGeo(
      new THREE.ExtrudeGeometry(starShape, {
        depth: 0.028,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      }),
    );
    const starMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#fbbf24",
        emissive: "#f59e0b",
        emissiveIntensity: 0.45,
        roughness: 0.2,
        metalness: 0.72,
      }),
    );
    const starMesh = new THREE.Mesh(starGeo, starMat);
    starMesh.position.z = 0.014;
    mounts.bodyMount.add(starMesh);
  }

  // 4. FEET SLOT (`boots_streak`)
  const feetItem = loadout.feet;
  if (feetItem?.itemId === "boots_streak") {
    const bootShellGeo = gearTracker.trackGeo(new THREE.BoxGeometry(0.215, 0.145, 0.305));
    const bootMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#f97316",
        emissive: "#c2410c",
        emissiveIntensity: 0.22,
        roughness: 0.32,
        metalness: 0.2,
      }),
    );
    const cuffGeo = gearTracker.trackGeo(new THREE.TorusGeometry(0.105, 0.024, 8, 18));
    const cuffMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#fde047",
        emissive: "#eab308",
        emissiveIntensity: 0.35,
        roughness: 0.24,
        metalness: 0.65,
      }),
    );
    const stripeGeo = gearTracker.trackGeo(new THREE.BoxGeometry(0.222, 0.03, 0.312));

    for (const footMount of [mounts.leftFootMount, mounts.rightFootMount]) {
      const shell = new THREE.Mesh(bootShellGeo, bootMat);
      shell.position.set(0, 0.01, 0.01);
      shell.castShadow = castShadow;
      footMount.add(shell);

      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0.095, -0.02);
      footMount.add(cuff);

      const sole = new THREE.Mesh(stripeGeo, cuffMat);
      sole.position.set(0, -0.055, 0.01);
      footMount.add(sole);
    }
  }

  // 5. HANDS SLOT (`gloves_ela` | `brush_art`)
  const handsItem = loadout.hands;
  if (handsItem?.itemId === "gloves_ela") {
    const mittGeo = gearTracker.trackGeo(new THREE.SphereGeometry(0.095, 14, 12));
    const thumbGeo = gearTracker.trackGeo(new THREE.SphereGeometry(0.042, 10, 10));
    const gloveMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#8b5cf6",
        emissive: "#6d28d9",
        emissiveIntensity: 0.26,
        roughness: 0.42,
        metalness: 0.15,
      }),
    );
    const cuffGeo = gearTracker.trackGeo(new THREE.TorusGeometry(0.082, 0.022, 8, 16));
    const cuffMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#ddd6fe",
        roughness: 0.35,
        metalness: 0.2,
      }),
    );

    const mountSpecs: Array<{ mount: THREE.Group; side: number }> = [
      { mount: mounts.leftHandMount, side: 1 },
      { mount: mounts.rightHandMount, side: -1 },
    ];
    for (const { mount, side } of mountSpecs) {
      const mitt = new THREE.Mesh(mittGeo, gloveMat);
      mitt.castShadow = castShadow;
      mount.add(mitt);

      const thumb = new THREE.Mesh(thumbGeo, gloveMat);
      thumb.position.set(side * 0.068, 0.01, 0.052);
      mount.add(thumb);

      const cuff = new THREE.Mesh(cuffGeo, cuffMat);
      cuff.rotation.x = Math.PI / 2;
      cuff.position.set(0, 0.072, 0);
      mount.add(cuff);
    }
  } else if (handsItem?.itemId === "brush_art") {
    // Amber handle cylinder (#f59e0b) + metallic ferrule + pink bristle cone (#ec4899) in rightHandMount
    const brushGroup = new THREE.Group();
    brushGroup.position.set(0.04, -0.02, 0.06);
    brushGroup.rotation.set(0.95, 0.22, -0.45);

    const handleGeo = gearTracker.trackGeo(new THREE.CylinderGeometry(0.022, 0.032, 0.42, 12));
    const handleMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#f59e0b",
        roughness: 0.46,
        metalness: 0.12,
      }),
    );
    const handle = new THREE.Mesh(handleGeo, handleMat);
    handle.position.y = 0.06;
    handle.castShadow = castShadow;
    brushGroup.add(handle);

    const ferruleGeo = gearTracker.trackGeo(new THREE.CylinderGeometry(0.036, 0.03, 0.08, 12));
    const ferruleMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#e2e8f0",
        roughness: 0.22,
        metalness: 0.82,
      }),
    );
    const ferrule = new THREE.Mesh(ferruleGeo, ferruleMat);
    ferrule.position.y = 0.29;
    brushGroup.add(ferrule);

    const bristleGeo = gearTracker.trackGeo(new THREE.ConeGeometry(0.055, 0.17, 14));
    const bristleMat = gearTracker.trackMat(
      new THREE.MeshStandardMaterial({
        color: "#ec4899",
        emissive: "#db2777",
        emissiveIntensity: 0.32,
        roughness: 0.55,
        metalness: 0.06,
      }),
    );
    const bristle = new THREE.Mesh(bristleGeo, bristleMat);
    bristle.position.y = 0.41;
    bristle.castShadow = castShadow;
    brushGroup.add(bristle);

    mounts.rightHandMount.add(brushGroup);
  }
}

/**
 * Updates avatar locomotion kinematics synced to transit speed and biome mode.
 */
export function updateAvatarLocomotion(params: {
  rig: ProceduralAvatarRig;
  locomotion: LocomotionMode;
  sportsBallMode: SportsBallMode;
  elapsed: number;
  dt: number;
  isMoving: boolean;
  speedFactor: number;
  reducedMotion: boolean;
  isPreviewPose?: boolean;
}): void {
  const {
    rig,
    locomotion,
    sportsBallMode,
    elapsed,
    dt,
    isMoving,
    speedFactor,
    reducedMotion,
    isPreviewPose = false,
  } = params;

  const t = reducedMotion ? 0 : elapsed;
  const moveMix = isMoving ? Math.max(0.25, speedFactor) : 0;

  // Toggle biome-specific accessories
  rig.thrusterRing.visible = locomotion === "hover_glide";
  rig.ballGroup.visible = locomotion === "ball_dribble" && !isPreviewPose;
  rig.soccerMesh.visible = sportsBallMode === "soccer";
  rig.basketballMesh.visible = sportsBallMode === "basketball";
  rig.rightArmPivot.rotation.z = 0;

  if (isPreviewPose) {
    // Calm upright hero showcase pose when inspecting gear in Trophy Bag
    const gentleFloat =
      locomotion === "hover_glide"
        ? reducedMotion
          ? 0.18
          : 0.18 + Math.sin(t * 2.6) * 0.05
        : 0;
    rig.bodyGroup.position.y = THREE.MathUtils.damp(rig.bodyGroup.position.y, gentleFloat, 8, dt);
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(rig.bodyGroup.rotation.x, 0, 8, dt);
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(rig.leftLegPivot.rotation.x, 0, 8, dt);
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(rig.rightLegPivot.rotation.x, 0, 8, dt);
    rig.leftArmPivot.rotation.x = THREE.MathUtils.damp(
      rig.leftArmPivot.rotation.x,
      Math.sin(t * 1.8) * 0.06,
      8,
      dt,
    );
    // Raise right arm slightly forward if holding the Art Brush so it displays cleanly
    const holdingBrush = rig.mounts.rightHandMount.children.length > 0;
    rig.rightArmPivot.rotation.x = THREE.MathUtils.damp(
      rig.rightArmPivot.rotation.x,
      holdingBrush ? -0.35 : -Math.sin(t * 1.8) * 0.06,
      8,
      dt,
    );
    if (rig.capePivot) {
      rig.capePivot.rotation.x = 0.22 + Math.sin(t * 4.2) * 0.07;
    }
    const shadowScale = Math.max(0.68, 1 - rig.bodyGroup.position.y * 0.45);
    rig.contactShadow.scale.setScalar(shadowScale);
    return;
  }

  if (locomotion === "hover_glide") {
    const hoverBob = reducedMotion ? 0.22 : 0.22 + Math.sin(t * 3.1) * 0.08;
    rig.bodyGroup.position.y = hoverBob;
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      isMoving ? 0.18 : 0.02,
      8,
      dt,
    );
    rig.leftLegPivot.rotation.x = THREE.MathUtils.damp(
      rig.leftLegPivot.rotation.x,
      isMoving ? -0.22 : 0.04,
      8,
      dt,
    );
    rig.rightLegPivot.rotation.x = THREE.MathUtils.damp(
      rig.rightLegPivot.rotation.x,
      isMoving ? -0.1 : -0.04,
      8,
      dt,
    );
    rig.leftArmPivot.rotation.x = Math.sin(t * 2.2) * 0.1;
    rig.rightArmPivot.rotation.x = -Math.sin(t * 2.2) * 0.1;
    rig.thrusterRing.scale.setScalar(1 + Math.sin(t * 7) * 0.07);
    if (rig.capePivot) {
      rig.capePivot.rotation.x = 0.28 + moveMix * 0.42 + Math.sin(t * 5) * 0.07;
    }
  } else if (locomotion === "micro_stroll") {
    const stridePhase = t * (isMoving ? 10.5 : 2.2);
    const bounce = isMoving && !reducedMotion ? Math.abs(Math.sin(stridePhase)) * 0.095 : 0;
    rig.bodyGroup.position.y = bounce;
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      isMoving ? 0.09 : 0,
      9,
      dt,
    );
    const swing = isMoving && !reducedMotion ? Math.sin(stridePhase) * 0.58 : 0;
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.85;
    rig.rightArmPivot.rotation.x = swing * 0.85;
    if (rig.capePivot) {
      rig.capePivot.rotation.x = 0.2 + moveMix * 0.35 + Math.abs(swing) * 0.15 + Math.sin(t * 5) * 0.04;
    }
  } else {
    // Sports ball_dribble
    const jogPhase = t * (isMoving ? 11.2 : 3.2);
    const bounce = isMoving && !reducedMotion ? Math.abs(Math.sin(jogPhase)) * 0.085 : 0;
    rig.bodyGroup.position.y = bounce;
    rig.bodyGroup.rotation.x = THREE.MathUtils.damp(
      rig.bodyGroup.rotation.x,
      isMoving ? 0.12 : 0,
      9,
      dt,
    );
    const swing = isMoving && !reducedMotion ? Math.sin(jogPhase) * 0.62 : 0;
    rig.leftLegPivot.rotation.x = swing;
    rig.rightLegPivot.rotation.x = -swing;
    rig.leftArmPivot.rotation.x = -swing * 0.78;

    const ballR = 0.22;
    if (sportsBallMode === "soccer") {
      rig.rightArmPivot.rotation.x = swing * 0.78;
      const sideTap = isMoving && !reducedMotion ? Math.sin(jogPhase * 0.5) * 0.2 : 0.26;
      rig.ballGroup.position.set(sideTap, ballR + 0.02, 0.92);
      if (isMoving && !reducedMotion) {
        rig.soccerMesh.rotation.x += dt * (8.5 + speedFactor * 4.5);
      }
    } else {
      // Basketball bounce synced with right arm pump, positioned clearly to the avatar's right
      const dribblePhase = t * (isMoving ? 9.5 : 5.2);
      const bounceWave = reducedMotion ? 0.36 : Math.abs(Math.sin(dribblePhase));
      rig.ballGroup.position.set(0.68, ballR + bounceWave * 0.68, 0.36);
      rig.basketballMesh.rotation.y += dt * (isMoving ? 3.5 : 1.2);
      // Right arm pumps downward as ball descends
      rig.rightArmPivot.rotation.x = -0.45 - (1 - bounceWave) * 0.42;
      rig.rightArmPivot.rotation.z = -0.32;
    }

    if (rig.capePivot) {
      rig.capePivot.rotation.x = 0.22 + moveMix * 0.4 + Math.sin(t * 5) * 0.05;
    }
  }

  // Contact shadow subtly contracts as avatar lifts
  const shadowScale = Math.max(0.68, 1 - rig.bodyGroup.position.y * 0.45);
  rig.contactShadow.scale.setScalar(shadowScale);
}
